import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import ts from "typescript";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

// Use the installed TypeScript compiler to exercise actual source modules;
// only server infrastructure is replaced, without adding a test dependency.
function loadSource(relativePath, mocks = {}, cache = new Map()) {
  const file = resolve(root, relativePath);
  if (cache.has(file)) return cache.get(file);
  const module = { exports: {} };
  cache.set(file, module.exports);
  const require = createRequire(file);
  const sourceRequire = name => {
    if (Object.hasOwn(mocks, name)) return mocks[name];
    if (name.startsWith("@/")) return loadSource(`src/${name.slice(2)}.ts`, mocks, cache);
    if (name.startsWith(".")) return loadSource(resolve(dirname(file), `${name}.ts`), mocks, cache);
    return require(name);
  };
  const { outputText } = ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    fileName: file,
  });
  new Function("require", "module", "exports", outputText)(sourceRequire, module, module.exports);
  cache.set(file, module.exports);
  return module.exports;
}

const { vehicleSchema, parseVehicleCsv } = loadSource("src/lib/fitment/validation.ts");
const { formatVehicleYears } = loadSource("src/lib/fitment/years.ts");
const { toFitMakes } = loadSource("src/lib/catalog/mappers.ts");
const base = { vehicle_type: "car", make: "Hyundai", model: "Creta", variant: "Petrol", fitment_group: "din50" };
const header = "type,make,model,variant,year_from,year_to,fitment_group";

test("add/edit accepts omitted, blank, one-sided and full year ranges", () => {
  for (const [from, to, expectedFrom, expectedTo] of [
    [undefined, undefined, null, null], ["", " ", null, null], [null, null, null, null],
    ["2020", "", 2020, null], ["", "2026", null, 2026], ["2020", "2026", 2020, 2026],
    ["1900", "2100", 1900, 2100], ["2020", "2020", 2020, 2020],
  ]) {
    const result = vehicleSchema.parse({ ...base, year_from: from, year_to: to });
    assert.equal(result.year_from, expectedFrom);
    assert.equal(result.year_to, expectedTo);
    assert.equal(result.fitment_group, "DIN50");
  }
});

test("provided invalid years are rejected instead of silently becoming null", () => {
  for (const field of ["year_from", "year_to"]) {
    for (const value of ["abc", "0", "1899", "2101", "2020.5", "2020.0", "2e3", "0x7e4", "NaN", "Infinity"]) {
      assert.equal(vehicleSchema.safeParse({ ...base, [field]: value }).success, false, `${field}: ${value}`);
      assert.match(parseVehicleCsv(`${header}\ncar,Hyundai,Creta,Petrol,${field === "year_from" ? value : ""},${field === "year_to" ? value : ""},DIN50`).error, /Line 2:/);
    }
  }
  assert.equal(vehicleSchema.safeParse({ ...base, year_from: "2026", year_to: "2020" }).success, false);
});

test("CSV accepts blank year cells and optional headers in any order", () => {
  for (const input of [
    `${header}\ncar,Hyundai,Creta,Petrol,,,DIN50`,
    "type,make,model,variant,fitment_group\ncar,Hyundai,Creta,Petrol,DIN50",
    "FITMENT GROUP,MODEL,MAKE,VARIANT,VEHICLE TYPE\ndin50,Creta,Hyundai,Petrol,CAR",
    "make,model,fitment_group\nHyundai,Creta,DIN50",
    "car,Hyundai,Creta,Petrol,,,DIN50", "car,Hyundai,Creta,Petrol,DIN50", "car,Hyundai,Creta,DIN50",
  ]) {
    const { rows, error } = parseVehicleCsv(input);
    assert.equal(error, undefined, input);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].year_from, null);
    assert.equal(rows[0].year_to, null);
    assert.equal(rows[0].fitment_group, "DIN50");
  }
  assert.equal(parseVehicleCsv("make,model,year_to,fitment_group\nHyundai,Creta,2026,DIN50").rows[0].year_to, 2026);
  assert.equal(parseVehicleCsv("make,model,year_from,fitment_group\nHyundai,Creta,2020,DIN50").rows[0].year_from, 2020);
});

test("CSV handles Excel BOM, CRLF, quoted commas, quotes and multiline cells", () => {
  const result = parseVehicleCsv(`\uFEFF${header}\r\n\r\ncar,Hyundai,"Creta, SUV","Petrol ""SX""\r\nAutomatic",,,DIN50\r\n`);
  assert.equal(result.error, undefined);
  assert.equal(result.rows[0].model, "Creta, SUV");
  assert.equal(result.rows[0].variant, 'Petrol "SX"\nAutomatic');
});

test("invalid CSV returns no importable rows, with physical line numbers", () => {
  for (const input of [
    "", header, `${header}\ncar,Hyundai,Creta,Petrol,2026,2020,DIN50`,
    `${header}\ncar,Hyundai,Creta,Petrol,,,DIN50\ncar,,Swift,Petrol,,,DIN50`,
    `${header}\ncar,Hyundai,Creta,Petrol,,,`, `${header}\nplane,Hyundai,Creta,Petrol,,,DIN50`,
    `${header}\ncar,Hyundai,Creta,Petrol,,DIN50`, `${header}\ncar,Hyundai,Creta,Petrol,,,DIN50,extra`,
    'make,model,fitment_group\nHyundai,"Creta,DIN50', 'make,model,fitment_group\nHyundai,"Creta"x,DIN50',
    "make,model,year_form,fitment_group\nHyundai,Creta,2020,DIN50",
    "make,model,make,fitment_group\nHyundai,Creta,Hyundai,DIN50", "type,make,model\ncar,Hyundai,Creta",
  ]) {
    const result = parseVehicleCsv(input);
    assert.equal(typeof result.error, "string", input);
    assert.equal(result.rows, undefined, input);
  }
  assert.match(parseVehicleCsv(`${header}\n\ncar,Hyundai,Creta,Petrol,,,DIN50\ncar,,Swift,Petrol,,,DIN50`).error, /Line 4:/);
});

