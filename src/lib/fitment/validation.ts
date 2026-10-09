import { z } from "zod";

function optionalYear(label: string) {
  return z.preprocess(value => {
    if (value == null || (typeof value === "string" && !value.trim())) return null;
    if (typeof value === "string" && /^\d{4}$/.test(value.trim())) return Number(value.trim());
    return value;
  }, z.number({ error: `${label} must be a whole year between 1900 and 2100, or blank.` })
    .int(`${label} must be a whole year.`)
    .min(1900, `${label} must be between 1900 and 2100.`)
    .max(2100, `${label} must be between 1900 and 2100.`)
    .nullable());
}

/** The form and CSV import share the same rules; blank years stay null. */
export const vehicleSchema = z.object({
  vehicle_type: z.enum(["car", "two_wheeler", "inverter", "solar", "commercial", "marine"]),
  make: z.string().trim().min(1, "Enter a make.").max(80),
  model: z.string().trim().min(1, "Enter a model.").max(80),
  variant: z.string().trim().transform(value => value || null),
  fitment_group: z.string().trim().min(1, "Enter a fitment group, e.g. DIN50.").max(40)
    .transform(value => value.toUpperCase()),
  year_from: optionalYear("Year from"),
  year_to: optionalYear("Year to"),
}).refine(row => row.year_from === null || row.year_to === null || row.year_to >= row.year_from, {
  message: "The last year cannot be before the first.",
  path: ["year_to"],
});

export type VehicleInsert = z.infer<typeof vehicleSchema>;

const COLUMNS = ["type", "make", "model", "variant", "year_from", "year_to", "fitment_group"];

type CsvRecord = { cells: string[]; line: number };

/** Read quoted cells, escaped quotes, CRLF and newlines inside quoted cells. */
function readCsv(raw: string): CsvRecord[] {
  const input = raw.replace(/^\uFEFF/, "");
  const records: CsvRecord[] = [];
  let cells: string[] = [], cell = "", quoted = false, closedQuote = false;
  let line = 1, startLine = 1;

  const finishCell = () => {
    cells.push(cell.trim());
    cell = "";
    closedQuote = false;
  };
  const finishRecord = () => {
    finishCell();
    if (cells.some(Boolean)) records.push({ cells, line: startLine });
    cells = [];
  };

  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (quoted) {
      if (char === '"') {
        if (input[i + 1] === '"') { cell += '"'; i++; }
        else { quoted = false; closedQuote = true; }
      } else if (char === "\r" || char === "\n") {
        cell += "\n";
        if (char === "\r" && input[i + 1] === "\n") i++;
        line++;
      } else cell += char;
    } else if (char === ",") {
      finishCell();
    } else if (char === "\r" || char === "\n") {
      finishRecord();
      if (char === "\r" && input[i + 1] === "\n") i++;
      line++;
      startLine = line;
    } else if (char === '"') {
      if (cell.trim() || closedQuote) throw new Error(`Line ${line}: unexpected quote.`);
      cell = "";
      quoted = true;
    } else {
      if (closedQuote && char.trim()) throw new Error(`Line ${line}: unexpected text after a quoted value.`);
      cell += char;
    }
  }
  if (quoted) throw new Error(`Line ${startLine}: unclosed quoted value.`);
  finishRecord();
  return records;
}

export function parseVehicleCsv(raw: string): { rows: VehicleInsert[]; error?: never } | { error: string; rows?: never } {
  let records: CsvRecord[];
  try { records = readCsv(raw); }
  catch (error) { return { error: error instanceof Error ? error.message : "Could not read the CSV." }; }
  if (!records.length) return { error: "No vehicle rows to import." };

  const header = records[0].cells.map(cell => cell.toLowerCase().replace(/[\s-]+/g, "_")
    .replace(/^vehicle_type$/, "type"));
  const hasHeader = header.includes("type") || header.includes("fitment_group")
    || (header.includes("make") && header.includes("model"));
  let columns: string[];
  if (hasHeader) {
    columns = header;
    const unknown = columns.find(column => !COLUMNS.includes(column));
    if (unknown !== undefined) return { error: `Unknown CSV column: ${unknown || "(blank)"}.` };
    if (new Set(columns).size !== columns.length) return { error: "CSV headers must not repeat a column." };
    const missing = ["make", "model", "fitment_group"].filter(column => !columns.includes(column));
    if (missing.length) return { error: `Missing CSV columns: ${missing.join(", ")}.` };
    records = records.slice(1);
  } else {
    // Preserve the original seven-column layout and allow compact rows without years.
    const count = records[0].cells.length;
    columns = count === 4 ? ["type", "make", "model", "fitment_group"]
      : count === 5 ? ["type", "make", "model", "variant", "fitment_group"] : COLUMNS;
  }
  if (!records.length) return { error: "No vehicle rows to import." };

  const rows: VehicleInsert[] = [], problems: string[] = [];
  for (const record of records) {
    if (record.cells.length !== columns.length) {
      problems.push(`Line ${record.line}: expected ${columns.length} columns, received ${record.cells.length}.`);
      continue;
    }
    const values = Object.fromEntries(columns.map((column, i) => [column, record.cells[i]]));
    const parsed = vehicleSchema.safeParse({
      ...values,
      vehicle_type: (values.type || "car").toLowerCase(),
      variant: values.variant ?? "",
    });
    if (!parsed.success) problems.push(`Line ${record.line}: ${parsed.error.issues[0]?.message}`);
    else rows.push(parsed.data);
  }
  if (problems.length) return {
    error: `Nothing was imported. ${problems.slice(0, 3).join(" ")}${problems.length > 3 ? ` (+${problems.length - 3} more)` : ""}`,
  };
  return { rows };
}
