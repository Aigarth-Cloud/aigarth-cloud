/**
 * GROW observability.
 *
 *   Lightweight event logger for the GROW experience. The metrics
 *   listed in the spec §26 are the events we care about:
 *
 *     - experiment_started
 *     - experiment_completed
 *     - first_living_result (a derived event, fired once per user)
 *     - mode_switch (grow -> build or build -> grow)
 *     - fork
 *     - share_link_copied
 *     - return_visit
 *
 *   Where the events go:
 *     - Local: a small ring buffer in localStorage so we can
 *       inspect them via DevTools. Also used by the dashboard
 *       "first living result" detection in lib/grow/storage.ts.
 *     - Network: a `navigator.sendBeacon` POST to
 *       `/v1/grow/events` if the path exists; otherwise we
 *       silently no-op (so the local-only dev experience still
 *       works without a backend).
 *
 *   The logger never throws and never blocks the UI. It is the
 *   last line of every event handler.
 */

import { isBrowser } from "./storage";

const SESSION_KEY = "aigarth-grow-session-v1";
const EVENTS_KEY = "aigarth-grow-events-v1";
const MAX_EVENTS = 200;

export type GrowEventName =
  | "experiment_started"
  | "experiment_completed"
  | "first_living_result"
  | "experiment_abandoned"
  | "mode_switch"
  | "fork"
  | "save_to_aigarth"
  | "pause_all_cloud"
  | "share_link_copied"
  | "return_visit";

export interface GrowEvent {
  name: GrowEventName;
  at: string;
  payload?: Record<string, unknown>;
  ms_since_session_start?: number;
}

/** Generate a stable session id for this browser tab. */
export function ensureSession(): string {
  if (!isBrowser()) return "server";
  const existing = sessionStorage.getItem(SESSION_KEY);
  if (existing) return existing;
  const id =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  sessionStorage.setItem(SESSION_KEY, id);
  return id;
}

/** Session start timestamp (ms since epoch). */
function sessionStart(): number {
  if (!isBrowser()) return Date.now();
  const raw = sessionStorage.getItem(`${SESSION_KEY}-start`);
  if (raw) return Number(raw);
  const now = Date.now();
  sessionStorage.setItem(`${SESSION_KEY}-start`, String(now));
  return now;
}

/** Log an event. */
export function logEvent(name: GrowEventName, payload?: Record<string, unknown>): void {
  if (!isBrowser()) return;
  const event: GrowEvent = {
    name,
    at: new Date().toISOString(),
    payload,
    ms_since_session_start: Date.now() - sessionStart(),
  };

  // Append to the local ring buffer.
  try {
    const raw = localStorage.getItem(EVENTS_KEY);
    const events = raw ? (JSON.parse(raw) as GrowEvent[]) : [];
    events.push(event);
    while (events.length > MAX_EVENTS) events.shift();
    localStorage.setItem(EVENTS_KEY, JSON.stringify(events));
  } catch {
    /* swallow */
  }

  // Best-effort network send. The route doesn't exist in v1, so
  // we tolerate the failure.
  if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
    try {
      const blob = new Blob([JSON.stringify(event)], { type: "application/json" });
      navigator.sendBeacon("/v1/grow/events", blob);
    } catch {
      /* swallow */
    }
  }
}

/** Read the event log (for the observability panel). */
export function readEvents(): GrowEvent[] {
  if (!isBrowser()) return [];
  try {
    const raw = localStorage.getItem(EVENTS_KEY);
    return raw ? (JSON.parse(raw) as GrowEvent[]) : [];
  } catch {
    return [];
  }
}

/** Convenience: "ms from session start to first completed experiment". */
export function timeToFirstResultMs(): number | null {
  if (!isBrowser()) return null;
  const events = readEvents();
  const completed = events.find((e) => e.name === "experiment_completed");
  if (!completed) return null;
  return completed.ms_since_session_start ?? null;
}

/** Convenience: total completed experiments in this browser. */
export function totalCompletedExperiments(): number {
  if (!isBrowser()) return 0;
  return readEvents().filter((e) => e.name === "experiment_completed").length;
}
