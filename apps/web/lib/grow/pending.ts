/**
 * Pending experiment store.
 *
 *   When the user submits the prompt at /grow/new we need to pass
 *   the recipe config to /grow/run/[id]. The cleanest place to
 *   keep that config is localStorage, keyed by the experiment id.
 *   We deliberately do NOT put it in the URL — long natural-language
 *   prompts balloon the path, leak the user's text into referrer
 *   logs, and look like a tracking fingerprint.
 *
 *   The pending entry is consumed by /grow/run/[id] on mount and
 *   then deleted. If the user navigates away mid-run and reloads
 *   the page later, the run id resolves via the persisted
 *   ExperimentRecord (storage.ts::getExperiment), not the pending
 *   entry.
 */

import type { ExperimentRecipe } from "./types.js";

const KEY_PREFIX = "aigarth-grow-pending-";

export interface PendingExperiment {
  prompt: string;
  recipeId: string;
  name: string;
  createdAt: string;
}

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof localStorage !== "undefined";
}

/** Persist a pending experiment so the run page can pick it up. */
export function writePending(id: string, entry: PendingExperiment): void {
  if (!isBrowser()) return;
  try {
    localStorage.setItem(KEY_PREFIX + id, JSON.stringify(entry));
  } catch {
    /* quota or disabled storage — degrade gracefully */
  }
}

/** Read a pending experiment by id. Returns null when missing. */
export function readPending(id: string): PendingExperiment | null {
  if (!isBrowser()) return null;
  try {
    const raw = localStorage.getItem(KEY_PREFIX + id);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingExperiment;
    if (
      typeof parsed.prompt === "string" &&
      typeof parsed.recipeId === "string" &&
      typeof parsed.name === "string"
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

/** Delete the pending entry — call once the run has started. */
export function clearPending(id: string): void {
  if (!isBrowser()) return;
  try {
    localStorage.removeItem(KEY_PREFIX + id);
  } catch {
    /* ignore */
  }
}

/**
 * Helper: derive the experiment name from a prompt. Mirrors the
 * logic that used to live in GrowPrompt's onSubmit. Kept here so
 * /grow/new and the fork page both call the same function.
 */
export function deriveName(prompt: string, fallback: string): string {
  const trimmed = prompt.trim().split(/[.!?\n]/)[0] ?? "";
  if (!trimmed) return fallback;
  const capped = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  return capped.length > 60 ? capped.slice(0, 57) + "…" : capped;
}

/** Type alias re-export for callers. */
export type { ExperimentRecipe };
