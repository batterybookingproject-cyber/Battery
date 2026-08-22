import { cookies } from "next/headers";

/**
 * The comparison list.
 *
 * It lives in a cookie rather than the database so a visitor can line up
 * batteries before signing in, and so the /compare page can render on the
 * server with no client state to hydrate. Only slugs are stored: prices,
 * capacities and warranties are always re-read from the catalogue, so a stale
 * cookie can never show a stale price.
 */
export const COMPARE_COOKIE = "vl_compare";

/** The table stays readable at four columns; beyond that it stops being a comparison. */
export const COMPARE_LIMIT = 4;

const SLUG = /^[a-z0-9][a-z0-9-]{0,79}$/;

/**
 * Slugs held by the cookie, in the order they were added.
 *
 * The cookie is the one part of this feature a visitor can edit by hand, so
 * anything that is not a plausible slug is dropped here rather than being
 * passed into a query, and the limit is enforced on read as well as on write.
 */
export function parseCompare(value: string | undefined | null): string[] {
  if (!value) return [];

  const slugs: string[] = [];
  for (const entry of value.split(",")) {
    const slug = entry.trim().toLowerCase();
    if (!SLUG.test(slug) || slugs.includes(slug)) continue;
    slugs.push(slug);
    if (slugs.length === COMPARE_LIMIT) break;
  }
  return slugs;
}

export function serializeCompare(slugs: string[]): string {
  return slugs.slice(0, COMPARE_LIMIT).join(",");
}

/** The caller's comparison list. Empty when nothing has been added. */
export async function getCompareSlugs(): Promise<string[]> {
  const store = await cookies();
  return parseCompare(store.get(COMPARE_COOKIE)?.value);
}
