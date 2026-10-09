"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured, NOT_CONFIGURED_MESSAGE } from "@/lib/supabase/config";
import { getSessionUser } from "@/lib/auth/session";
import { CATALOGUE_ROLES } from "@/lib/auth/roles";
import { recordAudit } from "./audit";
import { FITMENT_SPEC_KEYS } from "@/lib/catalog/mappers";
import type { Json } from "@/types/database";
import { vehicleSchema, parseVehicleCsv } from "@/lib/fitment/validation";

export type FitmentState = { error?: string; message?: string };

/**
 * Vehicle master data and product compatibility (documentation section 7,
 * module 23; section 10, "Vehicle Fitment Finder").
 *
 * A vehicle carries a fitment group; a product carries the same group as a
 * specification. The storefront finder matches the two, so adding a car here
 * makes it selectable in the finder immediately.
 */
async function editor(): Promise<{ id: string } | { error: string }> {
  const user = await getSessionUser();
  if (!user) return { error: "Please sign in again." };
  const role = user.profile?.role;
  if (!role || !CATALOGUE_ROLES.includes(role)) {
    return { error: "Your role cannot edit fitment data." };
  }
  return { id: user.id };
}

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function saveVehicle(_prev: FitmentState, formData: FormData): Promise<FitmentState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const who = await editor();
  if ("error" in who) return who;

  const parsed = vehicleSchema.safeParse({
    vehicle_type: (text(formData, "vehicle_type") || "car").toLowerCase(),
    make: text(formData, "make"),
    model: text(formData, "model"),
    fitment_group: text(formData, "fitment_group"),
    variant: text(formData, "variant"),
    year_from: text(formData, "year_from"),
    year_to: text(formData, "year_to"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the vehicle details." };

  const id = text(formData, "vehicleId");
  const row = parsed.data;

  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("vehicles").update(row).eq("id", id)
    : await supabase.from("vehicles").insert(row);

  if (error) {
    return { error: /duplicate key/i.test(error.message)
      ? "That exact vehicle and fitment group already exists."
      : "Could not save that vehicle." };
  }

  await recordAudit({
    actorId: who.id, action: id ? "vehicle.updated" : "vehicle.created",
    entityType: "vehicle", entityId: id || null, newValue: row as unknown as Json,
  });

  revalidatePath("/admin/fitment");
  revalidatePath("/battery-finder");
  return { message: `${row.make} ${row.model} saved.` };
}

export async function deleteVehicle(_prev: FitmentState, formData: FormData): Promise<FitmentState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const who = await editor();
  if ("error" in who) return who;

  const id = text(formData, "vehicleId");
  if (!id) return { error: "Unknown vehicle." };

  const supabase = await createClient();
  const { error } = await supabase.from("vehicles").delete().eq("id", id);
  if (error) return { error: "Could not remove that vehicle." };

  await recordAudit({ actorId: who.id, action: "vehicle.deleted", entityType: "vehicle", entityId: id });
  revalidatePath("/admin/fitment");
  revalidatePath("/battery-finder");
  return { message: "Vehicle removed." };
}

/**
 * Bulk vehicle import (section 7, module 23).
 *
 * Accepts an uploaded CSV or pasted rows. Year cells and year headers are optional.
 * The whole file is validated before anything is written, so a bad row on
 * line 40 does not leave 39 half-imported vehicles behind.
 */
export async function importVehicles(_prev: FitmentState, formData: FormData): Promise<FitmentState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const who = await editor();
  if ("error" in who) return who;

  const file = formData.get("csv_file");
  const pasted = text(formData, "csv");
  const hasFile = file instanceof File && file.size > 0;
  if (hasFile && pasted) return { error: "Choose a CSV file or paste rows, using only one source at a time." };
  if (hasFile && !file.name.toLowerCase().endsWith(".csv")) return { error: "Choose a .csv file." };
  const maxBytes = 1024 * 1024;
  if ((hasFile ? file.size : Buffer.byteLength(pasted, "utf8")) > maxBytes) {
    return { error: "CSV imports must be 1 MB or smaller." };
  }
  let raw = pasted;
  if (hasFile) {
    try { raw = await file.text(); }
    catch { return { error: "Could not read that CSV file. Try selecting it again." }; }
  }
  if (!raw.trim()) return { error: "Choose a CSV file or paste some rows first." };

  const parsed = parseVehicleCsv(raw);
  if (parsed.error !== undefined) return { error: parsed.error };
  const rows = parsed.rows;

  const supabase = await createClient();
  // The vehicle identity index contains coalesce expressions, which cannot be
  // targeted by PostgREST upsert. The RPC skips identity conflicts atomically.
  const { data, error } = await supabase.rpc("import_fitment_vehicles", { p_rows: rows });
  if (error) return { error: error.code === "PGRST202"
    ? "CSV import needs the latest fitment database migration (0024)."
    : "Import failed. Nothing was imported. Check the columns and try again." };

  const imported = data ?? 0;
  const skipped = rows.length - imported;
  await recordAudit({
    actorId: who.id, action: "vehicle.imported", entityType: "vehicle",
    newValue: { count: imported, skipped } as unknown as Json,
  });

  revalidatePath("/admin/fitment");
  revalidatePath("/battery-finder");
  return { message: `Imported ${imported} ${imported === 1 ? "vehicle" : "vehicles"}.${skipped ? ` Skipped ${skipped} ${skipped === 1 ? "duplicate" : "duplicates"}.` : ""}` };
}

