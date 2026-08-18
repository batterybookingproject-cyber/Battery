import { AdminShell, AdminEmpty } from "./shell";
import { VehicleForm, DeleteVehicle, VehicleImport, RebuildLinks, type VehicleRow } from "./fitment-forms";
import { Expandable } from "./catalog-forms";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

const TYPE_LABELS: Record<string, string> = {
  car: "Cars", two_wheeler: "Two-wheelers", inverter: "Inverters",
  solar: "Solar", commercial: "Commercial", marine: "Marine",
};

async function loadFitment() {
  if (!isSupabaseConfigured) {
    return { vehicles: [] as VehicleRow[], groups: [] as string[], linkCount: 0, unlinked: [] as string[] };
  }

  const supabase = await createClient();
  const [vehicles, specs, links] = await Promise.all([
    supabase.from("vehicles")
      .select("id, vehicle_type, make, model, variant, year_from, year_to, fitment_group")
      .order("vehicle_type").order("make").order("model"),
    supabase.from("product_specifications").select("spec_value").eq("spec_key", "Fitment group"),
    supabase.from("product_fitment").select("vehicle_id", { count: "exact", head: true }),
  ]);

  const rows = (vehicles.data ?? []) as VehicleRow[];

  // Groups an editor can pick from: everything already in use, either side.
  const groups = [...new Set([
    ...rows.map(v => v.fitment_group),
    ...(specs.data ?? []).map(s => s.spec_value),
  ])].filter(Boolean).sort();

  // Vehicles whose group no product carries — these return nothing in the finder.
  const productGroups = new Set((specs.data ?? []).map(s => s.spec_value));
  const unlinked = [...new Set(rows.map(v => v.fitment_group))].filter(g => !productGroups.has(g));

  return { vehicles: rows, groups, linkCount: links.count ?? 0, unlinked };
}

/**
 * Fitment manager (documentation section 7, module 23).
 *
 * Vehicles and products meet through a fitment group: a vehicle carries one,
 * a product carries the same value as a "Fitment group" specification. Add a
 * car here and it becomes selectable in the storefront finder straight away.
 */
export async function AdminFitment() {
  const { vehicles, groups, linkCount, unlinked } = await loadFitment();

  const byType = vehicles.reduce<Record<string, VehicleRow[]>>((acc, v) => {
    (acc[v.vehicle_type] ||= []).push(v);
    return acc;
  }, {});

  return <AdminShell title="Fitment">
    <div className="metric-grid">
      <div className="metric"><span>Vehicles</span><b>{vehicles.length}</b><small>across {Object.keys(byType).length} types</small></div>
      <div className="metric"><span>Fitment groups</span><b>{groups.length}</b><small>in use</small></div>
      <div className="metric"><span>Product links</span><b>{linkCount}</b><small>vehicle to battery</small></div>
      <div className="metric"><span>Groups with no product</span><b>{unlinked.length}</b><small>{unlinked.length ? "finder returns nothing" : "all covered"}</small></div>
    </div>

    {unlinked.length > 0 && (
      <div className="inventory-banner">
        <span>!</span>
        <div>
          <b>{unlinked.length} fitment {unlinked.length === 1 ? "group has" : "groups have"} no matching product.</b>
          <p>Customers picking those vehicles see an empty result: {unlinked.slice(0, 6).join(", ")}{unlinked.length > 6 ? "…" : ""}</p>
        </div>
      </div>
    )}

    <div className="admin-panel">
      <div className="panel-heading">
        <h2>Add a vehicle</h2>
        <RebuildLinks/>
      </div>
      <VehicleForm groups={groups}/>
    </div>

    <div className="admin-panel">
      <div className="panel-heading"><h2>Bulk import</h2></div>
      <Expandable label="Import from CSV"><VehicleImport/></Expandable>
    </div>

    {vehicles.length === 0 ? (
      <AdminEmpty
        title="No vehicles yet"
        hint="Add a car above, or paste a CSV. Until then the storefront finder has nothing to offer."
      />
    ) : (
      Object.entries(byType).map(([type, list]) => (
        <div className="admin-panel" key={type}>
          <div className="panel-heading">
            <h2>{TYPE_LABELS[type] ?? type}</h2>
            <span>{list.length} {list.length === 1 ? "entry" : "entries"}</span>
          </div>
          <div className="data-table full-table">
            <div className="data-row labels">
              <span>Make</span><span>Model</span><span>Variant</span><span>Years</span><span>Group</span>
            </div>
            {list.map(v => (
              <div className="data-row" key={v.id}>
                <span>{v.make}</span>
                <span>{v.model}</span>
                <span>{v.variant ?? "—"}</span>
                <span>{v.year_from && v.year_to ? `${v.year_from}–${v.year_to}` : "—"}</span>
                <span>
                  {v.fitment_group}
                  <Expandable label="Edit"><VehicleForm vehicle={v} groups={groups}/></Expandable>
                  <DeleteVehicle vehicleId={v.id}/>
                </span>
              </div>
            ))}
          </div>
        </div>
      ))
    )}
  </AdminShell>;
}
