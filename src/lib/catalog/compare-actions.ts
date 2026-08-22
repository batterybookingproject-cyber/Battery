"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { COMPARE_COOKIE, COMPARE_LIMIT, parseCompare, serializeCompare } from "./compare";

export type CompareState = {
  error?: string;
  message?: string;
  /** Whether the product the form posted is on the list once the action finishes. */
  active?: boolean;
};

/**
 * Comparison list mutations.
 *
 * Nothing here touches the database: the list is a browser-side preference, so
 * adding a battery costs one cookie write. The slug is validated on the way in
 * and again on the way out (parseCompare), and /compare re-reads every product
 * from the catalogue when it renders.
 */
const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 30,
};

async function write(slugs: string[]): Promise<void> {
  const store = await cookies();
  if (slugs.length === 0) store.delete(COMPARE_COOKIE);
  else store.set(COMPARE_COOKIE, serializeCompare(slugs), COOKIE_OPTIONS);

  // The page being posted from re-renders anyway; this keeps /compare itself
  // in step when the battery was added from a card somewhere else.
  revalidatePath("/compare");
}

async function currentSlugs(): Promise<string[]> {
  const store = await cookies();
  return parseCompare(store.get(COMPARE_COOKIE)?.value);
}

/** Adds a battery to the comparison, or takes it off if it is already there. */
export async function toggleCompare(_prev: CompareState, formData: FormData): Promise<CompareState> {
  const slug = String(formData.get("slug") ?? "").trim().toLowerCase();
  if (!slug) return { error: "Unknown product." };

  const slugs = await currentSlugs();

  if (slugs.includes(slug)) {
    await write(slugs.filter(s => s !== slug));
    return { message: "Removed from comparison.", active: false };
  }

  // Full: say so rather than silently dropping the oldest entry, because the
  // visitor chose those four.
  if (slugs.length >= COMPARE_LIMIT) {
    return {
      error: `You can compare ${COMPARE_LIMIT} batteries at a time. Remove one first.`,
      active: false,
    };
  }

  await write([...slugs, slug]);
  return { message: "Added to comparison.", active: true };
}

/** Empties the comparison list. */
export async function clearCompare(_prev: CompareState, _formData: FormData): Promise<CompareState> {
  await write([]);
  return { message: "Comparison cleared." };
}
