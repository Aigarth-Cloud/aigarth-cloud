"use client";

/**
 * /grow/settings — experience preferences.
 *
 *   Four sections:
 *     1. Experience mode (Grow / Build)
 *     2. Reduced-motion preference (the OS-level preference
 *        still applies, this is just an in-app override)
 *     3. Local data — what we store, how to wipe it
 *     4. Cloud data — pause every Aigarth organism, gated on auth
 *
 *   Nothing here touches the dashboard's user settings; this is
 *   strictly the GROW layer.
 */

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Sprout, Wrench, Trash2, Cloud, Loader2 } from "lucide-react";
import { Button } from "@aigarth/ui";
import { useExperience } from "@/lib/grow/use-experience";
import { logEvent } from "@/lib/grow/observability";
import {
  readEvents,
  timeToFirstResultMs,
  totalCompletedExperiments,
} from "@/lib/grow/observability";
import { listExperiments } from "@/lib/grow/storage";

export default function GrowSettingsPage() {
  const experience = useExperience();
  const [mounted, setMounted] = React.useState(false);
  const [stats, setStats] = React.useState({ events: 0, completed: 0, ttfMs: null as number | null, records: 0, persisted: 0 });
  const [pauseState, setPauseState] = React.useState<
    | { status: "idle" }
    | { status: "pausing" }
    | { status: "done"; paused: number; failed: number }
    | { status: "error"; message: string }
  >({ status: "idle" });

  React.useEffect(() => {
    setMounted(true);
    const records = listExperiments();
    setStats({
      events: readEvents().length,
      completed: totalCompletedExperiments(),
      ttfMs: timeToFirstResultMs(),
      records: records.length,
      persisted: records.filter((r) => r.organismSlug).length,
    });
  }, []);

  const onSwitch = (next: "grow" | "build") => {
    experience.setMode(next);
    logEvent("mode_switch", { from: experience.mode, to: next, source: "settings" });
  };

  const onClear = () => {
    if (!confirm("Wipe all local GROW experiments? This can't be undone.")) return;
    localStorage.removeItem("aigarth-grow-experiments-v1");
    localStorage.removeItem("aigarth-grow-events-v1");
    localStorage.removeItem("aigarth-grow-first-result-at");
    setStats({ events: 0, completed: 0, ttfMs: null, records: 0, persisted: 0 });
  };

  const onPauseCloud = async () => {
    if (!confirm("Pause every Aigarth organism in your local Garden? This affects the cloud records, not just this browser.")) return;
    const slugs = listExperiments()
      .map((r) => r.organismSlug)
      .filter((s): s is string => !!s);
    if (slugs.length === 0) {
      setPauseState({ status: "error", message: "Nothing in your Garden has been saved to Aigarth yet." });
      return;
    }
    setPauseState({ status: "pausing" });
    try {
      const res = await fetch("/api/grow/pause", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slugs }),
      });
      const body = (await res.json()) as {
        ok: boolean;
        paused?: number;
        failed?: number;
        error?: string;
      };
      if (!res.ok || !body.ok) {
        if (res.status === 401) {
          setPauseState({
            status: "error",
            message: "Sign in to manage cloud organisms.",
          });
          return;
        }
        setPauseState({ status: "error", message: body.error ?? `Request failed (${res.status})` });
        return;
      }
      setPauseState({
        status: "done",
        paused: body.paused ?? 0,
        failed: body.failed ?? 0,
      });
      logEvent("pause_all_cloud", {
        paused: body.paused,
        failed: body.failed,
      });
    } catch (e) {
      setPauseState({
        status: "error",
        message: e instanceof Error ? e.message : "Network error.",
      });
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <Link
        href="/grow"
        className="inline-flex items-center gap-1 text-xs text-grow-fg-soft hover:text-grow-fg"
      >
        <ArrowLeft className="h-3 w-3" /> Back to Grow home
      </Link>

      <header className="space-y-2">
        <h1 className="font-display text-3xl font-medium tracking-tight text-grow-fg">
          Grow settings
        </h1>
        <p className="text-sm text-grow-fg-soft">
          Preferences for the GROW experience. The dashboard&#39;s user settings
          live elsewhere.
        </p>
      </header>

      <Section title="Experience">
        <div className="grid gap-3 sm:grid-cols-2">
          <ChoiceCard
            active={experience.mode === "grow"}
            onClick={() => onSwitch("grow")}
            icon={Sprout}
            label="Grow"
            tagline="Create intelligences with natural language. For most people."
          />
          <ChoiceCard
            active={experience.mode === "build"}
            onClick={() => onSwitch("build")}
            icon={Wrench}
            label="Build"
            tagline="Full developer platform: APIs, schemas, runtime, ANNs, Qubic."
          />
        </div>
        <p className="text-[11px] text-grow-fg-dim">
          Your choice is stored in this browser only. Switching won&#39;t lose any data.
        </p>
      </Section>

      <Section title="Motion">
        <div className="rounded-lg border border-grow-border bg-grow-card p-4">
          <p className="text-sm text-grow-fg-soft">
            Animated evolution visualisations follow your operating system&#39;s
            reduced-motion setting. If you&#39;d like them turned off entirely, set
            <code className="mx-1 rounded bg-grow-substrate px-1.5 py-0.5 text-xs">
              prefers-reduced-motion
            </code>
            in your system preferences.
          </p>
        </div>
      </Section>

      <Section title="Local data">
        {mounted && (
          <div className="grid gap-2 sm:grid-cols-3">
            <Stat label="Experiments" value={String(stats.records)} />
            <Stat label="Completed" value={String(stats.completed)} />
            <Stat
              label="Time to first result"
              value={stats.ttfMs != null ? `${(stats.ttfMs / 1000).toFixed(1)}s` : "—"}
            />
          </div>
        )}
        <div className="mt-4 flex items-center justify-between rounded-lg border border-grow-mutation/40 bg-grow-mutation/10 p-4">
          <div className="text-sm text-grow-mutation">
            Wipe local GROW data. This deletes the experiments in your Garden
            and the events log.
          </div>
          <Button variant="outline" size="sm" onClick={onClear} className="gap-1.5 border-grow-mutation/60 text-grow-mutation">
            <Trash2 className="h-3.5 w-3.5" /> Wipe
          </Button>
        </div>
      </Section>

      <Section title="Cloud data">
        {mounted && (
          <div className="grid gap-2 sm:grid-cols-2">
            <Stat label="Saved to Aigarth" value={String(stats.persisted)} />
            <Stat label="Local-only" value={String(Math.max(0, stats.records - stats.persisted))} />
          </div>
        )}
        <div className="mt-4 rounded-lg border border-grow-luminous/30 bg-grow-luminous/5 p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="text-sm text-grow-fg-soft">
              <Cloud className="mr-1.5 inline-block h-4 w-4 text-grow-luminous" />
              Pause every Aigarth organism in your Garden. The ANN service
              exposes pause but not delete; pause is the documented reversible
              soft-stop. You can un-pause any organism from its detail page.
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={onPauseCloud}
              disabled={pauseState.status === "pausing"}
              className="gap-1.5 shrink-0 border-grow-luminous/40 text-grow-luminous"
            >
              {pauseState.status === "pausing" ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Pausing…
                </>
              ) : (
                <>
                  <Cloud className="h-3.5 w-3.5" /> Pause all
                </>
              )}
            </Button>
          </div>
          {pauseState.status === "done" && (
            <p className="mt-3 text-xs text-grow-luminous">
              Paused {pauseState.paused} organism{pauseState.paused === 1 ? "" : "s"}
              {pauseState.failed > 0 && ` · ${pauseState.failed} failed`}.
            </p>
          )}
          {pauseState.status === "error" && (
            <p className="mt-3 text-xs text-grow-mutation">{pauseState.message}</p>
          )}
        </div>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-[10px] font-medium uppercase tracking-wider text-grow-fg-dim">
        {title}
      </h2>
      {children}
    </section>
  );
}

function ChoiceCard({
  active,
  onClick,
  icon: Icon,
  label,
  tagline,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  tagline: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-grow-bio ${
        active ? "border-grow-bio bg-grow-bio/10" : "border-grow-border bg-grow-card hover:border-grow-bio/40"
      }`}
    >
      <span className="flex items-center gap-2 text-sm font-medium text-grow-fg">
        <Icon className="h-4 w-4 text-grow-bio" /> {label}
      </span>
      <span className="text-[11px] text-grow-fg-soft">{tagline}</span>
    </button>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-grow-border bg-grow-card p-4">
      <div className="text-[10px] font-medium uppercase tracking-wider text-grow-fg-dim">
        {label}
      </div>
      <div className="mt-1 font-display text-2xl font-medium text-grow-fg">{value}</div>
    </div>
  );
}
