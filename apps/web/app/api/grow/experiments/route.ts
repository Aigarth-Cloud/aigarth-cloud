/**
 * GET /api/grow/experiments
 *
 *   Authenticated aggregate listing. Pulls everything the user
 *   has built so the GROW Experiments tab can show one unified
 *   view across:
 *
 *     - /v1/training/jobs     → in-flight + completed training jobs
 *     - /v1/anns              → ANNs the user owns (any visibility)
 *     - /v1/tissues            → tissues the user owns
 *     - /v1/organisms          → organisms the user owns
 *
 *   The user-id filter on organisms + training-jobs is taken from
 *   the session JWT. If the session is missing, we 401 — the
 *   page never silently shows the wrong user's data.
 *
 *   The local browser-side evolutions (ExperimentRecord in
 *   localStorage) are NOT included here — the server can't read
 *   localStorage. The client merges its local list with this
 *   server response in the page.
 */

import { NextResponse } from "next/server";
import { getSession } from "@/lib/server/session";

export type ExperimentKind =
  | "training"
  | "ann"
  | "tissue"
  | "organism";

export interface ExperimentListItem {
  kind: ExperimentKind;
  id: string;
  slug: string;
  name: string;
  description: string | null;
  status: string;
  createdAt: string;
  /** Optional fields, kind-specific. */
  recipeSlug?: string;
  fitness?: number | null;
  generation?: number;
  annKind?: string;
  accuracy?: string | null;
  totalDecisions?: string | number | null;
  policyKind?: string;
  memberCount?: number;
}

interface TrainingJobSummary {
  id: string;
  recipe_slug: string;
  status: string;
  submitted_at: string;
  completed_at: string | null;
  metrics?: Record<string, number | string>;
}

interface AnnRow {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  tagline: string | null;
  status: string;
  category?: string | { id: string; name: string };
  accuracy?: string | null;
  total_decisions?: string | number | null;
  created_at: string;
}

interface TissueRow {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  tagline: string | null;
  status: string;
  policy_kind?: string;
  members?: unknown[];
  total_decisions?: string | number;
  created_at: string;
}

interface OrganismRow {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  status: string;
  fitness: number | null;
  generation: number;
  created_at: string;
}

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: "not_authenticated" },
      { status: 401 },
    );
  }

  const annBase = process.env.AIGARTH_ANN_URL ?? "http://localhost:7006";
  const trainingBase = process.env.AIGARTH_TRAINING_URL ?? "http://localhost:7011";

  const authHeaders: Record<string, string> = {
    accept: "application/json",
    authorization: `Bearer ${session.accessToken}`,
  };

  // Pull in parallel; each .catch returns an empty array so one
  // service outage doesn't blank the page.
  const [trainingRes, annsRes, tissuesRes, organismsRes] = await Promise.all([
    fetch(`${trainingBase}/v1/training/jobs?limit=24`, {
      headers: authHeaders,
      cache: "no-store",
    }).catch(() => null),
    fetch(`${annBase}/v1/anns?limit=24`, {
      headers: authHeaders,
      cache: "no-store",
    }).catch(() => null),
    fetch(`${annBase}/v1/tissues?limit=24`, {
      headers: authHeaders,
      cache: "no-store",
    }).catch(() => null),
    // The organism list defaults to the caller's own records
    // (the service filters by req.user.sub). No extra filter needed.
    fetch(`${annBase}/v1/organisms?limit=24`, {
      headers: authHeaders,
      cache: "no-store",
    }).catch(() => null),
  ]);

  const items: ExperimentListItem[] = [];

  if (trainingRes?.ok) {
    const body = (await trainingRes.json().catch(() => ({}))) as {
      data?: TrainingJobSummary[];
    };
    for (const j of body.data ?? []) {
      const metrics = j.metrics ?? {};
      const fitness =
        typeof metrics["fitness"] === "number"
          ? (metrics["fitness"] as number)
          : typeof metrics["accuracy"] === "number"
            ? (metrics["accuracy"] as number)
            : null;
      items.push({
        kind: "training",
        id: j.id,
        slug: j.id,
        name: `Training #${j.id.slice(0, 8)}`,
        description: `Recipe: ${j.recipe_slug}`,
        status: j.status,
        createdAt: j.submitted_at,
        recipeSlug: j.recipe_slug,
        fitness,
      });
    }
  }

  if (annsRes?.ok) {
    const body = (await annsRes.json().catch(() => ({}))) as {
      data?: AnnRow[];
    };
    for (const a of body.data ?? []) {
      const catName =
        typeof a.category === "string"
          ? a.category
          : a.category?.name ?? null;
      items.push({
        kind: "ann",
        id: a.id,
        slug: a.slug,
        name: a.name,
        description: a.description ?? a.tagline ?? null,
        status: a.status,
        createdAt: a.created_at,
        annKind: catName ?? undefined,
        accuracy: a.accuracy ?? null,
        totalDecisions: a.total_decisions ?? null,
      });
    }
  }

  if (tissuesRes?.ok) {
    const body = (await tissuesRes.json().catch(() => ({}))) as {
      data?: TissueRow[];
    };
    for (const t of body.data ?? []) {
      items.push({
        kind: "tissue",
        id: t.id,
        slug: t.slug,
        name: t.name,
        description: t.description ?? t.tagline ?? null,
        status: t.status,
        createdAt: t.created_at,
        policyKind: t.policy_kind,
        memberCount: t.members?.length ?? 0,
      });
    }
  }

  if (organismsRes?.ok) {
    const body = (await organismsRes.json().catch(() => ({}))) as {
      data?: OrganismRow[];
    };
    for (const o of body.data ?? []) {
      items.push({
        kind: "organism",
        id: o.id,
        slug: o.slug,
        name: o.name,
        description: o.description ?? null,
        status: o.status,
        createdAt: o.created_at,
        fitness: o.fitness ?? null,
        generation: o.generation,
      });
    }
  }

  // Sort newest first.
  items.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  return NextResponse.json({
    ok: true,
    items,
    counts: {
      training: items.filter((i) => i.kind === "training").length,
      anns: items.filter((i) => i.kind === "ann").length,
      tissues: items.filter((i) => i.kind === "tissue").length,
      organisms: items.filter((i) => i.kind === "organism").length,
    },
  });
}
