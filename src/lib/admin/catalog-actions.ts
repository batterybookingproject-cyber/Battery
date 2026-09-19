"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured, NOT_CONFIGURED_MESSAGE } from "@/lib/supabase/config";
import { getSessionUser } from "@/lib/auth/session";
import { CATALOGUE_ROLES, ADMIN_ROLES, type UserRole } from "@/lib/auth/roles";
import { recordAudit } from "./audit";
import type { Json } from "@/types/database";

export type CatalogState = { error?: string; message?: string };

/**
 * Catalogue administration writes (documentation section 7).
 *
 * RLS is the real gate — a role the policies reject cannot write regardless of
 * what happens here. These role checks exist to produce a readable error
 * rather than a silent no-op. Every successful write is audited.
 */
async function actor(allowed: UserRole[]): Promise<{ id: string } | { error: string }> {
  const user = await getSessionUser();
  if (!user) return { error: "Please sign in again." };
  const role = user.profile?.role;
  if (!role || !allowed.includes(role)) return { error: "Your role cannot perform that action." };
  return { id: user.id };
}

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const num = (form: FormData, key: string): number | null => {
  const raw = text(form, key);
  if (raw === "") return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
};
const flag = (form: FormData, key: string) => form.get(key) === "on" || form.get(key) === "1";

/** URL-safe slug derived from a title when the field is left blank. */
const slugify = (value: string) =>
  value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// ---------------------------------------------------------------------------
// Products
// ---------------------------------------------------------------------------

const productSchema = z.object({
  title: z.string().trim().min(2, "Enter a product title.").max(200),
  sku: z.string().trim().min(2, "Enter a SKU.").max(60),
  price: z.number().min(0, "Price cannot be negative."),
  warranty_months: z.string().trim(),
  status: z.enum(["draft", "active", "archived"]),
});

