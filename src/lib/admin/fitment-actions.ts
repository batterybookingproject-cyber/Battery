"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured, NOT_CONFIGURED_MESSAGE } from "@/lib/supabase/config";
import { getSessionUser } from "@/lib/auth/session";
import { CATALOGUE_ROLES } from "@/lib/auth/roles";
import { recordAudit } from "./audit";
import { FITMENT_SPEC_KEYS } from "@/lib/catalog/mappers";
import type { Json } from "@/types/database";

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
const year = (f: FormData, k: string) => {
  const raw = text(f, k);
  if (!raw) return null;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1900 && n <= 2100 ? n : null;
};

const vehicleSchema = z.object({
  vehicle_type: z.enum(["car", "two_wheeler", "inverter", "solar", "commercial", "marine"]),
  make: z.string().trim().min(1, "Enter a make.").max(80),
  model: z.string().trim().min(1, "Enter a model.").max(80),
  fitment_group: z.string().trim().min(1, "Enter a fitment group, e.g. DIN50.").max(40),
});

export async function saveVehicle(_prev: FitmentState, formData: FormData): Promise<FitmentState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const who = await editor();
  if ("error" in who) return who;

  const parsed = vehicleSchema.safeParse({
    vehicle_type: text(formData, "vehicle_type") || "car",
    make: text(formData, "make"),
    model: text(formData, "model"),
    fitment_group: text(formData, "fitment_group").toUpperCase(),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the vehicle details." };

  const yearFrom = year(formData, "year_from");
  const yearTo = year(formData, "year_to");
  if (yearFrom && yearTo && yearTo < yearFrom) {
    return { error: "The last year cannot be before the first." };
  }

  const id = text(formData, "vehicleId");
  const row = {
    ...parsed.data,
    variant: text(formData, "variant") || null,
    year_from: yearFrom,
    year_to: yearTo,
  };

  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("vehicles").update(row).eq("id", id)
    : await supabase.from("vehicles").insert(row);

  if (error) {
    return { error: /duplicate key/i.test(error.message)
      ? "That exact make, model, variant and year already exists."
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
 * Expects: type,make,model,variant,year_from,year_to,fitment_group
 * The whole file is validated before anything is written, so a bad row on
 * line 40 does not leave 39 half-imported vehicles behind.
 */
export async function importVehicles(_prev: FitmentState, formData: FormData): Promise<FitmentState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const who = await editor();
  if ("error" in who) return who;

  const raw = String(formData.get("csv") ?? "").trim();
  if (!raw) return { error: "Paste some CSV rows first." };

  const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (lines.length === 0) return { error: "Nothing to import." };

  // Skip a header row if present.
  if (/^type\s*,/i.test(lines[0])) lines.shift();

  type VehicleInsert = z.infer<typeof vehicleSchema> & {
    variant: string | null;
    year_from: number | null;
    year_to: number | null;
  };
  const rows: VehicleInsert[] = [];
  const problems: string[] = [];

  lines.forEach((line, i) => {
    const cells = line.split(",").map(c => c.trim());
    const [type, make, model, variant, from, to, group] = cells;
    const parsed = vehicleSchema.safeParse({
      vehicle_type: (type || "car").toLowerCase(),
      make, model,
      fitment_group: (group ?? "").toUpperCase(),
    });
    if (!parsed.success) {
      problems.push(`Line ${i + 1}: ${parsed.error.issues[0]?.message}`);
      return;
    }
    const yFrom = from ? Number(from) : null;
    const yTo = to ? Number(to) : null;
    if (yFrom && yTo && yTo < yFrom) {
      problems.push(`Line ${i + 1}: last year is before the first.`);
      return;
    }
    rows.push({
      ...parsed.data,
      variant: variant || null,
      year_from: Number.isInteger(yFrom) ? yFrom : null,
      year_to: Number.isInteger(yTo) ? yTo : null,
    });
  });

  if (problems.length > 0) {
    return { error: `Nothing was imported. ${problems.slice(0, 3).join(" ")}${problems.length > 3 ? ` (+${problems.length - 3} more)` : ""}` };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("vehicles").upsert(rows, { ignoreDuplicates: true });
  if (error) return { error: "Import failed. Check the columns and try again." };

  await recordAudit({
    actorId: who.id, action: "vehicle.imported", entityType: "vehicle",
    newValue: { count: rows.length } as unknown as Json,
  });

  revalidatePath("/admin/fitment");
  revalidatePath("/battery-finder");
  return { message: `Imported ${rows.length} ${rows.length === 1 ? "vehicle" : "vehicles"}.` };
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
