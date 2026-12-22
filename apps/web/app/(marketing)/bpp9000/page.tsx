import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Brain,
  Check,
  CircleAlert,
  Cpu,
  ExternalLink,
  LineChart,
  Lock,
  Network,
  Server,
  Target,
  Timer,
  Trophy,
  X,
} from "lucide-react";
import { Button, Badge } from "@aigarth/ui";
import { QubicLogo } from "@/components/brand/qubic-logo";
import {
  ALGORITHM,
  CHAIN_FACTS,
  CONTRIBUTE_ROUTES,
  FAQ,
  IS_NOT,
  JOIN_COMMAND,
  REWARD_STEPS,
  SOURCES,
  TASK,
} from "@/lib/bpp9000/campaign";
import { getBpp9000Live } from "@/lib/bpp9000/live";
import { LiveCampaignProvider } from "./_components/live-provider";
import { LiveCounters } from "./_components/live-counters";
import { LiveFeed } from "./_components/live-feed";
import { CopyCommand } from "./_components/copy-command";
import { TrackBoard } from "./_components/track-board";

/**
 * The counters are read from the ANN service at request time. Without
 * this the page would be prerendered once at build and the numbers
 * would freeze. Twenty seconds matches the client-side poll interval.
 */
export const revalidate = 20;

export const metadata: Metadata = {
  title: "BPP-9000 Campaign",
  description:
    "BPP-9000 is the mining algorithm Qubic runs today. Every CPU and GPU on the network trains a ternary network against a year of Bitcoin prices. Here is how it scores, and how to put your own compute on it.",
  alternates: { canonical: "/bpp9000" },
  openGraph: {
    title: "BPP-9000: help a network predict Bitcoin",
    description:
      "The Qubic mining algorithm, live since epoch 224. See how it scores, watch the board, and contribute your own compute.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "BPP-9000: help a network predict Bitcoin",
    description:
      "The Qubic mining algorithm, live since epoch 224. Contribute compute and improve the predictions.",
  },
};

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
};

export default async function Bpp9000CampaignPage() {
  const initial = await getBpp9000Live();

  return (
    <LiveCampaignProvider initial={initial}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <Hero />
      <LiveCounters />
      <TheTask />
      <TheBoard />
      <TheFeed />
      <ContributeBridge />
      <HowRewardsWork />
      <ProtocolFacts />
      <WhatItIs />
      <FAQSection />
      <FinalCTA />
    </LiveCampaignProvider>
  );
}

// ---------------------------------------------------------------------------
// Hero
// ---------------------------------------------------------------------------