export async function saveProduct(_prev: CatalogState, formData: FormData): Promise<CatalogState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const who = await actor(CATALOGUE_ROLES);
  if ("error" in who) return who;

  const id = text(formData, "productId");
  const title = text(formData, "title");
  const price = num(formData, "price") ?? 0;
  const compare = num(formData, "compare_at_price");

  // Auto-generate SKU from slug (or title) if not provided.
  const slug = slugify(text(formData, "slug") || title);
  const sku = text(formData, "sku") || slug;

  const parsed = productSchema.safeParse({
    title,
    sku,
    price,
    warranty_months: text(formData, "warranty_months") || "0",
    status: text(formData, "status") || "active",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the product details." };

  // The schema rejects an MRP below the selling price; say so plainly.
  if (compare !== null && compare < price) {
    return { error: "The MRP cannot be lower than the selling price." };
  }

  const row = {
    title: parsed.data.title,
    slug,
    sku: parsed.data.sku,
    description: text(formData, "description") || null,
    short_description: text(formData, "short_description") || null,
    brand_id: text(formData, "brand_id") || null,
    category_id: text(formData, "category_id") || null,
    tax_class_id: text(formData, "tax_class_id") || null,
    price,
    compare_at_price: compare,
    cost: num(formData, "cost"),
    core_charge: num(formData, "core_charge") ?? 0,
    warranty_months: parsed.data.warranty_months,
    // Shipping dimensions and the hazmat flag are no longer part of this form.
    // They are deliberately absent from this payload rather than read from a
    // field that no longer exists: num() would return null and flag() would
    // return false, so every save would quietly erase whatever was already
    // stored — and is_hazmat still drives the hazmat surcharge in
    // lib/cart/pricing.ts. Omitting the keys leaves existing values untouched.
    // tone and is_featured are no longer updated via this form.
    badge: text(formData, "badge") || null,
    status: parsed.data.status,
    meta_title: text(formData, "meta_title") || null,
    meta_description: text(formData, "meta_description") || null,
    published_at: parsed.data.status === "active" ? new Date().toISOString() : null,
  };

  const supabase = await createClient();

  if (id) {
    const { data: before } = await supabase.from("products").select("*").eq("id", id).maybeSingle();
    const { error } = await supabase.from("products").update(row).eq("id", id);
    if (error) return { error: describe(error.message) };

    // Sync the selling price to all variants of this product so the
    // storefront and cart always reflect the latest catalogue price.
    await supabase
      .from("product_variants")
      .update({ price: row.price })
      .eq("product_id", id);

    // Also update any existing cart items that still hold the old price,
    // so the cart sidebar and cart page show the correct amount immediately.
    const { data: variantIds } = await supabase
      .from("product_variants")
      .select("id")
      .eq("product_id", id);
    if (variantIds && variantIds.length > 0) {
      const ids = variantIds.map(v => v.id);
      await supabase
        .from("cart_items")
        .update({ unit_price: row.price })
        .in("variant_id", ids);
    }

    await recordAudit({
      actorId: who.id, action: "product.updated", entityType: "product", entityId: id,
      oldValue: before as unknown as Json, newValue: row as unknown as Json,
    });
    revalidatePath("/admin/products");
    revalidatePath(`/products/${row.slug}`);
    revalidatePath("/cart");
    revalidatePath("/checkout");
    redirect("/admin/products");
  }

  const { data: created, error } = await supabase.from("products").insert(row).select("id").single();
  if (error || !created) return { error: describe(error?.message ?? "") };

  // A product needs at least one variant to be sellable.
  await supabase.from("product_variants").insert({
    product_id: created.id, variant_name: "Standard", sku: `${row.sku}-STD`,
    price: row.price, stock_quantity: num(formData, "stock_quantity") ?? 0,
    low_stock_threshold: num(formData, "low_stock_threshold") ?? 5, is_default: true,
  });

  // Determine whether the chosen category uses vehicle fitment.
  // Inverter, Solar and Generator batteries don't have a DIN case size.
  const NO_FITMENT_SLUGS = new Set(["inverter-batteries", "solar-batteries", "generator-batteries"]);
  let isNoFitmentCategory = false;
  if (row.category_id) {
    const { data: catRow } = await supabase
      .from("categories").select("slug").eq("id", row.category_id).maybeSingle();
    isNoFitmentCategory = catRow ? NO_FITMENT_SLUGS.has(catRow.slug) : false;
  }

  // Add common filterable specifications.
  // "Case" (DIN case size) is only relevant for vehicle batteries — skip it
  // for inverter, solar and generator products.
  const defaultSpecs = [
    { product_id: created.id, spec_key: "Capacity", spec_value: "-", spec_unit: "Ah", display_order: 10, is_filterable: true },
    { product_id: created.id, spec_key: "CCA", spec_value: "-", spec_unit: null, display_order: 15, is_filterable: false },
    { product_id: created.id, spec_key: "Voltage", spec_value: "12", spec_unit: "V", display_order: 20, is_filterable: true },
    ...(!isNoFitmentCategory
      ? [{ product_id: created.id, spec_key: "Case", spec_value: "-", display_order: 30, is_filterable: true }]
      : []),
  ];
  await supabase.from("product_specifications").insert(defaultSpecs);

  await recordAudit({
    actorId: who.id, action: "product.created", entityType: "product", entityId: created.id,
    newValue: row as unknown as Json,
  });

  revalidatePath("/admin/products");
  redirect(`/admin/products/${created.id}`);
}


/** Turns Postgres constraint errors into something a shop manager can act on. */
function describe(message: string): string {
  if (/products_slug_key/.test(message)) return "That URL slug is already in use.";
  if (/products_sku_key|product_variants_sku_key/.test(message)) return "That SKU is already in use.";
  if (/products_compare_price_sane/.test(message)) return "The MRP cannot be lower than the selling price.";
  return "Could not save. Please check the fields and try again.";
}

export async function archiveProduct(_prev: CatalogState, formData: FormData): Promise<CatalogState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };
  const who = await actor(CATALOGUE_ROLES);
  if ("error" in who) return who;

  const id = text(formData, "productId");
  if (!id) return { error: "Unknown product." };

  const supabase = await createClient();
  // Archive rather than delete: order history references the product.
  const { error } = await supabase.from("products").update({ status: "archived" }).eq("id", id);
  if (error) return { error: "Could not archive that product." };

  await recordAudit({ actorId: who.id, action: "product.archived", entityType: "product", entityId: id });
  revalidatePath("/admin/products");
  return { message: "Product archived." };
}

