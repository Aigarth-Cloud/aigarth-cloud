/**
 * /use-cases/x402-payments — pay per call with QUBC, no API key needed.
 *
 * Page for AI agents (and the humans who write them) that want to call
 * the Aigarth gateway without an account, an API key, or a credit card.
 * The gateway supports the open x402 (HTTP 402) protocol: it returns
 * 402 Payment Required with the cost, the agent signs a Qubic tx, and
 * retries with the proof of payment.
 *
 * v1 ships QUBIC. USDT and USDC ship in a follow-up phase, behind the
 * same protocol envelope — see `docs/deliveries/phase-30-x402-qubic-delivery.md`.
 *
 * Brand voice:
 *   - Plain English, no abstract nouns ("Subscribe to intelligence" was
 *     flagged as cringe). Use cases live at /use-cases/...
 *   - Small uppercase labels under plain-English headlines.
 *   - Voice: plural first-person ("we"), not "I".
 *   - Em-dash policy: `: ` (colon), with manual review for the awkward cases.
 */

import {
  ArrowRight,
  ArrowUpRight,
  CircleCheck,
  Code2,
  Coins,
  Globe,
  KeyRound,
  Network,
  Wallet,
  Zap,
} from "lucide-react";
import { MarketingPageHero, Section, FeatureGrid } from "@/components/marketing/marketing-page";
import { Button, Badge } from "@aigarth/ui";
import Link from "next/link";

export const metadata = {
  title: "Pay per call with QUBIC: Aigarth x402 for AI agents",
  description:
    "Call the Aigarth gateway with x402. No API key, no signup. Sign a Qubic tx, send proof of payment, get the response. Built for autonomous AI agents.",
};

