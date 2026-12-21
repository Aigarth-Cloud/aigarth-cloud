/**
 * POST /api/grow/pause
 *
 *   Pauses every Aigarth organism in the local Garden. Used by
 *   the Settings page's "pause everything in the cloud" affordance.
 *   Pause (not delete) because the ANN service does not expose a
 *   DELETE endpoint today; pause is the documented reversible
 *   soft-stop. The user can un-pause each organism individually
 *   via the dashboard's Organism detail.
 *
 *   Auth: required.
 */

import { NextResponse } from "next/server";
import { getSession } from "@/lib/server/session";
import type { ServerOrganismSummary } from "@/lib/grow/aigarth";

interface PauseRequest {
  slugs: string[];
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: "not_authenticated" },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "invalid_body" },
      { status: 400 },
    );
  }

  const slugs = Array.isArray((body as PauseRequest)?.slugs)
    ? ((body as PauseRequest).slugs.filter((s) => typeof s === "string") as string[])
    : [];

  if (slugs.length === 0) {
    return NextResponse.json(
      { ok: false, error: "no_slugs" },
      { status: 400 },
    );
  }

  const annBase = process.env.AIGARTH_ANN_URL ?? "http://localhost:7006";
  const headers: Record<string, string> = {
    "content-type": "application/json",
    accept: "application/json",
    authorization: `Bearer ${session.accessToken}`,
  };

  const results: Array<{ slug: string; ok: boolean; status?: number; error?: string }> = [];
  for (const slug of slugs) {
    try {
      const res = await fetch(`${annBase}/v1/organisms/${encodeURIComponent(slug)}/pause`, {
        method: "POST",
        headers,
      });
      if (res.ok) {
        results.push({ slug, ok: true });
      } else {
        const body = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
        results.push({
          slug,
          ok: false,
          status: res.status,
          error: body.error?.message,
        });
      }
    } catch (err) {
      results.push({
        slug,
        ok: false,
        error: err instanceof Error ? err.message : "network",
      });
    }
  }

  return NextResponse.json({
    ok: true,
    paused: results.filter((r) => r.ok).length,
    failed: results.filter((r) => !r.ok).length,
    results,
  });
}
