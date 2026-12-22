import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ChartCandlestick,
  Check,
  Cpu,
  ExternalLink,
  Github,
  Lock,
  ShieldCheck,
  Terminal,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Badge, Button } from "@aigarth/ui";
import { QubicLogo } from "@/components/brand/qubic-logo";

export const metadata: Metadata = {
  title: "Qubic Compute Console",
  description:
    "Rent a GPU from the Clore.ai marketplace, run the official Jetski Qubic miner on it, and see what the machine cost against what the mining earned. Free and open source, runs on your own machine, your keys stay yours.",
  alternates: { canonical: "/qubic-console" },
  openGraph: {
    title: "Rent a GPU. Mine QUBIC. See whether it pays.",
    description:
      "An open source console that rents compute from Clore.ai, deploys the Jetski Qubic miner over SSH, and keeps the books. Bring your own keys. Runs on your own machine.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Rent a GPU. Mine QUBIC. See whether it pays.",
    description:
      "An open source Qubic mining console. Bring your own keys, run it on your own machine.",
  },
};

const REPO = "https://github.com/Aigarth-Cloud/qubic-compute-console";
const RELEASE = `${REPO}/releases/tag/v1.1.0`;
const HOSTED = "https://console.aigarth.cloud";

const STEPS = [
  {
    label: "Pick",
    title: "Choose a machine",
    body: "The marketplace is live, with the price the console will actually be charged. Filter by GPU, by maximum daily price, and by machines that are not rented right now.",
  },
  {
    label: "Approve",
    title: "Approve the rental",
    body: "The console generates its own SSH key pair, asks Clore to install the public key on the machine, and creates the order. If the price moved between viewing and approving, the order is refused and you confirm the new price.",
  },
  {
    label: "Deploy",
    title: "Put the miner on it",
    body: "The official Jetski client is uploaded over SSH and started behind a watchdog, so it survives the tunnel dropping. The worker record is written before the upload, so closing the tab does not lose track of the miner.",
  },
  {
    label: "Track",
    title: "Watch cost against earnings",
    body: "Every cycle, the console reads the pool's live rate and your Clore spend, and works out profit per day and the rate you need to break even. Stop the miner and release the machine whenever you want.",
  },
];

const GUARANTEES = [
  "Nothing is rented without you approving that rental and the price shown.",
  "Automatic renewal is never enabled.",
  "Auto-deploy only starts a miner on a machine you already rented and paid for.",
  "Auto-terminate is off by default, and needs three bad checks in a row before it stops anything.",
  "A miner is shown as running only when the pool has seen it, not because a container is up.",
  "A changed SSH host key aborts the connection instead of trusting a new machine.",
  "Revenue is labelled as an estimate, never as a payout.",
  "Core Basic shows BPP9000 calls and accuracy. It holds no exchange key and cannot place an order.",
];

const FAQ = [
  {
    q: "Do I need my own GPU?",
    a: "No. That is the point. You rent a machine by the hour or the day from the Clore.ai marketplace and mine on it. When it stops paying for itself, you release it.",
  },
  {
    q: "Do I need a server?",
    a: "No. The console runs on a laptop. It talks to Clore and to the Qubic pool over the internet and drives the rented machine over SSH. The rented machine runs Docker; your machine does not need to.",
  },
  {
    q: "What does it cost?",
    a: "The console is free and open source. You pay Clore for the machine, at the rate Clore quotes. On the live listing that ranges from about $1 a day for a basic box to $100 a day for a multi-GPU rig.",
  },
  {
    q: "Can it lose money?",
    a: "Yes, and most rentals do at today's QUBIC price. That is why the console exists. It shows the break-even rate, meaning how many SOL a day the machine has to earn to cover its own cost, so you can see the gap before it becomes a bill.",
  },
  {
    q: "Where does my Clore token go?",
    a: "In the local app, it is encrypted in a file on your machine. In Core Basic Online, the optional view-only account panel encrypts it in this browser with your passphrase. Account reads go directly from your browser to Clore.",
  },
  {
    q: "Who runs this?",
    a: "You run the full console locally. Aigarth Cloud hosts a view-only Core Basic with the same dashboard UI. Our server reads public Jetski and Maria data without saving your wallet list or snapshots; optional Clore account reads go directly from your browser to Clore.",
  },
  {
    q: "Does it trade for me?",
    a: "No. Core Basic shows Maria's hourly BTC calls, scored accuracy, and the matching candle chart locally or online. The hosted view cannot place a real order.",
  },
  {
    q: "Can I track miners I set up elsewhere?",
    a: "Yes. In Core Basic Online, add the QUBIC payout wallet your miners use. The dashboard reads its public Jetski PPLNS and SOLO records without a Clore token. Wallets and recent snapshots stay in your browser. Other pool integrations will appear when they are verified.",
  },
];

