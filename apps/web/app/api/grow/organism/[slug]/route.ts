/**
 * GET /api/grow/organism/[slug]
 *
 *   Server-side proxy that fetches the public summary of a single
 *   organism from the ANN service. Used by the OrganismDetail
 *   page (when the local experiment has a slug) and by the
 *   public share page (when the slug resolves on the server).
 *
 *   Auth: optional. Public organisms resolve without a session;
 *   private/unlisted return 404 unless the caller owns them
 *   (the ANN service enforces this — we just forward).
 *
 *   Why a proxy:
 *     - Lets the OrganismDetail page stay client-only (it reads
 *       localStorage for the experiment record) while still
 *       pulling the server-side lineage + fitness data on demand.
 *     - Lets us cache / de-dupe server-side if we want to later.
 */

import { NextResponse } from "next/server";
import { getSession } from "@/lib/server/session";
import type { ServerOrganismSummary } from "@/lib/grow/aigarth";

export async function GET(_req: Request, props: { params: Promise<{ slug: string }> }) {
  const params = await props.params;
  const session = await getSession();
  const slug = params.slug;
  if (!slug) {
    return NextResponse.json({ ok: false, error: "missing_slug" }, { status: 400 });
  }
  const annBase = process.env.AIGARTH_ANN_URL ?? "http://localhost:7006";

  const headers: Record<string, string> = { accept: "application/json" };
  if (session?.accessToken) {
    headers.authorization = `Bearer ${session.accessToken}`;
  }

  try {
    const [summaryRes, fitnessRes, lineageRes] = await Promise.all([
      fetch(`${annBase}/v1/organisms/${encodeURIComponent(slug)}`, { headers, cache: "no-store" }),
      fetch(`${annBase}/v1/organisms/${encodeURIComponent(slug)}/fitness?limit=200`, {
        headers,
        cache: "no-store",
      }),
      fetch(`${annBase}/v1/organisms/${encodeURIComponent(slug)}/lineage`, {
        headers,
        cache: "no-store",
      }),
    ]);

    if (!summaryRes.ok) {
      return NextResponse.json(
        { ok: false, status: summaryRes.status, error: "not_found" },
        { status: summaryRes.ok ? 200 : summaryRes.status },
      );
    }
    const summary = (await summaryRes.json()) as ServerOrganismSummary;
    const fitness = fitnessRes.ok
      ? ((await fitnessRes.json()) as { data: Array<{ generation: number; fitness: number; recorded_at: string; components: Record<string, number> }> }).data
      : [];
    const lineage = lineageRes.ok
      ? ((await lineageRes.json()) as unknown)
      : null;
    return NextResponse.json({
      ok: true,
      summary,
      fitness,
      lineage,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: "network",
        message: err instanceof Error ? err.message : "Could not reach ANN service.",
      },
      { status: 502 },
    );
  }
}
