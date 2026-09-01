import { NextResponse, type NextRequest } from "next/server";
import { suggest } from "@/lib/catalog/suggest";

/** Instant search suggestions for the header overlay (section 6.5). */
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const term = new URL(request.url).searchParams.get("q") ?? "";
    const results = await suggest(term);

    return NextResponse.json(results, {
      // Short shared cache: the same prefix is typed constantly, but the
      // catalogue can change under it.
      headers: { "Cache-Control": "public, max-age=0, s-maxage=30" },
    });
  } catch (err) {
    console.error("[search API]", err);
    return NextResponse.json([], { status: 500 });
  }
}
