/** A missing bound is unknown, so never invent a year or an "all years" range. */
export function formatVehicleYears(from: number | null, to: number | null): string {
  if (from !== null && to !== null) return `${from}–${to}`;
  if (from !== null) return `From ${from}`;
  if (to !== null) return `Up to ${to}`;
  return "";
}