function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-border">
      <div className="absolute inset-0 bg-brand-mesh opacity-90" />
      <div className="absolute inset-0 opacity-[0.04] bg-dot-pattern" />

      <div className="container-wide relative py-20 md:py-28">
        <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
          <div className="flex flex-col">
            <Badge variant="glow" className="mb-6 w-fit gap-1.5">
              <QubicLogo className="h-3 w-3" />
              {ALGORITHM.badge}
            </Badge>

            <h1 className="text-balance font-display text-5xl font-medium leading-[1.05] tracking-tight md:text-6xl">
              {ALGORITHM.headline}
            </h1>

            <p className="mt-6 max-w-xl text-pretty text-lg leading-relaxed text-muted-foreground">
              {ALGORITHM.subhead}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/bpp9000/contribute">
                <Button size="lg" className="gap-2 font-medium">
                  Contribute compute
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="#board">
                <Button size="lg" variant="outline" className="gap-1.5">
                  See the board
                </Button>
              </Link>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <QubicLogo className="h-4 w-4" />
                Built on Qubic
              </div>
              <div className="hidden h-3 w-px bg-border sm:block" />
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-primary" />
                CPU and GPU
              </div>
              <div className="hidden h-3 w-px bg-border sm:block" />
              <div className="flex items-center gap-2">
                <Timer className="h-4 w-4 text-primary" />
                One week per epoch
              </div>
            </div>
          </div>

          {/* Join block */}
          <div className="relative">
            <div className="absolute inset-0 rounded-3xl bg-primary/10 blur-3xl dark:bg-primary/20" />
            <div className="relative space-y-4">
              <div className="rounded-2xl border border-border bg-card/80 p-6 backdrop-blur">
                <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-primary">
                  Join the effort
                </div>
                <h2 className="mt-3 font-display text-2xl font-medium tracking-tight text-foreground">
                  Copy one line. Start mining.
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Get a Qubic address, download the official client, point it at a
                  pool. No ASIC, no special hardware, no registration beyond a
                  wallet.
                </p>
                <div className="mt-5">
                  <CopyCommand
                    command={JOIN_COMMAND.command}
                    label={JOIN_COMMAND.label}
                  />
                </div>
                <Link
                  href="/bpp9000/contribute"
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                >
                  Full setup guide
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="rounded-2xl border border-border bg-card/60 p-5">
                <div className="flex items-start gap-3">
                  <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-[#FFDEA1]" />
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    This is a training benchmark, not a trading product. Nobody is
                    selling you a Bitcoin forecast. Read what this is and is not
                    before you commit hardware.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// The task
// ---------------------------------------------------------------------------

function TheTask() {
  return (
    <section className="border-b border-border py-20 md:py-28">
      <div className="container-wide">
        <div className="mx-auto max-w-3xl">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-primary">
            The task
          </div>
          <h2 className="mt-3 text-balance font-display text-4xl font-medium tracking-tight md:text-5xl">
            {TASK.context}
          </h2>
          <p className="mt-5 text-pretty text-lg leading-relaxed text-muted-foreground">
            {TASK.scoring}
          </p>
        </div>

        <div className="mt-14 grid gap-4 md:grid-cols-3">
          {[
            { icon: Timer, label: "Input", value: TASK.input },
            { icon: Brain, label: "Model", value: TASK.model },
            { icon: Target, label: "Output", value: TASK.output },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="rounded-2xl border border-border bg-card p-7"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="mt-5 text-[10px] font-mono uppercase tracking-[0.2em] text-amber-700 dark:text-[#FFDEA1]/80">
                  {item.label}
                </div>
                <div className="mt-2 text-lg font-medium leading-snug tracking-tight text-foreground">
                  {item.value}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-4">
          {TASK.steps.map((step, i) => (
            <div
              key={step.label}
              className="relative rounded-2xl border border-border bg-card p-6"
            >
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground">
                  {step.label}
                </span>
              </div>
              <h3 className="mt-3 text-base font-semibold tracking-tight text-foreground">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {step.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// The board
// ---------------------------------------------------------------------------

function TheBoard() {
  return (
    <section id="board" className="border-b border-border bg-secondary/30 py-20 md:py-28">
      <div className="container-wide">
        <div className="max-w-2xl">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-primary">
            The board
          </div>
          <h2 className="mt-3 text-balance font-display text-4xl font-medium tracking-tight md:text-5xl">
            Four tracks. Every rung has a source.
          </h2>
          <p className="mt-5 text-pretty text-lg leading-relaxed text-muted-foreground">
            A rung lights up only when a public record says it happened. The lit
            rungs are done. The pulsing ones are the work happening now.
          </p>
        </div>

        <div className="mt-12">
          <TrackBoard />
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// The feed
// ---------------------------------------------------------------------------

function TheFeed() {
  return (
    <section className="border-b border-border py-20 md:py-28">
      <div className="container-wide">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-primary">
              Live
            </div>
            <h2 className="mt-3 text-balance font-display text-4xl font-medium tracking-tight md:text-5xl">
              Work landing in the registry.
            </h2>
            <p className="mt-5 text-pretty text-lg leading-relaxed text-muted-foreground">
              Every trained network that gets published shows up here, read live
              from the Aigarth registry. The ones marked as forecasters read a
              time series and predict, which is the family BPP-9000 improves.
            </p>
          </div>
          <Link
            href="/anns"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
          >
            Browse all networks
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-10">
          <LiveFeed />
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Contribute bridge
// ---------------------------------------------------------------------------

function ContributeBridge() {
  const icons = [Cpu, Cpu, Server];
  return (
    <section className="border-b border-border py-20 md:py-28">
      <div className="container-wide">
        <div className="max-w-2xl">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-primary">
            Contribute compute
          </div>
          <h2 className="mt-3 text-balance font-display text-4xl font-medium tracking-tight md:text-5xl">
            Where to put your compute.
          </h2>
          <p className="mt-5 text-pretty text-lg leading-relaxed text-muted-foreground">
            Three ways to join. All of them run the same BPP-9000 task on the same
            chain. Pick the one that matches the machine you have.
          </p>
        </div>

        <div className="mt-12 grid gap-4 lg:grid-cols-3">
          {CONTRIBUTE_ROUTES.map((route, i) => {
            const Icon = icons[i] ?? Cpu;
            return (
              <div
                key={route.id}
                className="flex flex-col rounded-2xl border border-border bg-card p-7 transition-colors hover:border-primary/40"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 text-xl font-semibold tracking-tight text-foreground">
                  {route.title}
                </h3>
                <div className="mt-2 text-xs font-mono uppercase tracking-wider text-muted-foreground">
                  {route.who} · {route.time}
                </div>
                <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                  {route.body}
                </p>
                <div className="mt-6">
                  <Link href="/bpp9000/contribute">
                    <Button size="sm" variant="outline" className="gap-1.5">
                      {route.hrefLabel}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-8 rounded-2xl border border-border bg-card p-6">
          <div className="flex items-start gap-3">
            <Network className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <div>
              <div className="text-sm font-medium text-foreground">
                What your compute actually does
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                Your machine trains a candidate network against the year of
                Bitcoin prices. The network keeps the best result per miner,
                scores it against every other miner, and ranks them at the close
                of the epoch.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Rewards
// ---------------------------------------------------------------------------

function HowRewardsWork() {
  return (
    <section className="border-b border-border bg-secondary/30 py-20 md:py-28">
      <div className="container-wide">
        <div className="max-w-2xl">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-primary">
            The deal
          </div>
          <h2 className="mt-3 text-balance font-display text-4xl font-medium tracking-tight md:text-5xl">
            How a miner gets paid.
          </h2>
          <p className="mt-5 text-pretty text-lg leading-relaxed text-muted-foreground">
            The reward follows the result, not the clock. Hours of average work
            do not beat one strong solution.
          </p>
        </div>

        <div className="relative mt-14">
          <div
            className="absolute left-0 right-0 top-[26px] hidden h-px md:block"
            style={{
              background:
                "linear-gradient(to right, transparent, rgba(37,202,217,0.4) 20%, rgba(255,222,161,0.4) 80%, transparent)",
            }}
          />
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-4">
            {REWARD_STEPS.map((step, i) => (
              <div key={step.label} className="relative">
                <div className="flex items-center gap-3">
                  <div className="relative flex h-[52px] w-[52px] items-center justify-center">
                    <div className="absolute inset-0 rounded-full bg-primary/20" />
                    <div className="relative flex h-[52px] w-[52px] items-center justify-center rounded-full border-2 border-primary/40 bg-card font-mono text-sm text-primary">
                      {String(i + 1).padStart(2, "0")}
                    </div>
                  </div>
                  <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-amber-700 dark:text-[#FFDEA1]/70">
                    {step.label}
                  </div>
                </div>
                <h3 className="mt-4 text-base font-semibold tracking-tight text-foreground">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {step.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Protocol facts
// ---------------------------------------------------------------------------

function ProtocolFacts() {
  return (
    <section className="border-b border-border py-20 md:py-28">
      <div className="container-wide">
        <div className="max-w-2xl">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-primary">
            Protocol
          </div>
          <h2 className="mt-3 text-balance font-display text-4xl font-medium tracking-tight md:text-5xl">
            The rules of the task.
          </h2>
          <p className="mt-5 text-pretty text-lg leading-relaxed text-muted-foreground">
            These are documented protocol facts. They do not change between page
            loads, and each one links to where it is written down.
          </p>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CHAIN_FACTS.map((fact) => (
            <div key={fact.label} className="rounded-2xl border border-border bg-card p-6">
              <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground">
                {fact.label}
              </div>
              <div className="mt-2 font-display text-2xl font-medium tracking-tight text-foreground">
                {fact.value}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {fact.detail}
              </p>
              {fact.source && (
                <a
                  href={fact.source}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
                >
                  Source
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3 text-sm">
          <a
            href={SOURCES.faq}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
          >
            Qubic FAQ
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <span className="text-muted-foreground/40">·</span>
          <a
            href={SOURCES.mining}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
          >
            Mining guide
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <span className="text-muted-foreground/40">·</span>
          <a
            href={SOURCES.explorer}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
          >
            Chain explorer
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// What this is
// ---------------------------------------------------------------------------

function WhatItIs() {
  const rows = [
    { ok: true, text: IS_NOT.is[0] },
    { ok: true, text: IS_NOT.is[1] },
    { ok: true, text: IS_NOT.is[2] },
    { ok: false, text: IS_NOT.isNot[0] },
    { ok: false, text: IS_NOT.isNot[1] },
    { ok: false, text: IS_NOT.isNot[2] },
  ];

  return (
    <section className="border-b border-border bg-secondary/30 py-20 md:py-28">
      <div className="container-wide">
        <div className="mx-auto max-w-2xl text-center">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-primary">
            Straight answers
          </div>
          <h2 className="mt-3 text-balance font-display text-4xl font-medium tracking-tight md:text-5xl">
            {IS_NOT.title}
          </h2>
        </div>

        <div className="mx-auto mt-12 max-w-3xl overflow-hidden rounded-2xl border border-border bg-card">
          {rows.map((row, i) => (
            <div
              key={row.text}
              className={`flex items-start gap-3 p-5 ${i > 0 ? "border-t border-border" : ""}`}
            >
              <span
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                  row.ok
                    ? "bg-mint-500/15 text-mint-600 dark:text-mint-400"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {row.ok ? (
                  <Check className="h-3 w-3" />
                ) : (
                  <X className="h-3 w-3" />
                )}
              </span>
              <span className="text-sm leading-relaxed text-foreground">{row.text}</span>
            </div>
          ))}
        </div>

        <div className="mx-auto mt-6 max-w-3xl rounded-2xl border border-border bg-card p-6">
          <div className="flex items-start gap-3">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
            <p className="text-sm leading-relaxed text-muted-foreground">
              Qubic is experimental technology. QUBIC is volatile. Mining income
              depends on your share of an epoch, on pool payout rules, and on the
              market. Nothing on this page is investment, legal or financial
              advice. Check your local rules before you start.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// FAQ
// ---------------------------------------------------------------------------

function FAQSection() {
  return (
    <section className="border-b border-border py-20 md:py-28">
      <div className="container-wide">
        <div className="mx-auto max-w-2xl">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-primary">
            Questions
          </div>
          <h2 className="mt-3 text-balance font-display text-4xl font-medium tracking-tight md:text-5xl">
            What people ask first.
          </h2>
        </div>

        <div className="mx-auto mt-12 grid max-w-5xl gap-4 md:grid-cols-2">
          {FAQ.map((item) => (
            <div key={item.q} className="rounded-2xl border border-border bg-card p-6">
              <h3 className="text-base font-semibold tracking-tight text-foreground">
                {item.q}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {item.a}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Final CTA
// ---------------------------------------------------------------------------

function FinalCTA() {
  return (
    <section className="relative overflow-hidden border-b border-border">
      <div className="absolute inset-0 bg-brand-mesh opacity-80" />
      <div className="container-wide relative py-20 md:py-28">
        <div className="mx-auto max-w-2xl text-center">
          <Trophy className="mx-auto h-8 w-8 text-primary" />
          <h2 className="mt-6 text-balance font-display text-4xl font-medium leading-[1.1] tracking-tight md:text-5xl">
            Start with the machine you already own.
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-pretty text-lg leading-relaxed text-muted-foreground">
            The setup takes about fifteen minutes, the hardware costs nothing
            extra, and every result is scored on the chain in the open.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/bpp9000/contribute">
              <Button size="lg" className="gap-2 font-medium">
                Start contributing
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/anns">
              <Button size="lg" variant="outline">
                See what gets built
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
