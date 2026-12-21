/**
 * GROW experiment storage.
 *
 *   The user's experiments live in localStorage under the
 *   `aigarth-grow-experiments` key. The store is a small list of
 *   ExperimentRecord objects. The store is intentionally simple:
 *   no IndexedDB, no service worker, no sync. If the user clears
 *   their browser data the experiments are gone — that's a
 *   deliberate trade-off for v1.
 *
 *   The store is also where the "first experiment started at"
 *   timestamp lives, so observability can compute "time to first
 *   living result" without a separate backend call.
 *
 *   Public organisms (saved via /v1/organisms) are NOT stored
 *   here — they live on the ANN service. We only persist their
 *   slug so we can route the user back to them.
 *
 *   SSR safety:
 *     Every exported function bails on the server. The Grow UI
 *     is rendered client-side (it's heavily interactive), so
 *     the page components import these from "use client" files
 *     and the call sites are guarded.
 */

import type { ExperimentRecord, OrganismSummary } from "./types";

const STORE_KEY = "aigarth-grow-experiments-v1";
const FIRST_RESULT_KEY = "aigarth-grow-first-result-at";
const MODE_KEY = "aigarth-experience-mode";

export type ExperienceMode = "grow" | "build";

export function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof localStorage !== "undefined";
}

function readStore(): ExperimentRecord[] {
  if (!isBrowser()) return [];
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    // Drop malformed entries silently.
    return parsed.filter((r): r is ExperimentRecord => {
      return (
        !!r &&
        typeof (r as ExperimentRecord).id === "string" &&
        typeof (r as ExperimentRecord).recipeId === "string"
      );
    });
  } catch {
    return [];
  }
}

function writeStore(records: ExperimentRecord[]): void {
  if (!isBrowser()) return;
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(records));
  } catch {
    // Quota exceeded or disabled storage — degrade gracefully.
  }
}

/** List every stored experiment, newest first. */
export function listExperiments(): ExperimentRecord[] {
  return readStore().sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

/** Get one experiment by id. Returns null if not found. */
export function getExperiment(id: string): ExperimentRecord | null {
  return readStore().find((r) => r.id === id) ?? null;
}

/**
 * Persist an experiment. We update if the id exists, otherwise
 * append. The caller passes the *complete* record — storage
 * doesn't merge.
 */
export function saveExperiment(record: ExperimentRecord): void {
  const records = readStore();
  const idx = records.findIndex((r) => r.id === record.id);
  if (idx >= 0) {
    records[idx] = record;
  } else {
    records.push(record);
  }
  writeStore(records);

  // Record the first time the user completed *any* experiment,
  // so we can compute "time to first living result" later.
  if (record.status === "completed") {
    if (!isBrowser()) return;
    const existing = localStorage.getItem(FIRST_RESULT_KEY);
    if (!existing) {
      try {
        localStorage.setItem(
          FIRST_RESULT_KEY,
          JSON.stringify({ at: new Date().toISOString(), id: record.id }),
        );
      } catch {
        /* swallow */
      }
    }
  }
}

/** Mark an experiment as persisted to the Aigarth organism service. */
export function attachOrganismSlug(
  experimentId: string,
  organismSlug: string,
): void {
  const records = readStore();
  const idx = records.findIndex((r) => r.id === experimentId);
  if (idx < 0) return;
  records[idx] = { ...records[idx]!, organismSlug };
  writeStore(records);
}

/** Map a stored experiment to the Garden card summary. */
export function toGardenSummary(record: ExperimentRecord): OrganismSummary {
  return {
    id: record.id,
    slug: record.organismSlug ?? record.id,
    name: record.name,
    description: record.description,
    status: record.status === "completed" ? "active" : record.status,
    generation: record.generation,
    fitness: record.bestFitness,
    recipeId: record.recipeId,
    executionMode: record.executionMode,
    createdAt: record.createdAt,
    prompt: record.prompt,
  };
}

/**
 * Read the user's preferred experience mode. Returns null if no
 * preference is set. The "first time" path returns null; the
 * caller falls back to "grow" for new users and "build" for
 * users who have any session in the existing dashboard.
 */
export function readExperienceMode(): ExperienceMode | null {
  if (!isBrowser()) return null;
  const raw = localStorage.getItem(MODE_KEY);
  if (raw === "grow" || raw === "build") return raw;
  return null;
}

/** Persist the user's preferred experience mode. */
export function writeExperienceMode(mode: ExperienceMode): void {
  if (!isBrowser()) return;
  try {
    localStorage.setItem(MODE_KEY, mode);
  } catch {
    /* swallow */
  }
}