export async function deleteProduct(_prev: CatalogState, formData: FormData): Promise<CatalogState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };
  const who = await actor(CATALOGUE_ROLES);
  if ("error" in who) return who;

  const id = text(formData, "productId");
  if (!id) return { error: "Unknown product." };

  const supabase = await createClient();
  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) return { error: "Could not delete product. It may be referenced by an order." };

  await recordAudit({ actorId: who.id, action: "product.deleted", entityType: "product", entityId: id });
  revalidatePath("/admin/products");
  return { message: "Product deleted." };
}

// --- variants and specifications -------------------------------------------

export async function saveVariant(_prev: CatalogState, formData: FormData): Promise<CatalogState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };
  const who = await actor(CATALOGUE_ROLES);
  if ("error" in who) return who;

  const productId = text(formData, "productId");
  const id = text(formData, "variantId");
  const name = text(formData, "variant_name");
  const sku = text(formData, "sku");
  if (!productId || !name || !sku) return { error: "Enter a variant name and SKU." };

  const row = {
    product_id: productId, variant_name: name, sku,
    price: num(formData, "price") ?? 0,
    stock_quantity: Math.max(0, num(formData, "stock_quantity") ?? 0),
    low_stock_threshold: Math.max(0, num(formData, "low_stock_threshold") ?? 5),
  };

  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("product_variants").update(row).eq("id", id)
    : await supabase.from("product_variants").insert(row);
  if (error) return { error: describe(error.message) };

  await recordAudit({
    actorId: who.id, action: id ? "variant.updated" : "variant.created",
    entityType: "product_variant", entityId: id || null, newValue: row as unknown as Json,
  });

  revalidatePath(`/admin/products/${productId}`);
  return { message: `Variant ${name} saved.` };
}

export async function deleteVariant(_prev: CatalogState, formData: FormData): Promise<CatalogState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };
  const who = await actor(CATALOGUE_ROLES);
  if ("error" in who) return who;

  const id = text(formData, "variantId");
  const productId = text(formData, "productId");
  if (!id) return { error: "Unknown variant." };

  const supabase = await createClient();
  const { error } = await supabase.from("product_variants").delete().eq("id", id);
  if (error) return { error: "Could not remove that variant. It may be referenced by an order." };

  await recordAudit({ actorId: who.id, action: "variant.deleted", entityType: "product_variant", entityId: id });
  revalidatePath(`/admin/products/${productId}`);
  return { message: "Variant removed." };
}

export async function saveSpecification(_prev: CatalogState, formData: FormData): Promise<CatalogState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };
  const who = await actor(CATALOGUE_ROLES);
  if ("error" in who) return who;

  const specId = text(formData, "specId");
  const productId = text(formData, "productId");
  const key = text(formData, "spec_key");
  const value = text(formData, "spec_value");
  if (!productId || !key || !value) return { error: "Enter both a name and a value." };

  const supabase = await createClient();

  // Auto-assign display order: Voltage → 1, Capacity → 2, CCA → 3, Fitment Group → 4, others → 99.
  const SPEC_ORDER: Record<string, number> = { voltage: 1, capacity: 2, cca: 3, "fitment group": 4 };
  // Normalize legacy "Case" key to "Fitment Group".
  const normalizedKey = key.toLowerCase() === "case" ? "Fitment Group" : key;
  const displayOrder = SPEC_ORDER[normalizedKey.toLowerCase()] ?? 99;

  let error;
  if (specId) {
    ({ error } = await supabase.from("product_specifications").update({
      spec_key: normalizedKey, spec_value: value,
      spec_unit: text(formData, "spec_unit") || null,
      display_order: displayOrder,
      is_filterable: flag(formData, "is_filterable"),
    }).eq("id", specId));
  } else {
    ({ error } = await supabase.from("product_specifications").insert({
      product_id: productId, spec_key: normalizedKey, spec_value: value,
      spec_unit: text(formData, "spec_unit") || null,
      display_order: displayOrder,
      is_filterable: flag(formData, "is_filterable"),
    }));
  }

  if (error) return { error: "Could not save that specification." };

  await recordAudit({
    actorId: who.id, action: "specification.saved", entityType: "product", entityId: productId,
    newValue: { key, value } as unknown as Json,
  });
  revalidatePath(`/admin/products/${productId}`);
  return { message: `${key} saved.` };
}

