"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured, NOT_CONFIGURED_MESSAGE } from "@/lib/supabase/config";
import { getSessionUser } from "@/lib/auth/session";
import { CATALOGUE_ROLES } from "@/lib/auth/roles";
import { recordAudit } from "./audit";

export type MediaState = { error?: string; message?: string };

/**
 * Product image management (documentation section 7, module 4).
 *
 * Uploads go through the ordinary cookie client, so the storage policy from
 * migration 0009 decides who may write — a support user's upload is rejected
 * by Supabase, not by this code.
 */

const BUCKET = "product-images";
const MAX_BYTES = 5 * 1024 * 1024;                       // matches the bucket limit
const ALLOWED = ["image/png", "image/jpeg", "image/webp", "image/avif"];

async function editor(): Promise<{ id: string } | { error: string }> {
  const user = await getSessionUser();
  if (!user) return { error: "Please sign in again." };
  const role = user.profile?.role;
  if (!role || !CATALOGUE_ROLES.includes(role)) {
    return { error: "Your role cannot change product images." };
  }
  return { id: user.id };
}

/**
 * Refreshes every surface a product photo appears on.
 *
 * Revalidating only the admin page left the storefront serving a render made
 * before the photo existed — the product page is statically generated, so it
 * would not have picked the image up on its own. The route pattern is used
 * rather than a concrete slug so the caller does not have to look one up.
 */
function revalidateProductSurfaces(productId: string): void {
  revalidatePath(`/admin/products/${productId}`);
  revalidatePath("/products/[slug]", "page");
  revalidatePath("/products");
  revalidatePath("/");
}

