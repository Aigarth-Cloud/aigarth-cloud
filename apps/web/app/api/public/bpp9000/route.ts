import { NextResponse } from "next/server";
import { getBpp9000Live } from "@/lib/bpp9000/live";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/public/bpp9000
 *
 * Public JSON feed behind the BPP-9000 campaign page. No token, no
 * session: the counters describe the Aigarth registry, which is
 * already public.
 *
 * The browser polls this so the campaign page shows a reading rather
 * than a number frozen at build time. When the upstream service is
 * down the endpoint still answers 200 with `status: "offline"` and
 * empty totals, so the page can say so instead of showing an error.
 */
export async function GET() {
  const state = await getBpp9000Live({ fresh: true });
  return NextResponse.json(state, {
    status: 200,
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