export async function deleteSpecification(_prev: CatalogState, formData: FormData): Promise<CatalogState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };
  const who = await actor(CATALOGUE_ROLES);
  if ("error" in who) return who;

  const id = text(formData, "specId");
  const productId = text(formData, "productId");
  const supabase = await createClient();
  await supabase.from("product_specifications").delete().eq("id", id);

  await recordAudit({ actorId: who.id, action: "specification.deleted", entityType: "product", entityId: productId });
  revalidatePath(`/admin/products/${productId}`);
  return { message: "Specification removed." };
}

// ---------------------------------------------------------------------------
// Categories and brands
// ---------------------------------------------------------------------------

export async function saveCategory(_prev: CatalogState, formData: FormData): Promise<CatalogState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };
  const who = await actor(CATALOGUE_ROLES);
  if ("error" in who) return who;

  const id = text(formData, "categoryId");
  const name = text(formData, "name");
  if (!name) return { error: "Enter a category name." };

  const parentId = text(formData, "parent_id") || null;
  // The schema forbids a category being its own parent; catch it here too.
  if (id && parentId === id) return { error: "A category cannot be its own parent." };

  const row = {
    name, slug: slugify(text(formData, "slug") || name),
    parent_id: parentId,
    description: text(formData, "description") || null,
    image_url: text(formData, "image_url") || null,
    sort_order: num(formData, "sort_order") ?? 0,
    is_active: flag(formData, "is_active"),
  };

  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("categories").update(row).eq("id", id)
    : await supabase.from("categories").insert(row);
  if (error) return { error: /slug/.test(error.message) ? "That slug is already in use." : "Could not save that category." };

  await recordAudit({
    actorId: who.id, action: id ? "category.updated" : "category.created",
    entityType: "category", entityId: id || null, newValue: row as unknown as Json,
  });
  revalidatePath("/admin/categories");
  return { message: `${name} saved.` };
}

export async function deleteCategory(_prev: CatalogState, formData: FormData): Promise<CatalogState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };
  const who = await actor(CATALOGUE_ROLES);
  if ("error" in who) return who;

  const id = text(formData, "categoryId");
  if (!id) return { error: "Unknown category." };

  const supabase = await createClient();
  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) return { error: "Could not remove that category. It may contain products or subcategories." };

  await recordAudit({ actorId: who.id, action: "category.deleted", entityType: "category", entityId: id });
  revalidatePath("/admin/categories");
  return { message: "Category removed." };
}

export async function saveBrand(_prev: CatalogState, formData: FormData): Promise<CatalogState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };
  const who = await actor(CATALOGUE_ROLES);
  if ("error" in who) return who;

  const id = text(formData, "brandId");
  const name = text(formData, "name");
  if (!name) return { error: "Enter a brand name." };

  const row = {
    name, slug: slugify(text(formData, "slug") || name),
    description: text(formData, "description") || null,
    logo_url: text(formData, "logo_url") || null,
    is_featured: flag(formData, "is_featured"),
    sort_order: num(formData, "sort_order") ?? 0,
  };

  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("brands").update(row).eq("id", id)
    : await supabase.from("brands").insert(row);
  if (error) return { error: /slug/.test(error.message) ? "That slug is already in use." : "Could not save that brand." };

  await recordAudit({
    actorId: who.id, action: id ? "brand.updated" : "brand.created",
    entityType: "brand", entityId: id || null, newValue: row as unknown as Json,
  });
  revalidatePath("/admin/brands");
  return { message: `${name} saved.` };
}

export async function deleteBrand(_prev: CatalogState, formData: FormData): Promise<CatalogState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };
  const who = await actor(CATALOGUE_ROLES);
  if ("error" in who) return who;

  const id = text(formData, "brandId");
  if (!id) return { error: "Unknown brand." };

  const supabase = await createClient();
  const { error } = await supabase.from("brands").delete().eq("id", id);
  if (error) return { error: "Could not remove that brand. It may contain products." };

  await recordAudit({ actorId: who.id, action: "brand.deleted", entityType: "brand", entityId: id });
  revalidatePath("/admin/brands");
  return { message: "Brand removed." };
}

