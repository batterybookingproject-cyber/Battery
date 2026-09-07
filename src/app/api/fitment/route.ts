import { NextResponse, type NextRequest } from "next/server";
import { findVehicles, findBatteriesForGroup, getFinderCategories, getBrandsForCategory } from "@/lib/catalog/quick-finder";

/**
 * Home page quick finder.
 *
 *   ?categories              -> active finder category tabs
 *   ?category=Car&q=creta   -> matching vehicles
 *   ?group=DIN50            -> batteries that fit that group
 *   ?brands&slug=inverter-batteries -> brands available in a category
 */
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const params = new URL(request.url).searchParams;

    // Return dynamic category tabs for the QuickFinder UI.
    if (params.has("categories")) {
      return NextResponse.json(
        { categories: await getFinderCategories() },
        { headers: { "Cache-Control": "public, max-age=0, s-maxage=120" } },
      );
    }

    // Return brand list for a no-fitment category.
    if (params.has("brands")) {
      const slug = params.get("slug") ?? "";
      return NextResponse.json(
        { brands: await getBrandsForCategory(slug) },
        { headers: { "Cache-Control": "public, max-age=0, s-maxage=120" } },
      );
    }

    const group = params.get("group");

    if (group) {
      return NextResponse.json(
        { batteries: await findBatteriesForGroup(group) },
        { headers: { "Cache-Control": "public, max-age=0, s-maxage=60" } },
      );
    }

    const category = params.get("category") ?? "Car";
    const q = params.get("q") ?? "";

    return NextResponse.json(
      { vehicles: await findVehicles(category, q) },
      { headers: { "Cache-Control": "public, max-age=0, s-maxage=30" } },
    );
  } catch (error) {
    console.error("[fitment API]", error);
    return NextResponse.json(
      { vehicles: [], batteries: [], error: "Search failed" },
      { status: 500 },
    );
  }
}