/**
 * Links every active product carrying a fitment group to every vehicle with
 * the same group. This is how the seed builds the mapping, and it is what an
 * editor wants after adding vehicles or products.
 */
export async function rebuildFitmentLinks(_prev: FitmentState): Promise<FitmentState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const who = await editor();
  if ("error" in who) return who;

  const supabase = await createClient();

  const [{ data: specs }, { data: vehicles }] = await Promise.all([
    supabase.from("product_specifications")
      .select("product_id, spec_key, spec_value").in("spec_key", [...FITMENT_SPEC_KEYS]),
    supabase.from("vehicles").select("id, fitment_group"),
  ]);

  if (!specs || !vehicles) return { error: "Could not read fitment data." };

  const byGroup = new Map<string, string[]>();
  for (const v of vehicles) {
    const list = byGroup.get(v.fitment_group) ?? [];
    list.push(v.id);
    byGroup.set(v.fitment_group, list);
  }

  // A product may carry both keys. Prefer the explicit one so a deliberate
  // "Fitment group" always beats a "Case" that happens to differ.
  const groupByProduct = new Map<string, string>();
  for (const key of FITMENT_SPEC_KEYS) {
    for (const spec of specs) {
      if (spec.spec_key !== key) continue;
      const value = spec.spec_value?.trim().toUpperCase();
      if (value && !groupByProduct.has(spec.product_id)) groupByProduct.set(spec.product_id, value);
    }
  }

  const pairs: { product_id: string; vehicle_id: string }[] = [];
  for (const [productId, group] of groupByProduct) {
    for (const vehicleId of byGroup.get(group) ?? []) {
      pairs.push({ product_id: productId, vehicle_id: vehicleId });
    }
  }

  if (pairs.length === 0) {
    return { error: "No matches. Give products a “Fitment group” or “Case” specification that matches a vehicle." };
  }

  // Insert in batches: a single statement with thousands of rows is fragile.
  let written = 0;
  for (let i = 0; i < pairs.length; i += 500) {
    const batch = pairs.slice(i, i + 500);
    const { error } = await supabase.from("product_fitment").upsert(batch, { ignoreDuplicates: true });
    if (error) return { error: `Rebuild stopped after ${written} links: ${error.message}` };
    written += batch.length;
  }

  await recordAudit({
    actorId: who.id, action: "fitment.rebuilt", entityType: "product_fitment",
    newValue: { links: written } as unknown as Json,
  });

  revalidatePath("/admin/fitment");
  revalidatePath("/battery-finder");
  return { message: `Linked ${written} product-vehicle combinations.` };
}