// ---------------------------------------------------------------------------
// Tax, shipping and settings — manager and above
// ---------------------------------------------------------------------------

export async function saveTaxClass(_prev: CatalogState, formData: FormData): Promise<CatalogState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };
  const who = await actor(ADMIN_ROLES);
  if ("error" in who) return who;

  const id = text(formData, "taxClassId");
  const name = text(formData, "name");
  const rate = num(formData, "rate_percent");
  if (!name) return { error: "Enter a tax class name." };
  if (rate === null || rate < 0 || rate > 100) return { error: "Enter a rate between 0 and 100." };

  const row = {
    name, hsn_code: text(formData, "hsn_code") || null,
    rate_percent: rate, is_inclusive: flag(formData, "is_inclusive"),
  };

  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("tax_classes").update(row).eq("id", id)
    : await supabase.from("tax_classes").insert(row);
  if (error) return { error: "Could not save that tax class." };

  await recordAudit({
    actorId: who.id, action: id ? "tax_class.updated" : "tax_class.created",
    entityType: "tax_class", entityId: id || null, newValue: row as unknown as Json,
  });
  revalidatePath("/admin/tax");
  return { message: `${name} saved.` };
}

export async function deleteTaxClass(_prev: CatalogState, formData: FormData): Promise<CatalogState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };
  const who = await actor(ADMIN_ROLES);
  if ("error" in who) return who;

  const id = text(formData, "taxClassId");
  if (!id) return { error: "Unknown tax class." };

  const supabase = await createClient();
  const { error } = await supabase.from("tax_classes").delete().eq("id", id);
  if (error) return { error: "Could not remove that tax class. It may be referenced by products." };

  await recordAudit({ actorId: who.id, action: "tax_class.deleted", entityType: "tax_class", entityId: id });
  revalidatePath("/admin/tax");
  return { message: "Tax class removed." };
}

export async function saveShippingZone(_prev: CatalogState, formData: FormData): Promise<CatalogState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };
  const who = await actor(ADMIN_ROLES);
  if ("error" in who) return who;

  const id = text(formData, "zoneId");
  const name = text(formData, "name");
  if (!name) return { error: "Enter a zone name." };

  const list = (raw: string) => raw.split(/[,\n]/).map(s => s.trim()).filter(Boolean);

  const row = {
    name, country: text(formData, "country") || "India",
    states: list(text(formData, "states")),
    pincodes: list(text(formData, "pincodes")),
    is_active: flag(formData, "is_active"),
    sort_order: num(formData, "sort_order") ?? 0,
  };

  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("shipping_zones").update(row).eq("id", id)
    : await supabase.from("shipping_zones").insert(row);
  if (error) return { error: /name/.test(error.message) ? "A zone with that name already exists." : "Could not save that zone." };

  await recordAudit({
    actorId: who.id, action: id ? "shipping_zone.updated" : "shipping_zone.created",
    entityType: "shipping_zone", entityId: id || null, newValue: row as unknown as Json,
  });
  revalidatePath("/admin/shipping");
  return { message: `${name} saved.` };
}

export async function saveShippingRate(_prev: CatalogState, formData: FormData): Promise<CatalogState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };
  const who = await actor(ADMIN_ROLES);
  if ("error" in who) return who;

  const zoneId = text(formData, "zoneId");
  const id = text(formData, "rateId");
  const name = text(formData, "name");
  if (!zoneId || !name) return { error: "Enter a rate name." };

  const kind = z.enum(["flat", "weight_slab", "free_above"])
    .safeParse(text(formData, "kind") || "flat");
  if (!kind.success) return { error: "Pick a rate type." };

  const row = {
    zone_id: zoneId, name, kind: kind.data,
    amount: num(formData, "amount") ?? 0,
    free_above_value: num(formData, "free_above_value"),
    hazmat_surcharge: num(formData, "hazmat_surcharge") ?? 0,
    delivery_estimate: text(formData, "delivery_estimate") || null,
    is_active: flag(formData, "is_active"),
  };

  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("shipping_rates").update(row).eq("id", id)
    : await supabase.from("shipping_rates").insert(row);
  if (error) return { error: "Could not save that rate. Each zone needs unique rate names." };

  await recordAudit({
    actorId: who.id, action: id ? "shipping_rate.updated" : "shipping_rate.created",
    entityType: "shipping_rate", entityId: id || null, newValue: row as unknown as Json,
  });
  revalidatePath("/admin/shipping");
  return { message: `${name} saved.` };
}