export default function QubicConsolePage() {
  return (
    <>
      <Hero />
      <WhatItIs />
      <TheConsole />
      <Bpp9000 />
      <HowItWorks />
      <TheMoney />
      <YourKeys />
      <WhatItWillNotDo />
      <Install />
      <Faq />
      <FinalCta />
    </>
  );
}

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
              Open source
            </Badge>

            <h1 className="text-balance font-display text-5xl font-medium leading-[1.05] tracking-tight md:text-6xl">
              Rent a GPU. Mine QUBIC. See whether it pays.
            </h1>

            <p className="mt-6 max-w-xl text-pretty text-lg leading-relaxed text-muted-foreground">
              Qubic mining needs compute, and buying compute is expensive. The
              Aigarth Cloud Qubic Compute Console rents a machine from the
              Clore.ai marketplace, runs the official Jetski miner on it, and
              keeps the books so you can see what the machine cost against what
              the mining earned. Already mining elsewhere? Open Core Basic
              Online and add your Jetski payout wallet to see its public pool
              activity, with no Clore key or console setup.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a href={HOSTED}>
                <Button size="lg" className="gap-2 font-medium">
                  <ArrowRight className="h-4 w-4" />
                  Open Core Basic Online
                </Button>
              </a>
              <a href={REPO} target="_blank" rel="noreferrer">
                <Button size="lg" variant="outline" className="gap-1.5">
                  <Github className="h-4 w-4" />
                  Run locally
                </Button>
              </a>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-primary" />
                Your keys stay on your machine
              </div>
              <div className="hidden h-3 w-px bg-border sm:block" />
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-primary" />
                Runs on a laptop
              </div>
              <div className="hidden h-3 w-px bg-border sm:block" />
              <div className="flex items-center gap-2">
                <QubicLogo className="h-4 w-4" />
                Built on Qubic
              </div>
            </div>
          </div>

          <div className="relative">
            <div className="absolute inset-0 rounded-3xl bg-primary/10 blur-3xl dark:bg-primary/20" />
            <div className="relative overflow-hidden rounded-2xl border border-border bg-card/80 shadow-2xl backdrop-blur">
              <Image
                src="/console/core-basic-wallet.png"
                alt="The original Core Basic dashboard showing a public Jetski mining wallet, its epoch estimate, counted solutions, and miner activity."
                width={1920}
                height={1080}
                className="w-full"
                priority
              />
              <div className="border-t border-border px-5 py-4">
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Core Basic Online reads public pool activity for miners you
                  already run, using only their payout wallet.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function WhatItIs() {
  return (
    <section className="border-b border-border py-20 md:py-28">
      <div className="container-wide">
        <div className="mx-auto max-w-3xl">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-primary">
            What it is
          </div>
          <h2 className="mt-3 text-balance font-display text-4xl font-medium tracking-tight md:text-5xl">
            Three hard parts, in one console
          </h2>
          <p className="mt-5 text-pretty text-lg leading-relaxed text-muted-foreground">
            Mining on rented hardware is three separate problems. Most people
            stop at the first one.
          </p>
        </div>

        <div className="mt-14 grid gap-4 md:grid-cols-3">
          {[
            {
              icon: Cpu,
              label: "01",
              title: "Finding a machine",
              body: "The marketplace lists thousands of machines with hourly and daily rates, spot and on demand. Sorting out which one can actually run a Qubic miner is work in itself.",
            },
            {
              icon: Terminal,
              label: "02",
              title: "Getting a miner onto it",
              body: "A rented machine gives you an SSH tunnel and nothing else. Someone has to upload the client, write the configuration, start the process, and keep it alive when the tunnel drops.",
            },
            {
              icon: Wallet,
              label: "03",
              title: "Keeping the books",
              body: "A machine costing thirteen dollars a day has to earn more than thirteen dollars a day. The rate depends on the epoch, the share price and the QUBIC price, and the pool's share counter resets every week.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-border bg-card p-7"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                    {item.label}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-medium leading-snug tracking-tight text-foreground">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.body}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function TheConsole() {
  const shots = [
    {
      src: "/console/setup.png",
      alt: "The console's setup wizard, showing the five steps from Clore access to launch centre, and the three details it asks for.",
      title: "Two details and you are set",
      body: "A Clore API token, your public Qubic wallet address and how your workers start. The token is checked against Clore before it is saved, so a typo is reported straight away. No machine is rented and no money is spent while you are in the wizard.",
    },
    {
      src: "/console/workers.png",
      alt: "The console's Workers page, showing running miners, hash rate, active rentals, total profit and estimated daily earnings.",
      title: "The fleet on one screen",
      body: "Running miners, active hash rate, active rentals, total profit and the estimated daily earnings, with a control to stop or release each machine.",
    },
    {
      src: "/console/observatory.png",
      alt: "The Neural Observatory, showing the live Qubic epoch, network tick, ticks in the current epoch and a live view of the fleet's compute.",
      title: "The network, live",
      body: "The current epoch, the network tick and the ticks so far this epoch, read straight from the Qubic network. This is the view of the compute you are paying for.",
    },
  ];

  return (
    <section className="border-b border-border bg-secondary/30 py-20 md:py-28">
      <div className="container-wide">
        <div className="max-w-2xl">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-primary">
            The console
          </div>
          <h2 className="mt-3 text-balance font-display text-4xl font-medium tracking-tight md:text-5xl">
            Every number comes from a live service
          </h2>
          <p className="mt-5 text-pretty text-lg leading-relaxed text-muted-foreground">
            Prices, hash rates and SOL counts are read from Clore and from the
            Qubic pool at the moment you look. Nothing on these screens is a
            mock-up.
          </p>
        </div>

        <div className="mt-14 space-y-10">
          {shots.map((shot, i) => (
            <div
              key={shot.title}
              className={
                i % 2 === 0
                  ? "grid items-center gap-8 lg:grid-cols-[1.4fr_1fr]"
                  : "grid items-center gap-8 lg:grid-cols-[1fr_1.4fr]"
              }
            >
              <div
                className={
                  i % 2 === 0 ? "order-1" : "order-1 lg:order-2"
                }
              >
                <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xl">
                  <Image
                    src={shot.src}
                    alt={shot.alt}
                    width={1920}
                    height={1080}
                    className="w-full"
                  />
                </div>
              </div>
              <div className={i % 2 === 0 ? "order-2" : "order-2 lg:order-1"}>
                <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-primary">
                  {String(i + 1).padStart(2, "0")}
                </div>
                <h3 className="mt-3 text-2xl font-medium tracking-tight text-foreground">
                  {shot.title}
                </h3>
                <p className="mt-3 text-pretty leading-relaxed text-muted-foreground">
                  {shot.body}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Bpp9000() {
  const panels = [
    {
      icon: ChartCandlestick,
      title: "One sealed BTC call each hour",
      body: "See Maria's UP or DOWN call beside the live BTC candle. The current hour has a gold frame, and settled calls are marked as hits or misses on the chart.",
    },
    {
      icon: TrendingUp,
      title: "Accuracy you can inspect",
      body: "Follow the scored epoch hit rate and recent sealed calls. A separate Qubic Report call and an always-UP baseline add context without being counted as another Maria vote.",
    },
    {
      icon: TrendingUp,
      title: "QUBIC market depth",
      body: "Switch tabs to see live QUBIC order-book depth from MEXC, Gate, LBank and SafeTrade, with venue coverage and a target-price estimate.",
    },
  ];

  return (
    <section id="bpp9000" className="border-b border-border py-20 md:py-28">
      <div className="container-wide">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-primary">
              BPP9000 trading
            </div>
            <h2 className="mt-3 text-balance font-display text-4xl font-medium tracking-tight md:text-5xl">
              See the call on the candle
            </h2>
            <p className="mt-5 text-pretty text-lg leading-relaxed text-muted-foreground">
              Follow Maria&#39;s hourly BTC prediction, see what the price did,
              and check the scored record from your own console.
            </p>

            <div className="mt-8 space-y-4">
              {panels.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex gap-4 rounded-2xl border border-border bg-card p-6"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-medium tracking-tight text-foreground">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                        {item.body}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xl">
              <Image
                src="/console/bpp9000-maria.png"
                alt="The Core Basic BPP9000 page showing an example DOWN call, scored accuracy, and a BTC hourly candlestick chart with the active candle highlighted and past calls marked hit or miss."
                width={1920}
                height={1400}
                className="w-full"
              />
            </div>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              Maria&#39;s live call sits above the BTC hourly chart. The gold frame
              marks the active hour; colored labels show how earlier calls
              scored. Core Basic is read-only for real trades.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section id="how" className="border-b border-border py-20 md:py-28">
      <div className="container-wide">
        <div className="mx-auto max-w-3xl">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-primary">
            How it works
          </div>
          <h2 className="mt-3 text-balance font-display text-4xl font-medium tracking-tight md:text-5xl">
            Four steps, and you approve every one of them
          </h2>
        </div>

        <div className="mt-14 grid gap-4 md:grid-cols-4">
          {STEPS.map((step, i) => (
            <div
              key={step.title}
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

function TheMoney() {
  return (
    <section className="border-b border-border bg-secondary/30 py-20 md:py-28">
      <div className="container-wide">
        <div className="grid gap-12 lg:grid-cols-[1fr_1fr] lg:gap-16">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-primary">
              The money
            </div>
            <h2 className="mt-3 text-balance font-display text-4xl font-medium tracking-tight md:text-5xl">
              Most rentals do not pay for themselves
            </h2>
            <p className="mt-5 text-pretty text-lg leading-relaxed text-muted-foreground">
              Say that first, because it is the honest position. At today&#39;s QUBIC
              price, a thirteen dollar a day machine rarely earns thirteen
              dollars a day. The console is built around that fact rather than
              around the idea that mining is free money.
            </p>
            <p className="mt-4 text-pretty leading-relaxed text-muted-foreground">
              It shows you the break-even rate: how many SOL a day the machine
              has to earn to cover its own cost. If the gap is too wide, you
              release it before the bill grows.
            </p>
          </div>

          <div className="space-y-4">
            <div className="rounded-2xl border border-border bg-card p-6">
              <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-primary">
                What you pay
              </div>
              <div className="mt-3 text-2xl font-medium tracking-tight text-foreground">
                Clore&apos;s daily rate
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                The rate Clore quotes for the machine you picked, shown before
                you approve it. On the live listing that runs from about $1 a
                day for a basic box to $100 a day for a multi-GPU rig. You pay
                Clore directly.
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-card p-6">
              <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-primary">
                What you earn
              </div>
              <div className="mt-3 text-2xl font-medium tracking-tight text-foreground">
                QUBIC, at a rate that moves
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                One share is worth a different number of QUBIC in every epoch,
                and the QUBIC price moves every minute. The console reads the
                pool&apos;s live rate so its numbers match the pool&apos;s own
                dashboard. It is an estimate, and it says so.
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-card p-6">
              <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-primary">
                What the console charges
              </div>
              <div className="mt-3 text-2xl font-medium tracking-tight text-foreground">
                Nothing
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                The code is free and open source under the Qubic Anti-Military
                License. Core Basic Online is a free view-only preview; the full
                console runs on your machine.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function YourKeys() {
  return (
    <section className="border-b border-border py-20 md:py-28">
      <div className="container-wide">
        <div className="mx-auto max-w-3xl">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-primary">
            Your keys
          </div>
          <h2 className="mt-3 text-balance font-display text-4xl font-medium tracking-tight md:text-5xl">
            The console holds your money, so it stays on your machine
          </h2>
          <p className="mt-5 text-pretty text-lg leading-relaxed text-muted-foreground">
            A Clore token can spend real money, so treat where it lives as a
            real question rather than a marketing one.
          </p>
        </div>

        <div className="mt-14 grid gap-4 md:grid-cols-3">
          {[
            {
              icon: Lock,
              title: "Encrypted where it rests",
              body: "Your token is stored with AES-256-GCM. The key sits in a separate file next to it, in a directory Git ignores.",
            },
            {
              icon: ShieldCheck,
              title: "Never sent to the browser",
              body: "The setup and settings pages show the first and last four characters of your token and nothing else. It is decrypted in memory only for the call that needs it.",
            },
            {
              icon: Check,
              title: "No server in the middle",
              body: "The console talks to Clore and to the Qubic pool directly. Aigarth Cloud does not host it and does not see your token.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-border bg-card p-7"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 text-lg font-medium leading-snug tracking-tight text-foreground">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.body}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function WhatItWillNotDo() {
  return (
    <section className="border-b border-border bg-secondary/30 py-20 md:py-28">
      <div className="container-wide">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-primary">
              What it will not do
            </div>
            <h2 className="mt-3 text-balance font-display text-4xl font-medium tracking-tight md:text-5xl">
              The rules the console enforces
            </h2>
            <p className="mt-5 text-pretty text-lg leading-relaxed text-muted-foreground">
              These are not settings you can switch off. They are the rules the
              code applies to itself.
            </p>
          </div>

          <ul className="space-y-3">
            {GUARANTEES.map((item) => (
              <li
                key={item}
                className="flex items-start gap-3 rounded-xl border border-border bg-card p-4"
              >
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span className="text-sm leading-relaxed text-foreground">
                  {item}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Install() {
  return (
    <section className="border-b border-border py-20 md:py-28">
      <div className="container-wide">
        <div className="mx-auto max-w-3xl">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-primary">
            Install
          </div>
          <h2 className="mt-3 text-balance font-display text-4xl font-medium tracking-tight md:text-5xl">
            One command from a fresh clone
          </h2>
          <p className="mt-5 text-pretty text-lg leading-relaxed text-muted-foreground">
            The start script installs dependencies if they are missing, builds
            if there is no build, and serves the console on your machine.
          </p>
        </div>

        <div className="mx-auto mt-10 max-w-3xl">
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="flex items-center gap-2 border-b border-border bg-secondary/40 px-4 py-3">
              <Terminal className="h-4 w-4 text-muted-foreground" />
              <span className="font-mono text-xs text-muted-foreground">
                terminal
              </span>
            </div>
            <pre className="overflow-x-auto px-5 py-5 font-mono text-sm leading-relaxed text-foreground">
              <code>{`git clone ${REPO}.git
cd qubic-compute-console
npm start`}</code>
            </pre>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {[
              { label: "Node.js", value: "22.13 or newer" },
              { label: "Also needed", value: "npm and ssh-keygen" },
              { label: "Not needed", value: "a database or a server" },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-border bg-card p-5"
              >
                <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground">
                  {item.label}
                </div>
                <div className="mt-2 text-sm font-medium tracking-tight text-foreground">
                  {item.value}
                </div>
              </div>
            ))}
          </div>

          <p className="mt-6 text-sm leading-relaxed text-muted-foreground">
            Then open{" "}
            <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs text-foreground">
              http://127.0.0.1:3000
            </code>{" "}
            and the setup wizard asks for your Clore token and your Qubic
            wallet. Run{" "}
            <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs text-foreground">
              npm run doctor
            </code>{" "}
            first if you want to check the machine and both upstream services
            before anything else goes wrong.
          </p>
        </div>
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section className="border-b border-border py-20 md:py-28">
      <div className="container-wide">
        <div className="mx-auto max-w-3xl">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-primary">
            Questions
          </div>
          <h2 className="mt-3 text-balance font-display text-4xl font-medium tracking-tight md:text-5xl">
            The things people ask first
          </h2>
        </div>

        <div className="mx-auto mt-12 max-w-3xl space-y-3">
          {FAQ.map((item) => (
            <details
              key={item.q}
              className="group rounded-xl border border-border bg-card p-5"
            >
              <summary className="flex cursor-pointer items-center justify-between gap-4 text-sm font-medium tracking-tight text-foreground">
                {item.q}
                <span className="font-mono text-xs text-muted-foreground transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {item.a}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="relative overflow-hidden border-b border-border">
      <div className="absolute inset-0 bg-brand-mesh opacity-90" />
      <div className="absolute inset-0 opacity-[0.04] bg-dot-pattern" />

      <div className="container-wide relative py-20 md:py-28">
        <div className="mx-auto max-w-2xl text-center">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-primary">
            Get it
          </div>
          <h2 className="mt-3 text-balance font-display text-4xl font-medium tracking-tight md:text-5xl">
            Rent a machine and find out for yourself
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-pretty text-lg leading-relaxed text-muted-foreground">
            The whole console is on GitHub. Clone it, paste your token, and let
            it tell you whether a rented machine is worth your money.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <a href={REPO} target="_blank" rel="noreferrer">
              <Button size="lg" className="gap-2 font-medium">
                <Github className="h-4 w-4" />
                Get the console
              </Button>
            </a>
            <a href={RELEASE} target="_blank" rel="noreferrer">
              <Button size="lg" variant="outline" className="gap-1.5">
                v1.1.0 release
                <ExternalLink className="h-4 w-4" />
              </Button>
            </a>
          </div>
          <p className="mt-8 text-xs leading-relaxed text-muted-foreground">
            Licensed under the Qubic Anti-Military License. Commercial use and
            redistribution are permitted.
          </p>
        </div>
      </div>
    </section>
  );
}