export default function X402UseCasePage() {
  return (
    <>
      <MarketingPageHero
        badge="x402 on Qubic mainnet"
        title="Pay per call. No API key."
        description="AI agents can call our OpenAI-compatible gateway with a signed Qubic tx instead of an API key. The gateway returns 402 Payment Required. The agent pays. The agent retries. The agent gets the response."
      />

      <Section
        title="HTTP 402, done right."
        description="x402 is an open protocol for machine-paid HTTP. Aigarth ships it on QUBIC today, with USDT and USDC in a follow-up phase."
      >
        <div className="grid gap-4 lg:grid-cols-3">
          <FlowCard
            step="01"
            title="Call the gateway"
            body="POST /v1/chat/completions with your model and messages. No Bearer header."
          />
          <FlowCard
            step="02"
            title="Read the 402"
            body="The gateway returns HTTP 402 with the cost, the pay-to address, and a single-use nonce."
          />
          <FlowCard
            step="03"
            title="Sign and retry"
            body="Sign a Qubic tx for the cost, add an X-PAYMENT header with proof of payment, retry."
          />
          <FlowCard
            step="04"
            title="Receive the receipt"
            body="The 200 OK comes back with an X-PAYMENT-RESPONSE header. The receipt is auditable on chain."
          />
        </div>
      </Section>

      <Section
        title="API keys are the wrong tool for agents."
        description="An API key is a shared secret the agent has to store, rotate, and pass across every call. x402 replaces it with a per-call signed payment. The wallet is the identity. The chain is the audit log."
      >
        <div className="grid gap-6 md:grid-cols-3">
          <ComparisonCard
            bad="Stored as a long-lived secret in agent config."
            good="No key. The wallet proves the caller each request."
            title="Identification"
          />
          <ComparisonCard
            bad="Fixed usage tiers, monthly subscriptions, surprise overages."
            good="Pay what you use, in QUBIC. No subscription. No minimums."
            title="Billing"
          />
          <ComparisonCard
            bad="Agent has to estimate and pre-buy credits. Refunds are friction."
            good="No pre-funding. The cost is in the 402. The agent can refuse expensive calls before paying."
            title="Forecasting"
          />
        </div>
      </Section>

      <Section
        title="Three lines of code."
        description="The SDK handles the 402 → sign → retry flow on the caller's behalf. One signer per process."
      >
        <div className="rounded-2xl border bg-card p-6 md:p-8">
          <pre className="overflow-x-auto text-sm leading-relaxed">
            <code>{`import { Aigarth } from "@aigarth/sdk";
import { payAndCall, QubicSigner } from "@aigarth/sdk/x402";

// One signer per process. The wallet is the identity.
const signer = await QubicSigner.fromEnv("QUBIC_MNEMONIC");

const { body, receipt } = await payAndCall(
  {
    gatewayURL: "https://api.aigarth.cloud",
    method: "POST",
    resource: "/v1/chat/completions",
    body: {
      model: "aigarth-meridian-1",
      messages: [{ role: "user", content: "Hello" }],
    },
  },
  signer,
);

console.log(receipt.txHash);
// optional: claim the receipts into a full account at
//   POST /v1/x402/claim?wallet=<your-address>`}</code>
          </pre>
        </div>
      </Section>

      <Section
        title="The currency of the network."
        description="QUBIC is what compute providers on Aigarth already earn. x402 closes the loop without an FX step."
      >
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border bg-card p-6">
            <h3 className="font-semibold tracking-tight">Native settlement</h3>
            <p className="mt-3 text-sm text-muted-foreground">
              QUBIC is what compute providers on Aigarth earn when they
              serve work. When an agent pays in QUBIC, the loop closes:
              the agent&rsquo;s payment goes to the same token that the
              GPU operator receives. No FX, no bridging, no oracle.
            </p>
          </div>
          <div className="rounded-2xl border bg-card p-6">
            <h3 className="font-semibold tracking-tight">Direct on-chain verification</h3>
            <p className="mt-3 text-sm text-muted-foreground">
              The gateway verifies payments against the chain itself
              through our own services/qubic. No external facilitator,
              no third-party dependency, no shared custody.
            </p>
          </div>
          <div className="rounded-2xl border bg-card p-6">
            <h3 className="font-semibold tracking-tight">USD on the way</h3>
            <p className="mt-3 text-sm text-muted-foreground">
              USDT and USDC slot into the same scheme dispatcher in the
              next phase. The protocol envelope is identical. Agents
              switch rails without code changes, only a different
              signer.
            </p>
          </div>
          <div className="rounded-2xl border bg-card p-6">
            <h3 className="font-semibold tracking-tight">Receipts you can claim</h3>
            <p className="mt-3 text-sm text-muted-foreground">
              Every x402 call gets an on-chain receipt. Sign up later,
              link the same wallet, and the receipts fold into your
              full account. No receipts lost.
            </p>
          </div>
        </div>
      </Section>

      <FeatureGrid
        features={[
          {
            icon: Wallet,
            title: "No API key required",
            body: "Wallet is the identity. The gateway never stores anything for the agent.",
          },
          {
            icon: Zap,
            title: "402 Payment Required, native",
            body: "x402 is the protocol. We don't shoehorn it onto Stripe.",
          },
          {
            icon: Coins,
            title: "QUBIC today",
            body: "Pays the same currency that the compute layer earns.",
          },
          {
            icon: Code2,
            title: "OpenAI-compatible",
            body: "Same /v1/chat/completions, /v1/embeddings, /v1/images/generations routes.",
          },
          {
            icon: Network,
            title: "On-chain audit",
            body: "Every receipt has a txHash. Settled in 20 ticks on Qubic mainnet.",
          },
          {
            icon: Globe,
            title: "Public and open",
            body: "The protocol spec lives in docs/x402.md. Anyone can implement a client.",
          },
        ]}
      />

      <section className="border-t py-20 md:py-28">
        <div className="container-narrow text-center">
          <h2 className="text-balance font-display text-4xl font-medium leading-[1.1] tracking-tight md:text-5xl">
            Try it with a Qubic wallet.
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-pretty text-lg text-muted-foreground">
            Fund a wallet on Qubic mainnet, point an AI agent at the
            gateway, and the rest happens automatically. No human in
            the loop.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/docs/x402">
              <Button size="lg" className="gap-1.5">
                Read the protocol spec
                <ArrowUpRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/developers">
              <Button size="lg" variant="outline">
                Get the SDK
              </Button>
            </Link>
          </div>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <CircleCheck className="h-4 w-4" /> No signup
            </span>
            <span className="inline-flex items-center gap-1">
              <CircleCheck className="h-4 w-4" /> No card on file
            </span>
            <span className="inline-flex items-center gap-1">
              <CircleCheck className="h-4 w-4" /> No key rotation
            </span>
            <span className="inline-flex items-center gap-1">
              <CircleCheck className="h-4 w-4" /> Per-call receipts
            </span>
          </div>
        </div>
      </section>
    </>
  );
}

// ---------- Cards ----------

function FlowCard({
  step,
  title,
  body,
}: {
  step: string;
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-2xl border bg-card p-6">
      <div className="flex items-center gap-3">
        <span className="font-mono text-xs uppercase tracking-wide text-muted-foreground">
          step {step}
        </span>
      </div>
      <h3 className="mt-3 font-semibold tracking-tight">{title}</h3>
      <p className="mt-2 text-sm text-muted-foreground">{body}</p>
    </div>
  );
}

function ComparisonCard({
  bad,
  good,
  title,
}: {
  bad: string;
  good: string;
  title: string;
}) {
  return (
    <div className="rounded-2xl border bg-card p-6">
      <h3 className="font-semibold tracking-tight">{title}</h3>
      <p className="mt-3 text-sm text-muted-foreground line-through decoration-dotted">
        {bad}
      </p>
      <p className="mt-2 text-sm font-medium">{good}</p>
    </div>
  );
}
