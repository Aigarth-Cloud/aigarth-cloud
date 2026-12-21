import { Check, CircleDot, Lock } from "lucide-react";
import { TRACKS, type Rung, type Track } from "@/lib/bpp9000/campaign";

/**
 * The campaign board.
 *
 * A rung is only marked done when a public source says it happened,
 * so the board never overstates the state of the work. Active rungs
 * are the ones the network is working on right now.
 */

function RungRow({ rung, isLast }: { rung: Rung; isLast: boolean }) {
  const dot =
    rung.status === "done" ? (
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/15 text-primary">
        <Check className="h-3.5 w-3.5" />
      </span>
    ) : rung.status === "active" ? (
      <span className="relative flex h-6 w-6 items-center justify-center">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-500/40" />
        <span className="relative flex h-6 w-6 items-center justify-center rounded-full border border-cyan-500/50 bg-cyan-500/10 text-cyan-700 dark:text-[#6FE7F2]">
          <CircleDot className="h-3.5 w-3.5" />
        </span>
      </span>
    ) : (
      <span className="flex h-6 w-6 items-center justify-center rounded-full border border-dashed border-border text-muted-foreground/60">
        <Lock className="h-3 w-3" />
      </span>
    );

  return (
    <li className="relative flex gap-3 pb-5 last:pb-0">
      {!isLast && (
        <span
          aria-hidden
          className="absolute left-3 top-7 h-[calc(100%-1.25rem)] w-px bg-border"
        />
      )}
      {dot}
      <div className="-mt-0.5 min-w-0 pt-0.5">
        <div
          className={`text-sm font-medium tracking-tight ${
            rung.status === "open" ? "text-muted-foreground" : "text-foreground"
          }`}
        >
          {rung.label}
        </div>
        {rung.note && (
          <div className="mt-0.5 text-xs text-muted-foreground">{rung.note}</div>
        )}
      </div>
    </li>
  );
}

function TrackCard({ track }: { track: Track }) {
  const done = track.rungs.filter((r) => r.status === "done").length;
  const pct = Math.round((done / track.rungs.length) * 100);

  return (
    <div className="flex flex-col rounded-2xl border border-border bg-card p-6">
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-display text-xl font-medium tracking-tight text-foreground">
          {track.title}
        </h3>
        <span className="shrink-0 font-mono text-xs text-muted-foreground">
          {done}/{track.rungs.length}
        </span>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{track.blurb}</p>

      <div className="mt-4 h-1 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>

      <ul className="mt-6">
        {track.rungs.map((rung, i) => (
          <RungRow key={rung.label} rung={rung} isLast={i === track.rungs.length - 1} />
        ))}
      </ul>
    </div>
  );
}

export function TrackBoard() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {TRACKS.map((track) => (
        <TrackCard key={track.id} track={track} />
      ))}
    </div>
  );
}
