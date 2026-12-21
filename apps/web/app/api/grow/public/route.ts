/**
 * GET /api/grow/public
 *
 *   Public listing that aggregates three sources from the Aigarth
 *   backend so the GROW Explore surface can show every kind of
 *   intelligence a user has created via the operator console
 *   (Create ANN / New tissue / Organism API) alongside the
 *   browser-side evolutions the GROW engine produces.
 *
 *   - /v1/organisms?visibility=public  → organisms created via the
 *     dashboard or by the GROW "Save to Aigarth" CTA
 *   - /v1/anns?visibility=public        → ANNs the user has published
 *   - /v1/tissues?visibility=public     → tissues (collections of
 *     ANNs) the user has created
 *
 *   All three endpoints are public (no auth). Each result is
 *   tagged with a `kind` discriminator so the client can render
 *   organisms, ANNs, and tissues with appropriate chrome.
 *
 *   Used by /grow/explore as the data source for "real public
 *   intelligences". Falls back gracefully when the ANN/Tissue
 *   services are down — the response always includes the
 *   organisms block, even if the other two are empty.
 */

import { NextResponse } from "next/server";
import type { ServerOrganismSummary } from "@/lib/grow/aigarth";

export type ExploreItemKind = "organism" | "ann" | "tissue";

export interface ExploreItem {
  kind: ExploreItemKind;
  /** Stable handle — used as the React key. */
  id: string;
  /** URL slug (organism: /grow/share/<slug>; ann: /dashboard/anns/<slug>; tissue: /dashboard/tissues/<slug>). */
  slug: string;
  name: string;
  description: string | null;
  /** Optional short tagline (ANNs + tissues carry one). */
  tagline: string | null;
  /** Created-at timestamp (ISO). */
  createdAt: string;
  /** Fitness 0..1 (organism). ANNs/tissues don't expose this; null. */
  fitness: number | null;
  /** ANN-specific fields. */
  annKind?: string;
  accuracy?: string | null;
  totalDecisions?: string | number | null;
  /** Tissue-specific fields. */
  policyKind?: string;
  memberCount?: number;
  /** AIGARTH source label for the badge. */
  source: "organism" | "ann" | "tissue";
}

interface ServerAnnSummary {
  id: string;
  slug: string;
  name: string;
  tagline?: string | null;
  description?: string | null;
  visibility: string;
  status: string;
  category?: string | { id: string; name: string };
  accuracy?: string | null;
  rating_average?: string | number | null;
  total_decisions?: string | number | null;
  revenue_30d_qubic?: string | null;
  created_at: string;
  updated_at: string;
}

interface ServerTissueSummary {
  id: string;
  slug: string;
  name: string;
  tagline?: string | null;
  description?: string | null;
  status: string;
  policy_kind?: string;
  members?: unknown[];
  total_decisions?: string | number;
  created_at: string;
  updated_at?: string;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const limit = url.searchParams.get("limit") ?? "12";
  const annBase = process.env.AIGARTH_ANN_URL ?? "http://localhost:7006";

  // Public filters — never include auth tokens on public endpoints.
  const headers: Record<string, string> = { accept: "application/json" };

  // Kick off all three in parallel. Each .catch yields an empty
  // array so the page is never blank if one service is down.
  const [organismsRes, annsRes, tissuesRes] = await Promise.all([
    fetch(`${annBase}/v1/organisms?visibility=public&limit=${encodeURIComponent(limit)}`, {
      headers,
      cache: "no-store",
    }).catch(() => null),
    fetch(`${annBase}/v1/anns?visibility=public&limit=${encodeURIComponent(limit)}`, {
      headers,
      cache: "no-store",
    }).catch(() => null),
    fetch(`${annBase}/v1/tissues?visibility=public&limit=${encodeURIComponent(limit)}`, {
      headers,
      cache: "no-store",
    }).catch(() => null),
  ]);

  const items: ExploreItem[] = [];

  // 1. Organisms (the GROW-native shape).
  if (organismsRes?.ok) {
    const body = (await organismsRes.json().catch(() => ({}))) as {
      data?: ServerOrganismSummary[];
    };
    for (const o of body.data ?? []) {
      items.push({
        kind: "organism",
        id: o.id,
        slug: o.slug,
        name: o.name,
        description: o.description ?? null,
        tagline: null,
        createdAt: o.created_at,
        fitness: o.fitness ?? null,
        source: "organism",
      });
    }
  }

  // 2. ANNs (the dashboard's Create ANN shape).
  if (annsRes?.ok) {
    const body = (await annsRes.json().catch(() => ({}))) as {
      data?: ServerAnnSummary[];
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
        tagline: a.tagline ?? null,
        createdAt: a.created_at,
        fitness: null,
        annKind: catName ?? undefined,
        accuracy: a.accuracy ?? null,
        totalDecisions: a.total_decisions ?? null,
        source: "ann",
      });
    }
  }

  // 3. Tissues.
  if (tissuesRes?.ok) {
    const body = (await tissuesRes.json().catch(() => ({}))) as {
      data?: ServerTissueSummary[];
    };
    for (const t of body.data ?? []) {
      items.push({
        kind: "tissue",
        id: t.id,
        slug: t.slug,
        name: t.name,
        description: t.description ?? t.tagline ?? null,
        tagline: t.tagline ?? null,
        createdAt: t.created_at,
        fitness: null,
        policyKind: t.policy_kind,
        memberCount: t.members?.length ?? 0,
        source: "tissue",
      });
    }
  }

  // Sort newest first. Different shapes but all carry createdAt.
  items.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  return NextResponse.json({
    ok: true,
    items,
    counts: {
      organisms: items.filter((i) => i.kind === "organism").length,
      anns: items.filter((i) => i.kind === "ann").length,
      tissues: items.filter((i) => i.kind === "tissue").length,
    },
  });
}