/** Keeps the stored filename predictable and free of anything path-like. */
function safeName(original: string): string {
  const dot = original.lastIndexOf(".");
  const ext = dot > -1 ? original.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, "") : "jpg";
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext || "jpg"}`;
}

export async function uploadProductImage(_prev: MediaState, formData: FormData): Promise<MediaState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const who = await editor();
  if ("error" in who) return who;

  const productId = String(formData.get("productId") ?? "");
  const file = formData.get("file");
  const altText = String(formData.get("alt_text") ?? "").trim();

  if (!productId) return { error: "Unknown product." };
  if (!(file instanceof File) || file.size === 0) return { error: "Choose an image to upload." };
  if (file.size > MAX_BYTES) return { error: "That image is larger than 5 MB." };
  if (!ALLOWED.includes(file.type)) return { error: "Use a PNG, JPEG, WebP or AVIF image." };
  // Section 15.1 asks for alt text to be enforced at upload.
  if (altText.length < 3) return { error: "Describe the image for screen readers and search engines." };

  const supabase = await createClient();
  const path = `${productId}/${safeName(file.name)}`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });

  if (uploadError) {
    return { error: `Upload failed: ${uploadError.message}` };
  }

  const { data: { publicUrl } } = supabase.storage.from(BUCKET).getPublicUrl(path);

  // First image for a product becomes the primary one.
  const { count } = await supabase
    .from("product_images")
    .select("id", { count: "exact", head: true })
    .eq("product_id", productId);

  const { error } = await supabase.from("product_images").insert({
    product_id: productId,
    url: publicUrl,
    alt_text: altText,
    sort_order: count ?? 0,
    is_primary: (count ?? 0) === 0,
  });

  if (error) {
    // Do not leave the file orphaned in storage if the row fails.
    await supabase.storage.from(BUCKET).remove([path]);
    return { error: "Could not save that image." };
  }

  await recordAudit({
    actorId: who.id, action: "product_image.uploaded",
    entityType: "product", entityId: productId, newValue: { path, altText },
  });

  revalidateProductSurfaces(productId);
  return { message: "Image uploaded." };
}

/**
 * Single-image upload for records that store one URL on the row itself —
 * category banners, brand logos and homepage banners.
 *
 * Unlike product images this is called imperatively from a client component
 * rather than through a form action, because these fields sit inside a larger
 * form and HTML does not allow a form inside a form. The component uploads on
 * pick, then carries the returned URL in a hidden input so the surrounding
 * form saves it exactly as it used to save a pasted one.
 */
export type UploadResult = { url?: string; error?: string };

// Mirrors the buckets created in migration 0009. Sizes and types are repeated
// here so the person gets a useful message instead of a raw storage rejection.
const INLINE_BUCKETS = {
  "brand-logos": {
    maxBytes: 2 * 1024 * 1024,
    allowed: ["image/png", "image/jpeg", "image/webp", "image/svg+xml"],
    label: "PNG, JPEG, WebP or SVG up to 2 MB",
  },
  banners: {
    maxBytes: 8 * 1024 * 1024,
    allowed: ["image/png", "image/jpeg", "image/webp", "image/avif"],
    label: "PNG, JPEG, WebP or AVIF up to 8 MB",
  },
} as const;

export type InlineBucket = keyof typeof INLINE_BUCKETS;

export async function uploadInlineImage(formData: FormData): Promise<UploadResult> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const who = await editor();
  if ("error" in who) return who;

  // Never trust a bucket name off the wire — only these two are writable here,
  // which keeps invoices and documents out of reach of this endpoint.
  const bucket = String(formData.get("bucket") ?? "") as InlineBucket;
  const config = INLINE_BUCKETS[bucket];
  if (!config) return { error: "Unknown image type." };

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose an image to upload." };
  if (file.size > config.maxBytes) return { error: `That image is too large. Use ${config.label}.` };
  if (!config.allowed.includes(file.type as never)) return { error: `Use ${config.label}.` };

  const folder = String(formData.get("folder") ?? "misc").replace(/[^a-z0-9-]/gi, "") || "misc";

  const supabase = await createClient();
  const path = `${folder}/${safeName(file.name)}`;

  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(path, file, { contentType: file.type, upsert: false });

  if (uploadError) return { error: `Upload failed: ${uploadError.message}` };

  const { data: { publicUrl } } = supabase.storage.from(bucket).getPublicUrl(path);

  await recordAudit({
    actorId: who.id, action: "media.uploaded",
    entityType: "storage", entityId: bucket, newValue: { path },
  });

  return { url: publicUrl };
}

export async function deleteProductImage(_prev: MediaState, formData: FormData): Promise<MediaState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const who = await editor();
  if ("error" in who) return who;

  const imageId = String(formData.get("imageId") ?? "");
  const productId = String(formData.get("productId") ?? "");
  if (!imageId) return { error: "Unknown image." };

  const supabase = await createClient();
  const { data: image } = await supabase
    .from("product_images").select("url, is_primary").eq("id", imageId).maybeSingle();

  const { error } = await supabase.from("product_images").delete().eq("id", imageId);
  if (error) return { error: "Could not remove that image." };

  // Remove the stored object too, deriving its path from the public URL.
  if (image?.url) {
    const marker = `/${BUCKET}/`;
    const at = image.url.indexOf(marker);
    if (at > -1) await supabase.storage.from(BUCKET).remove([image.url.slice(at + marker.length)]);
  }

  // Never leave a product with images but no primary.
  if (image?.is_primary) {
    const { data: next } = await supabase
      .from("product_images").select("id").eq("product_id", productId)
      .order("sort_order").limit(1).maybeSingle();
    if (next) await supabase.from("product_images").update({ is_primary: true }).eq("id", next.id);
  }

  await recordAudit({
    actorId: who.id, action: "product_image.deleted",
    entityType: "product", entityId: productId, oldValue: { url: image?.url },
  });

  revalidateProductSurfaces(productId);
  return { message: "Image removed." };
}

export async function setPrimaryImage(_prev: MediaState, formData: FormData): Promise<MediaState> {
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_MESSAGE };

  const who = await editor();
  if ("error" in who) return who;

  const imageId = String(formData.get("imageId") ?? "");
  const productId = String(formData.get("productId") ?? "");
  if (!imageId || !productId) return { error: "Unknown image." };

  const supabase = await createClient();
  // A partial unique index allows only one primary per product, so clear the
  // old one before setting the new.
  await supabase.from("product_images")
    .update({ is_primary: false }).eq("product_id", productId).eq("is_primary", true);

  const { error } = await supabase.from("product_images").update({ is_primary: true }).eq("id", imageId);
  if (error) return { error: "Could not set that as the main image." };

  await recordAudit({
    actorId: who.id, action: "product_image.primary_set",
    entityType: "product", entityId: productId, newValue: { imageId },
  });

  revalidateProductSurfaces(productId);
  return { message: "Main image updated." };
}
