/**
 * POST /api/grow/save
 *
 *   Takes a finished ExperimentRecord from the client (stored in
 *   localStorage) and POSTs it to /v1/organisms on the ANN
 *   service via the SDK. On success, returns the server-assigned
 *   slug so the client can attach it to the local record.
 *
 *   Auth: requires a session (HttpOnly cookie). The cookie is
 *   read by `await getSession()` and forwarded as a Bearer token by
 *   `await getAigarth()`. The JWT never leaves the server.
 *
 *   Why a proxy and not a direct client call:
 *     - The session cookie is HttpOnly; the browser can't send
 *       it as a Bearer header from a client-side fetch.
 *     - The ANN service trusts requests from this app via the
 *       internal-token pattern (services/ann + middleware), but
 *       the SDK's API key path is the cleaner choice here.
 *     - Keeping the server-side proxy lets us add validation,
 *       rate limiting, and audit logging in one place.
 */

import { NextResponse } from "next/server";
import { getAigarth } from "@/lib/server/aigarth";
import { getSession } from "@/lib/server/session";
import {
  experimentToCreateBody,
  buildOrganismSlug,
  type ServerOrganismSummary,
} from "@/lib/grow/aigarth";

interface SaveRequestBody {
  /** The finished experiment record (sans organismSlug). */
  record: {
    id: string;
    prompt: string;
    recipeId: string;
    name: string;
    description?: string | null;
    bestGenomeHash: string;
    seed: number;
    generation: number;
    bestFitness: number;
    mutationsEvaluated: number;
    generations: Array<{
      generation: number;
      best_fitness: number;
      best_version?: number;
    }>;
    environment: string;
    visibility: "private" | "unlisted" | "public";
  };
}

function isValid(body: unknown): body is SaveRequestBody {
  if (!body || typeof body !== "object") return false;
  const r = (body as SaveRequestBody).record;
  return !!(
    r &&
    typeof r.id === "string" &&
    typeof r.prompt === "string" &&
    typeof r.recipeId === "string" &&
    typeof r.name === "string" &&
    typeof r.bestFitness === "number" &&
    Array.isArray(r.generations)
  );
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: "not_authenticated", message: "Sign in to save to Aigarth." },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "invalid_body", message: "Could not parse JSON body." },
      { status: 400 },
    );
  }

  if (!isValid(body)) {
    return NextResponse.json(
      { ok: false, error: "invalid_body", message: "Experiment record is malformed." },
      { status: 400 },
    );
  }

  const a = await getAigarth();
  if (!a) {
    return NextResponse.json(
      {
        ok: false,
        error: "client_unavailable",
        message: "Aigarth client is not configured for this request.",
      },
      { status: 503 },
    );
  }

  const create = experimentToCreateBody({
    id: body.record.id,
    prompt: body.record.prompt,
    recipeId: body.record.recipeId,
    name: body.record.name,
    description: body.record.description ?? null,
    createdAt: new Date().toISOString(),
    completedAt: new Date().toISOString(),
    status: "completed",
    generation: body.record.generation,
    bestFitness: body.record.bestFitness,
    meanFitness: 0,
    mutationsEvaluated: body.record.mutationsEvaluated,
    generations: body.record.generations.map((g) => ({
      generation: g.generation,
      best_fitness: g.best_fitness,
      mean_fitness: 0,
      best_genome_hash: "",
      best_version: g.best_version ?? 0,
      elapsed_ms: 0,
    })),
    activity: [],
    executionMode: "aigarth",
    organismSlug: null,
    visibility: body.record.visibility,
    environment: body.record.environment,
    seed: body.record.seed,
    bestGenomeHash: body.record.bestGenomeHash,
  });

  // Pre-flight: if the slug already exists (we tried this before),
  // pick a new one by suffixing the first 6 chars of the user id.
  let slug = create.slug;
  try {
    const existing = await a.organismDetail(slug);
    if (existing) {
      slug = `${slug}-${(session.userId ?? "anon").slice(0, 6).toLowerCase()}`;
    }
  } catch {
    /* 404 — slug is free */
  }

  try {
    const annBase = process.env.AIGARTH_ANN_URL ?? "http://localhost:7006";
    const res = await fetch(`${annBase}/v1/organisms`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${session.accessToken}`,
        accept: "application/json",
      },
      body: JSON.stringify({ ...create, slug }),
    });
    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as {
        error?: { message?: string };
      };
      return NextResponse.json(
        {
          ok: false,
          error: "create_failed",
          status: res.status,
          message: errBody.error?.message ?? `ANN service returned ${res.status}.`,
        },
        { status: res.status },
      );
    }
    const created = (await res.json()) as ServerOrganismSummary;
    return NextResponse.json({
      ok: true,
      organismSlug: created.slug,
      organismId: created.id,
      kind: created.kind,
      status: created.status,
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

/**
 * GET /api/grow/save
 *
 *   Returns the slug the server would assign for a given local
 *   experiment id. Used by the SaveToAigarth component to show
 *   "Will be saved as grow-abc12345" in the UI.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ ok: false, error: "missing_id" }, { status: 400 });
  }
  const slug = buildOrganismSlug(id);
  return NextResponse.json({ ok: true, slug });
}