export async function saveStoreSettings(_prev: CatalogState, formData: FormData): Promise<CatalogState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };
  // Store settings are super-admin only, matching the RLS policy.
  const who = await actor(["super_admin"]);
  if ("error" in who) return who;

  const store = {
    name: text(formData, "store_name") || "BatteryBooking",
    city: text(formData, "store_city") || "Bengaluru",
    phone: text(formData, "store_phone"),
    email: text(formData, "store_email"),
    address: text(formData, "store_address"),
    hours: text(formData, "store_hours"),
    currency: "INR",
  };
  const checkout = {
    cod_enabled: flag(formData, "cod_enabled"),
    min_order_value: num(formData, "min_order_value") ?? 0,
    maintenance_mode: flag(formData, "maintenance_mode"),
  };

  const supabase = await createClient();
  const { error } = await supabase.from("store_settings").upsert([
    { key: "store", value: store as unknown as Json, updated_by: who.id },
    { key: "checkout", value: checkout as unknown as Json, updated_by: who.id },
  ], { onConflict: "key" });

  if (error) return { error: "Could not save the settings." };

  await recordAudit({
    actorId: who.id, action: "settings.updated", entityType: "store_settings",
    newValue: { store, checkout } as unknown as Json,
  });
  revalidatePath("/admin/settings");
  return { message: "Store settings saved." };
}

// ---------------------------------------------------------------------------
// Content
// ---------------------------------------------------------------------------

export async function saveCmsPage(_prev: CatalogState, formData: FormData): Promise<CatalogState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };
  const who = await actor(CATALOGUE_ROLES);
  if ("error" in who) return who;

  const id = text(formData, "pageId");
  const slug = slugify(text(formData, "slug"));
  const title = text(formData, "title");
  if (!slug || !title) return { error: "Enter a slug and a title." };

  const row = {
    slug, title,
    content: text(formData, "content") || null,
    meta_title: text(formData, "meta_title") || null,
    meta_description: text(formData, "meta_description") || null,
    is_published: flag(formData, "is_published"),
    updated_by: who.id,
  };

  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("cms_pages").update(row).eq("id", id)
    : await supabase.from("cms_pages").insert(row);
  if (error) return { error: /slug/.test(error.message) ? "That slug is already in use." : "Could not save that page." };

  await recordAudit({
    actorId: who.id, action: id ? "cms_page.updated" : "cms_page.created",
    entityType: "cms_page", entityId: id || null, newValue: { slug, title } as unknown as Json,
  });
  revalidatePath("/admin/content");
  revalidatePath(`/${slug}`);
  return { message: `${title} saved.` };
}

export async function saveFaq(_prev: CatalogState, formData: FormData): Promise<CatalogState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };
  const who = await actor(CATALOGUE_ROLES);
  if ("error" in who) return who;

  const id = text(formData, "faqId");
  const question = text(formData, "question");
  const answer = text(formData, "answer");
  if (!question || !answer) return { error: "Enter both a question and an answer." };

  const row = {
    category: text(formData, "category") || "General",
    question, answer,
    sort_order: num(formData, "sort_order") ?? 0,
    is_active: flag(formData, "is_active"),
  };

  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("faqs").update(row).eq("id", id)
    : await supabase.from("faqs").insert(row);
  if (error) return { error: "That question already exists." };

  await recordAudit({
    actorId: who.id, action: id ? "faq.updated" : "faq.created",
    entityType: "faq", entityId: id || null, newValue: row as unknown as Json,
  });
  revalidatePath("/admin/content");
  revalidatePath("/faq");
  return { message: "FAQ saved." };
}

