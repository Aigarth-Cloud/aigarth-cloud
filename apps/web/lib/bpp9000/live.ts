/**
 * Live readings for the BPP-9000 campaign page.
 *
 * The campaign makes two kinds of claims and they have to stay
 * separate:
 *
 *   1. Protocol facts (epoch 224, 676 Computors, the 50/50 split).
 *      Those are documented and live in `campaign.ts`. They do not
 *      change between page loads.
 *
 *   2. Platform state (how many trained networks are registered, how
 *      many calls they have served). Those change constantly, so they
 *      are fetched here at request time from the ANN service's public
 *      list endpoint.
 *
 * This module never throws. If the ANN service is down the page shows
 * an honest empty state instead of a broken widget. The same pattern
 * is used by the marketing dataset catalog via `aigarth-public.ts`.
 */

import { getAigarthPublic } from "@/lib/server/aigarth-public";

/**
 * Narrow view of the ANN service's public list payload.
 * `services/ann/src/lib/serialize.ts` is the source of truth for
 * these field names.
 */
type AnnRow = {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  description: string | null;
  tags: string[] | null;
  accuracy: number | null;
  total_calls: string;
  monthly_calls: string;
  status: string;
  creator_name: string | null;
  published_at: string | null;
  updated_at: string;
  created_at: string;
};

type AnnListPayload = {
  data: AnnRow[];
  total: number;
  limit: number;
  offset: number;
};

/** One row of the campaign feed. */
export type FeedItem = {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  accuracy: number | null;
  totalCalls: number;
  tags: string[];
  creator: string;
  updatedAt: string;
  publishedAt: string | null;
  /** True when the model reads a time series and forecasts. */
  predictor: boolean;
};

export type LiveState = {
  /** "live" when the ANN service answered, "offline" when it did not. */
  status: "live" | "offline";
  /** ISO timestamp of the reading. */
  checkedAt: string;
  /** How long the upstream read took. */
  latencyMs: number;
  totals: {
    /** Trained networks published to the registry. */
    networks: number;
    /** Networks that forecast rather than describe. */
    predictors: number;
    /** Calls served across the registry. */
    calls: number;
    /** Calls served in the last month across the registry. */
    callsThisMonth: number;
    /** Mean accuracy across the networks that report one. */
    meanAccuracy: number | null;
  };
  /** Recent registry activity, newest first. */
  feed: FeedItem[];
  /** Short human-readable notes about what the numbers mean. */
  notes: string[];
};

/**
 * Words that mark a network as a forecaster rather than a
 * classifier. Used to count the prediction models the campaign
 * says it is improving.
 */
const PREDICTOR_WORDS = [
  "forecast",
  "predict",
  "price",
  "market",
  "finance",
  "financial",
  "yield",
  "estimate",
  "oracle",
  "anomaly",
  "signal",
  "trend",
  "time series",
];

function looksLikePredictor(row: AnnRow): boolean {
  const haystack = [
    row.name,
    row.tagline ?? "",
    row.description ?? "",
    ...(row.tags ?? []),
  ]
    .join(" ")
    .toLowerCase();
  return PREDICTOR_WORDS.some((w) => haystack.includes(w));
}

function toInt(value: string | null | undefined): number {
  if (!value) return 0;
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function emptyState(latencyMs: number): LiveState {
  return {
    status: "offline",
    checkedAt: new Date().toISOString(),
    latencyMs,
    totals: {
      networks: 0,
      predictors: 0,
      calls: 0,
      callsThisMonth: 0,
      meanAccuracy: null,
    },
    feed: [],
    notes: [
      "The registry did not answer, so these counters are empty rather than stale.",
      "Protocol facts on this page are documented and do not depend on the registry.",
    ],
  };
}

/**
 * Read the live registry state.
 *
 * Reads the public ANN list endpoint, which needs no token. The
 * public route already filters to published, public networks.
 *
 * `fresh: true` bypasses Next's fetch cache. The browser polls
 * `/api/public/bpp9000` every 20 seconds, so that route must see the
 * current registry rather than a cached copy. The page render leaves
 * caching on, because Next revalidates it on the same 20 second
 * window and the client takes over as soon as it hydrates.
 */
export async function getBpp9000Live(opts: { fresh?: boolean } = {}): Promise<LiveState> {
  const started = Date.now();
  try {
    const client = getAigarthPublic();
    const init: RequestInit = { method: "GET" };
    if (opts.fresh) init.cache = "no-store";
    const res = await client.request<AnnListPayload>(
      "/v1/anns?limit=100",
      init,
      client.services.ann,
    );
    const rows = Array.isArray(res?.data) ? res.data : [];

    const predictors = rows.filter(looksLikePredictor);
    const accuracies = rows
      .map((r) => r.accuracy)
      .filter((a): a is number => typeof a === "number" && Number.isFinite(a));

    const feed: FeedItem[] = rows
      .slice()
      .sort((a, b) => {
        const ta = Date.parse(a.updated_at ?? "") || 0;
        const tb = Date.parse(b.updated_at ?? "") || 0;
        return tb - ta;
      })
      .slice(0, 8)
      .map((r) => ({
        id: r.id,
        slug: r.slug,
        name: r.name,
        tagline: r.tagline ?? "",
        accuracy: typeof r.accuracy === "number" ? r.accuracy : null,
        totalCalls: toInt(r.total_calls),
        tags: Array.isArray(r.tags) ? r.tags : [],
        creator: r.creator_name ?? "",
        updatedAt: r.updated_at ?? r.created_at ?? "",
        publishedAt: r.published_at ?? null,
        predictor: looksLikePredictor(r),
      }));

    const notes = [
      "Counters come from the Aigarth registry, polled while this page loaded.",
      "Networks and calls are Aigarth platform totals, not Qubic chain totals.",
    ];
    if (feed.length === 0) {
      notes.push("No published networks are listed yet. The registry is running, the catalogue is empty.");
    }

    return {
      status: "live",
      checkedAt: new Date().toISOString(),
      latencyMs: Date.now() - started,
      totals: {
        networks: typeof res?.total === "number" ? res.total : rows.length,
        predictors: predictors.length,
        calls: rows.reduce((sum, r) => sum + toInt(r.total_calls), 0),
        callsThisMonth: rows.reduce((sum, r) => sum + toInt(r.monthly_calls), 0),
        meanAccuracy: accuracies.length
          ? accuracies.reduce((a, b) => a + b, 0) / accuracies.length
          : null,
      },
      feed,
      notes,
    };
  } catch {
    return emptyState(Date.now() - started);
  }
}
