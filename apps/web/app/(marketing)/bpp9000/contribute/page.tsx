import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CircleAlert,
  Cpu,
  ExternalLink,
  HardDrive,
  MemoryStick,
  Monitor,
  Network,
  Server,
  Terminal,
  Zap,
} from "lucide-react";
import { Button, Badge, Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@aigarth/ui";
import { QubicLogo } from "@/components/brand/qubic-logo";
import {
  CLIENT_CONFIG,
  COMMANDS,
  CONTRIBUTE_ROUTES,
  HARDWARE,
  JOIN_COMMAND,
  POOLS,
  REWARD_STEPS,
  SOURCES,
  TROUBLESHOOTING,
} from "@/lib/bpp9000/campaign";
import { CopyCommand } from "../_components/copy-command";

export const metadata: Metadata = {
  title: "Contribute Compute",
  description:
    "Put your CPU or GPU on BPP-9000. Wallets, clients, pools, hardware, commands, and how to check your miner is actually working.",
  alternates: { canonical: "/bpp9000/contribute" },
  openGraph: {
    title: "Contribute compute to BPP-9000",
    description:
      "Wallets, clients, pools, hardware and commands for mining BPP-9000 on Qubic.",
    type: "website",
  },
};

export default function ContributeComputePage() {
  return (
    <>
      <Hero />
      <BeforeYouStart />
      <Routes />
      <HardwareSection />
      <CommandsSection />
      <PoolsSection />
      <VerifySection />
      <RewardsSection />
      <Troubleshooting />
      <HelpSection />
    </>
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
        <div className="mx-auto max-w-3xl">
          <Badge variant="glow" className="mb-6 w-fit gap-1.5">
            <QubicLogo className="h-3 w-3" />
            BPP-9000 · contribute compute
          </Badge>

          <h1 className="text-balance font-display text-5xl font-medium leading-[1.05] tracking-tight md:text-6xl">
            Put your machine on the board.
          </h1>

          <p className="mt-6 text-pretty text-lg leading-relaxed text-muted-foreground">
            BPP-9000 is the training task Qubic miners are running. It scores a
            recurrent ternary network on how many hours of a year of Bitcoin
            prices it gets wrong. Your machine trains a candidate network while
            it sits there, and the network keeps the best result.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="#routes">
              <Button size="lg" className="gap-2 font-medium">
                Pick your route
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/bpp9000">
              <Button size="lg" variant="outline">
                How the task works
              </Button>
            </Link>
          </div>
        </div>

        <div className="mx-auto mt-14 max-w-3xl">
          <CopyCommand command={JOIN_COMMAND.command} label={JOIN_COMMAND.label} />
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Before you start
// ---------------------------------------------------------------------------

function BeforeYouStart() {
  const items = [
    {
      icon: Network,
      title: "A Qubic wallet",
      body: "Create one at wallet.qubic.org. You get a 60-character public address. The seed stays offline. Your miner only ever needs the public address.",
    },
    {
      icon: Terminal,
      title: "A mining client",
      body: "The official QLI client is the easy path. Qiner is the open-source reference miner. Both run BPP-9000.",
    },
    {
      icon: Server,
      title: "A pool, or your own node",
      body: "A pool shares your work and pays you a regular slice. Solo mining submits straight to a node you run and keeps every solution you find.",
    },
  ];

  return (
    <section className="border-b border-border py-20 md:py-28">
      <div className="container-wide">
        <div className="mx-auto max-w-2xl">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-primary">
            Before you start
          </div>
          <h2 className="mt-3 text-balance font-display text-4xl font-medium tracking-tight md:text-5xl">
            Three things, then you are mining.
          </h2>
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="rounded-2xl border border-border bg-card p-7">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 text-xl font-semibold tracking-tight text-foreground">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {item.body}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-8 rounded-2xl border border-border bg-card p-6">
          <div className="flex items-start gap-3">
            <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-[#FFDEA1]" />
            <div>
              <div className="text-sm font-medium text-foreground">
                Keep the seed offline
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                The miner does not need your seed. Only your public address. If a
                page asks for a 55-character seed to start mining, close it.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

function Routes() {
  const icons = [Cpu, Zap, Server];
  return (
    <section id="routes" className="border-b border-border bg-secondary/30 py-20 md:py-28">
      <div className="container-wide">
        <div className="max-w-2xl">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-primary">
            Routes
          </div>
          <h2 className="mt-3 text-balance font-display text-4xl font-medium tracking-tight md:text-5xl">
            Three ways to contribute.
          </h2>
          <p className="mt-5 text-pretty text-lg leading-relaxed text-muted-foreground">
            If you are not sure, start with pool mining on your CPU. It is the
            lowest-effort route and it is the one most people should take.
          </p>
        </div>

        <div className="mt-12 space-y-4">
          {CONTRIBUTE_ROUTES.map((route, i) => {
            const Icon = icons[i] ?? Cpu;
            return (
              <div
                key={route.id}
                className="rounded-2xl border border-border bg-card p-7 md:p-9"
              >
                <div className="grid gap-8 md:grid-cols-[1.2fr_1fr]">
                  <div>
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground">
                          Route {String(i + 1).padStart(2, "0")}
                        </div>
                        <h3 className="text-xl font-semibold tracking-tight text-foreground">
                          {route.title}
                        </h3>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs font-mono uppercase tracking-wider text-muted-foreground">
                      <span>{route.who}</span>
                      <span>{route.time}</span>
                    </div>

                    <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                      {route.body}
                    </p>

                    <a
                      href={route.href}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                    >
                      {route.hrefLabel}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>

                  <div className="rounded-xl border border-border bg-muted/30 p-5">
                    <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground">
                      Steps
                    </div>
                    <ol className="mt-4 space-y-3">
                      {route.steps.map((step, si) => (
                        <li key={step} className="flex gap-3">
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-border font-mono text-[10px] text-muted-foreground">
                            {si + 1}
                          </span>
                          <span className="text-sm leading-relaxed text-muted-foreground">
                            {step}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Hardware
// ---------------------------------------------------------------------------

function HardwareSection() {
  const icons = [Cpu, Zap, MemoryStick, HardDrive, Monitor, Zap];
  return (
    <section className="border-b border-border py-20 md:py-28">
      <div className="container-wide">
        <div className="max-w-2xl">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-primary">
            Hardware
          </div>
          <h2 className="mt-3 text-balance font-display text-4xl font-medium tracking-tight md:text-5xl">
            What you actually need.
          </h2>
          <p className="mt-5 text-pretty text-lg leading-relaxed text-muted-foreground">
            There is no ASIC for this task. If your machine runs a spreadsheet
            quickly, it can mine.
          </p>
        </div>

        <div className="mt-12 overflow-x-auto rounded-2xl border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/40">
              <tr className="border-b">
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Component
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Minimum
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Comfortable
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Note
                </th>
              </tr>
            </thead>
            <tbody>
              {HARDWARE.map((row, i) => {
                const Icon = icons[i] ?? Cpu;
                return (
                  <tr key={row.spec} className="border-b last:border-0">
                    <td className="px-4 py-4">
                      <span className="flex items-center gap-2.5 font-medium text-foreground">
                        <Icon className="h-4 w-4 text-primary" />
                        {row.spec}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-muted-foreground">{row.minimum}</td>
                    <td className="px-4 py-4 text-muted-foreground">{row.comfortable}</td>
                    <td className="px-4 py-4 text-muted-foreground">{row.note}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Commands
// ---------------------------------------------------------------------------

function CommandsSection() {
  return (
    <section className="border-b border-border bg-secondary/30 py-20 md:py-28">
      <div className="container-wide">
        <div className="max-w-2xl">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-primary">
            Commands
          </div>
          <h2 className="mt-3 text-balance font-display text-4xl font-medium tracking-tight md:text-5xl">
            Start it.
          </h2>
          <p className="mt-5 text-pretty text-lg leading-relaxed text-muted-foreground">
            Replace your Qubic address and thread count. Everything else is ready
            to paste.
          </p>
        </div>

        <div className="mt-12 grid gap-4 lg:grid-cols-2">
          {COMMANDS.map((cmd) => (
            <CopyCommand
              key={cmd.id}
              command={cmd.command}
              label={cmd.label}
            />
          ))}
        </div>

        <div className="mt-4 max-w-2xl">
          <CopyCommand command={CLIENT_CONFIG.command} label={CLIENT_CONFIG.label} />
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-4 text-sm">
          <a
            href={SOURCES.qliClient}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
          >
            Client downloads and releases
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <a
            href={SOURCES.qiner}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
          >
            Qiner reference miner
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <a
            href={SOURCES.hiveOs}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
          >
            HiveOS flight sheet
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Pools
// ---------------------------------------------------------------------------

function PoolsSection() {
  return (
    <section className="border-b border-border py-20 md:py-28">
      <div className="container-wide">
        <div className="max-w-2xl">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-primary">
            Pools
          </div>
          <h2 className="mt-3 text-balance font-display text-4xl font-medium tracking-tight md:text-5xl">
            Where to point it.
          </h2>
          <p className="mt-5 text-pretty text-lg leading-relaxed text-muted-foreground">
            A pool combines your work with everyone else&#39;s and pays you a slice
            on a schedule. Payout rules, fees and platform support change, so
            check the pool&#39;s own dashboard and the Qubic Discord before you pick
            one.
          </p>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2">
          {POOLS.map((pool) => (
            <a
              key={pool.name}
              href={pool.href}
              target="_blank"
              rel="noreferrer noopener"
              className="group rounded-2xl border border-border bg-card p-6 transition-colors hover:border-primary/40"
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-lg font-semibold tracking-tight text-foreground">
                  {pool.name}
                </h3>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
              </div>
              <div className="mt-2 font-mono text-xs uppercase tracking-wider text-primary">
                {pool.mode}
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {pool.note}
              </p>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Verify
// ---------------------------------------------------------------------------

function VerifySection() {
  const checks = [
    {
      title: "Shares show as accepted",
      body: "Open the pool dashboard. Accepted shares climbing means your work is landing. Rejected shares mean a configuration problem, usually the thread count.",
    },
    {
      title: "Iterations per second moves",
      body: "Your dashboard shows iterations per second. That is your training throughput. A nonzero number on a healthy machine is the signal you want.",
    },
    {
      title: "Your worker appears by name",
      body: "Set an alias in the client config. A named worker in the pool list is the quickest way to confirm you are pointed at the right pool.",
    },
    {
      title: "It survives ten minutes",
      body: "Qubic's own hands-on test is to run for at least ten minutes and confirm shares keep being submitted. Short bursts prove the client works. Longer runs tell you how well it performs.",
    },
  ];

  return (
    <section className="border-b border-border bg-secondary/30 py-20 md:py-28">
      <div className="container-wide">
        <div className="max-w-2xl">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-primary">
            Check it worked
          </div>
          <h2 className="mt-3 text-balance font-display text-4xl font-medium tracking-tight md:text-5xl">
            Four things to look at.
          </h2>
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-2">
          {checks.map((check) => (
            <div key={check.title} className="rounded-2xl border border-border bg-card p-6">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-mint-500/15 text-mint-600 dark:text-mint-400">
                  <Check className="h-3 w-3" />
                </span>
                <div>
                  <h3 className="text-base font-semibold tracking-tight text-foreground">
                    {check.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {check.body}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Rewards recap
// ---------------------------------------------------------------------------

function RewardsSection() {
  return (
    <section className="border-b border-border py-20 md:py-28">
      <div className="container-wide">
        <div className="max-w-2xl">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-primary">
            What you get back
          </div>
          <h2 className="mt-3 text-balance font-display text-4xl font-medium tracking-tight md:text-5xl">
            What comes back to you.
          </h2>
          <p className="mt-5 text-pretty text-lg leading-relaxed text-muted-foreground">
            One strong solution counts for more than a week of average ones.
            Your payout depends on your share of the epoch and on the payout
            rules of the pool you picked.
          </p>
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-4">
          {REWARD_STEPS.map((step, i) => (
            <div key={step.label} className="rounded-2xl border border-border bg-card p-6">
              <div className="font-mono text-xs text-primary">
                {String(i + 1).padStart(2, "0")}
              </div>
              <div className="mt-2 text-[10px] font-mono uppercase tracking-[0.2em] text-amber-700 dark:text-[#FFDEA1]/80">
                {step.label}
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

        <div className="mt-8 rounded-2xl border border-border bg-card p-6">
          <p className="text-sm leading-relaxed text-muted-foreground">
            Miners are paid through pools and Computor arrangements. The protocol
            does not pay miners directly, and QUBIC emissions are volatile. Treat
            mining income as a variable, not a salary.
          </p>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Troubleshooting
// ---------------------------------------------------------------------------

function Troubleshooting() {
  return (
    <section className="border-b border-border bg-secondary/30 py-20 md:py-28">
      <div className="container-wide">
        <div className="mx-auto max-w-3xl">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-primary">
            Troubleshooting
          </div>
          <h2 className="mt-3 text-balance font-display text-4xl font-medium tracking-tight md:text-5xl">
            When it does not work.
          </h2>

          <div className="mt-10 overflow-hidden rounded-2xl border border-border bg-card px-6">
            <Accordion type="single" collapsible>
              {TROUBLESHOOTING.map((item) => (
                <AccordionItem key={item.q} value={item.q}>
                  <AccordionTrigger>{item.q}</AccordionTrigger>
                  <AccordionContent>{item.a}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Help
// ---------------------------------------------------------------------------

function HelpSection() {
  const links = [
    { label: "Qubic Academy, mining edition", href: SOURCES.academy },
    { label: "Qubic Discord, mining channels", href: SOURCES.discord },
    { label: "Qubic mining guide", href: SOURCES.mining },
    { label: "Pool setup configurator", href: SOURCES.qliSetup },
    { label: "Qubic wallet", href: SOURCES.wallet },
  ];

  return (
    <section className="border-b border-border py-20 md:py-28">
      <div className="container-wide">
        <div className="mx-auto max-w-3xl">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-primary">
            Where to get help
          </div>
          <h2 className="mt-3 text-balance font-display text-4xl font-medium tracking-tight md:text-5xl">
            The community runs this.
          </h2>
          <p className="mt-5 text-pretty text-lg leading-relaxed text-muted-foreground">
            Pool operators post the current client and setup help in the Qubic
            Discord. If a command here does not match what you see, that is
            where the up-to-date answer lives.
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                target="_blank"
                rel="noreferrer noopener"
                className="group flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3.5 transition-colors hover:border-primary/40"
              >
                <span className="text-sm font-medium text-foreground">{link.label}</span>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
              </a>
            ))}
          </div>

          <div className="mt-10 rounded-2xl border border-border bg-card p-6">
            <p className="text-sm leading-relaxed text-muted-foreground">
              Qubic is experimental technology and QUBIC is volatile. Nothing on
              this page is investment, legal or financial advice. Check that
              mining is legal where you live before you commit hardware.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/bpp9000">
              <Button variant="outline" className="gap-1.5">
                Back to the campaign
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
            <Link href="/anns">
              <Button variant="ghost">See the networks being built</Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