export async function saveBanner(_prev: CatalogState, formData: FormData): Promise<CatalogState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };
  const who = await actor(CATALOGUE_ROLES);
  if ("error" in who) return who;

  const id = text(formData, "bannerId");
  const placement = z.enum(["home_hero", "home_promo", "category", "checkout"])
    .safeParse(text(formData, "placement") || "home_hero");
  if (!placement.success) return { error: "Pick a placement." };

  const row = {
    placement: placement.data,
    heading: text(formData, "heading") || null,
    subheading: text(formData, "subheading") || null,
    cta_text: text(formData, "cta_text") || null,
    cta_link: text(formData, "cta_link") || null,
    image_url: text(formData, "image_url") || null,
    sort_order: num(formData, "sort_order") ?? 0,
    is_active: flag(formData, "is_active"),
  };

  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("banners").update(row).eq("id", id)
    : await supabase.from("banners").insert(row);
  if (error) return { error: "Could not save that banner." };

  await recordAudit({
    actorId: who.id, action: id ? "banner.updated" : "banner.created",
    entityType: "banner", entityId: id || null, newValue: row as unknown as Json,
  });
  revalidatePath("/admin/content");
  revalidatePath("/");
  return { message: "Banner saved." };
}

// ---------------------------------------------------------------------------
// Serviceable pincodes
// ---------------------------------------------------------------------------

export async function savePincode(_prev: CatalogState, formData: FormData): Promise<CatalogState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };
  const who = await actor(ADMIN_ROLES);
  if ("error" in who) return who;

  const id = text(formData, "pincodeId");
  const pincode = text(formData, "pincode");
  if (!pincode || !/^\d{6}$/.test(pincode)) return { error: "Enter a valid 6-digit pincode." };

  const row = {
    pincode,
    area_name: text(formData, "area_name") || null,
    city: text(formData, "city") || "Bengaluru",
    state: text(formData, "state") || "Karnataka",
    is_active: flag(formData, "is_active"),
    delivery_estimate: text(formData, "delivery_estimate") || "Same day / next day",
  };

  const supabase = await createClient();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = supabase as any;
  const { error } = id
    ? await db.from("serviceable_pincodes").update(row).eq("id", id)
    : await db.from("serviceable_pincodes").insert(row);

  if (error) {
    if (/serviceable_pincodes_code_idx/.test(error.message) || /duplicate/.test(error.message)) {
      return { error: `Pincode ${pincode} is already added.` };
    }
    return { error: "Could not save that pincode." };
  }

  await recordAudit({
    actorId: who.id, action: id ? "pincode.updated" : "pincode.created",
    entityType: "serviceable_pincode", entityId: id || null, newValue: row as unknown as Json,
  });
  revalidatePath("/admin/pincodes");
  return { message: `${pincode}${row.area_name ? ` (${row.area_name})` : ""} saved.` };
}

export async function deletePincode(_prev: CatalogState, formData: FormData): Promise<CatalogState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };
  const who = await actor(ADMIN_ROLES);
  if ("error" in who) return who;

  const id = text(formData, "pincodeId");
  if (!id) return { error: "Unknown pincode." };

  const supabase = await createClient();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (supabase as any).from("serviceable_pincodes").delete().eq("id", id);
  if (error) return { error: "Could not remove that pincode." };

  await recordAudit({ actorId: who.id, action: "pincode.deleted", entityType: "serviceable_pincode", entityId: id });
  revalidatePath("/admin/pincodes");
  return { message: "Pincode removed." };
}

export async function togglePincode(_prev: CatalogState, formData: FormData): Promise<CatalogState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };
  const who = await actor(ADMIN_ROLES);
  if ("error" in who) return who;

  const id = text(formData, "pincodeId");
  const active = flag(formData, "is_active");
  if (!id) return { error: "Unknown pincode." };

  const supabase = await createClient();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (supabase as any).from("serviceable_pincodes").update({ is_active: active }).eq("id", id);
  if (error) return { error: "Could not update that pincode." };

  await recordAudit({
    actorId: who.id, action: "pincode.toggled", entityType: "serviceable_pincode", entityId: id,
    newValue: { is_active: active } as unknown as Json,
  });
  revalidatePath("/admin/pincodes");
  return { message: active ? "Pincode activated." : "Pincode deactivated." };
}