test("finder retains undated vehicles and separates partial ranges", () => {
  const models = toFitMakes([
    { ...base, variant: "Petrol", year_from: null, year_to: null, fitment_group: "DIN50" },
    { ...base, variant: "Petrol", year_from: null, year_to: null, fitment_group: "DIN60" },
    { ...base, variant: "Petrol", year_from: 2020, year_to: null, fitment_group: "DIN70" },
    { ...base, variant: "Petrol", year_from: null, year_to: 2026, fitment_group: "DIN80" },
  ])[0].models;
  assert.equal(models.length, 3);
  assert.deepEqual(models[0].group, ["DIN50", "DIN60"]);
  assert.equal(models[0].years, "");
  assert.equal(models[1].years, "From 2020");
  assert.equal(models[2].years, "Up to 2026");
  assert.equal(formatVehicleYears(2020, 2026), "2020–2026");
});

function actionHarness({ imported = 1, role = "catalogue_editor", dbError = null } = {}) {
  const writes = [], audits = [], paths = [];
  const client = {
    from(table) {
      assert.equal(table, "vehicles");
      return {
        async insert(row) { writes.push({ kind: "insert", row }); return { error: dbError }; },
        update(row) { return { async eq(key, id) { writes.push({ kind: "update", row, key, id }); return { error: dbError }; } }; },
      };
    },
    async rpc(name, args) { writes.push({ kind: "rpc", name, args }); return { data: imported, error: dbError }; },
  };
  const actions = loadSource("src/lib/admin/fitment-actions.ts", {
    "next/cache": { revalidatePath: path => paths.push(path) },
    "@/lib/supabase/server": { createClient: async () => client },
    "@/lib/supabase/config": { isSupabaseConfigured: true },
    "@/lib/auth/session": { getSessionUser: async () => ({ id: "editor", profile: { role } }) },
    "./audit": { recordAudit: async row => audits.push(row) },
  });
  return { ...actions, writes, audits, paths };
}

function form(values) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

test("save creates without years and editing can clear existing years", async () => {
  const harness = actionHarness();
  assert.ok((await harness.saveVehicle({}, form(base))).message);
  assert.equal(harness.writes[0].row.year_from, null);
  assert.equal(harness.writes[0].row.year_to, null);
  assert.ok((await harness.saveVehicle({}, form({ ...base, vehicleId: "existing", year_from: "", year_to: "" }))).message);
  assert.equal(harness.writes[1].kind, "update");
  assert.equal(harness.writes[1].row.year_from, null);
  assert.equal(harness.writes[1].row.year_to, null);
});

test("save rejects invalid years before any database write", async () => {
  const harness = actionHarness();
  assert.ok((await harness.saveVehicle({}, form({ ...base, year_from: "oops" }))).error);
  assert.equal(harness.writes.length, 0);
});

test("uploaded and pasted CSV both preserve null years and report duplicates", async () => {
  const csv = `${header}\ncar,Hyundai,Creta,Petrol,,,DIN50\ncar,Hyundai,Creta,Petrol,,,DIN50`;
  for (const data of [form({ csv }), form({ csv_file: new File([csv], "vehicles.csv", { type: "text/csv" }) })]) {
    const harness = actionHarness();
    const result = await harness.importVehicles({}, data);
    assert.equal(result.message, "Imported 1 vehicle. Skipped 1 duplicate.");
    assert.equal(harness.writes[0].name, "import_fitment_vehicles");
    assert.equal(harness.writes[0].args.p_rows[0].year_from, null);
    assert.equal(harness.writes[0].args.p_rows[0].year_to, null);
    assert.equal(harness.audits[0].newValue.count, 1);
    assert.equal(harness.audits[0].newValue.skipped, 1);
    assert.deepEqual(harness.paths, ["/admin/fitment", "/battery-finder"]);
  }
});

test("invalid uploads and invalid rows never reach the database", async () => {
  for (const data of [
    form({}), form({ csv: header }),
    form({ csv: `${header}\ncar,Hyundai,Creta,Petrol,,,DIN50\ncar,Hyundai,Creta,Petrol,bad,,DIN50` }),
    form({ csv: `${header}\ncar,Hyundai,Creta,Petrol,,,DIN50`, csv_file: new File([header], "vehicles.csv") }),
    form({ csv_file: new File([header], "vehicles.xlsx") }),
    form({ csv_file: new File(["x".repeat(1024 * 1024 + 1)], "vehicles.csv") }),
  ]) {
    const harness = actionHarness();
    assert.ok((await harness.importVehicles({}, data)).error);
    assert.equal(harness.writes.length, 0);
    assert.equal(harness.audits.length, 0);
  }
});

test("imports enforce editor permissions and surface migration failures", async () => {
  const csv = "make,model,fitment_group\nHyundai,Creta,DIN50";
  const denied = actionHarness({ role: "customer" });
  assert.ok((await denied.importVehicles({}, form({ csv }))).error);
  assert.equal(denied.writes.length, 0);
  const missing = actionHarness({ dbError: { code: "PGRST202" } });
  assert.match((await missing.importVehicles({}, form({ csv }))).error, /migration/);
  assert.equal(missing.audits.length, 0);
});
