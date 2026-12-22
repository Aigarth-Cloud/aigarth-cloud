/**
 * GROW landing.
 *
 *   This is the first thing a new user sees. Two CTAs:
 *     - Start Growing (primary → /grow/new)
 *     - Explore the Garden (secondary → /grow/explore)
 *
 *   The page also shows the most recent experiments if the user
 *   has any, so the home view is alive even on the second visit.
 */

import Link from "next/link";
import { Sprout, Flower2, FlaskConical, Compass, ArrowRight } from "lucide-react";
import { Button } from "@aigarth/ui";
import { RecentExperiments } from "./_components/RecentExperiments";

export default function GrowHomePage() {
  return (
    <div className="space-y-12">
      <section className="space-y-5">
        <span className="inline-flex items-center gap-2 rounded-full border border-grow-border bg-grow-card px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-grow-fg-soft">
          <Sprout className="h-3 w-3 text-grow-bio" />
          Grow mode
        </span>
        <h1 className="font-display text-4xl font-medium leading-[1.05] tracking-tight text-grow-fg sm:text-5xl lg:text-6xl">
          Give AI somewhere to evolve.
        </h1>
        <p className="max-w-2xl text-lg text-grow-fg-soft sm:text-xl">
          Create an intelligence, give it a goal, and watch what happens.
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Button asChild size="lg" className="gap-2">
            <Link href="/grow/new">
              Start Growing
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="gap-2">
            <Link href="/grow/explore">
              <Compass className="h-4 w-4" />
              Explore the Garden
            </Link>
          </Button>
        </div>
      </section>

      <section className="grid gap-3 rounded-xl border border-grow-border bg-grow-card/50 p-6 sm:grid-cols-2 lg:grid-cols-4">
        <Promise icon={Sprout} label="Create in natural language" />
        <Promise icon={FlaskConical} label="Run a real evolutionary experiment" />
        <Promise icon={Flower2} label="Keep your intelligences in your Garden" />
        <Promise icon={Compass} label="Fork any intelligence you find" />
      </section>

      <RecentExperiments />
    </div>
  );
}

function Promise({
  icon: Icon,
  label,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-lg p-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-grow-bio/15 text-grow-bio">
        <Icon className="h-4 w-4" />
      </span>
      <span className="text-sm text-grow-fg">{label}</span>
    </div>
  );
}
