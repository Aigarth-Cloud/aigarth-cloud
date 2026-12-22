"use client";

import * as React from "react";
import type { LiveState } from "@/lib/bpp9000/live";

/**
 * Live reading provider for the BPP-9000 campaign page.
 *
 * The server component fetches the first reading so the page paints
 * with real numbers. This provider then polls the public endpoint
 * every 20 seconds so the counters stay current without a reload.
 *
 * One poller for the whole page: the counters and the feed both read
 * from this context.
 */

type LiveContextValue = {
  state: LiveState;
  /** True while a refresh is in flight. */
  refreshing: boolean;
  /** Epoch ms of the last successful poll, or null if none yet. */
  lastUpdated: number | null;
};

const LiveContext = React.createContext<LiveContextValue | null>(null);

const POLL_MS = 20_000;

export function LiveCampaignProvider({
  initial,
  children,
}: {
  initial: LiveState;
  children: React.ReactNode;
}) {
  const [state, setState] = React.useState<LiveState>(initial);
  const [refreshing, setRefreshing] = React.useState(false);
  const [lastUpdated, setLastUpdated] = React.useState<number | null>(null);

  React.useEffect(() => {
    let cancelled = false;

    async function poll() {
      setRefreshing(true);
      try {
        const res = await fetch("/api/public/bpp9000", { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const next = (await res.json()) as LiveState;
        if (cancelled) return;
        setState(next);
        setLastUpdated(Date.now());
      } catch {
        // Keep the last good reading on screen. The badge shows that
        // the number may be behind rather than pretending it is live.
      } finally {
        if (!cancelled) setRefreshing(false);
      }
    }

    const id = window.setInterval(poll, POLL_MS);

    // Do not burn the upstream service on a tab nobody is reading.
    const onVisibility = () => {
      if (document.visibilityState === "visible") void poll();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelled = true;
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const value = React.useMemo(
    () => ({ state, refreshing, lastUpdated }),
    [state, refreshing, lastUpdated],
  );

  return <LiveContext.Provider value={value}>{children}</LiveContext.Provider>;
}

export function useLiveCampaign(): LiveContextValue {
  const ctx = React.useContext(LiveContext);
  if (!ctx) {
    throw new Error("useLiveCampaign must be used inside LiveCampaignProvider");
  }
  return ctx;
}
