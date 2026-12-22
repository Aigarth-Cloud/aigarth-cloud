/**
 * Phase 30 — x402 paid-request dispatcher.
 *
 * Standalone helper for SDK consumers and AI agents who want to pay-
 * per-call with QUBIC, USDC, or USDT (v1 ships QUBIC only).
 *
 *   import { payAndCall, QubicSigner } from "@aigarth/sdk/x402";
 *
 *   const signer = await QubicSigner.fromEnv("QUBIC_MNEMONIC");
 *   const { body, receipt } = await payAndCall({
 *     gatewayURL: "https://api.aigarth.cloud",
 *     method: "POST",
 *     resource: "/v1/chat/completions",
 *     body: { model: "aigarth-meridian-1", messages: [...] },
 *   }, signer);
 *
 * The dispatcher:
 *   1. Sends the initial request without any payment header.
 *   2. On HTTP 402, parses the challenge body + WWW-Authenticate header.
 *   3. Delegates to the scheme-aware signer to prepare an X-PAYMENT envelope.
 *   4. Retries the request with X-PAYMENT (base64 envelope).
 *   5. Returns the response body + the parsed X-PAYMENT-RESPONSE receipt.
 *
 * v1: only QUBIC ships. The interface (`X402PaymentSigner`) is scheme-
 * generic so future signers (USDC, USDT) plug in without breaking this
 * entry point. The actual on-chain tx broadcast for QUBIC lives in
 * `services/qubic`'s tx-monitor; Phase 31 will expose it via a
 * `QubicSigner` default helper.
 */

// ---------- Wire types (mirror services/gateway/src/lib/x402/types.ts) ----------

export type X402NetworkId = "qubic:1" | "qubic:2";
export type X402Asset = "QUBIC" | "USDC" | "USDT";
export type X402Scheme = "exact";

export interface X402SchemeRequirements {
  scheme: X402Scheme;
  network: X402NetworkId;
  asset: X402Asset;
  payTo: string;
  maxAmountRequired: string;
  minAmountRequired: string;
  assetScale: number;
  description: string;
  mimeType: string;
  required: boolean;
  nonce: string;
  validUntil: number;
  extra: Record<string, unknown>;
}

export interface X402Challenge {
  x402Version: number;
  resource: string;
  schemes: X402SchemeRequirements[];
  error?: string;
}

export interface X402PaymentEnvelope {
  x402Version: 1;
  scheme: X402Scheme;
  network: X402NetworkId;
  nonce: string;
  payload: Record<string, unknown>;
  signature: string;
}

export interface X402Receipt {
  ok: true;
  paymentId: string;
  txHash: string;
  network: X402NetworkId;
  scheme: X402Scheme;
  asset: X402Asset;
  amount: string;
  shadowUserId: string;
  settledAt: string;
  claimUrl: string;
}

// ---------- Signer contract ----------

/**
 * Per-scheme signer. The signer prepares the X-PAYMENT envelope for the
 * chosen challenge. Implementations drive the chain wallet themselves.
 *
 * v1 ships only QUBIC; the interface is shaped so future schemes slot
 * in unchanged.
 */
export interface X402PaymentSigner {
  /** The networks this signer can satisfy (e.g. `["qubic:1"]`). */
  readonly supportsNetworks: readonly X402NetworkId[];

  /**
   * Build the X-PAYMENT envelope for the chosen scheme requirement.
   * Implementations drive the chain wallet themselves.
   */
  signPayment(args: {
    resource: string;
    requirement: X402SchemeRequirements;
    nonce: string;
    payload: Record<string, unknown>;
  }): Promise<X402PaymentEnvelope>;
}

// ---------- Helpers ----------

function encodeHeader<T>(body: T): string {
  return Buffer.from(JSON.stringify(body), "utf8").toString("base64");
}

function decodeHeader<T>(header: string): T {
  return JSON.parse(Buffer.from(header, "base64").toString("utf8")) as T;
}

function pickScheme(
  challenge: X402Challenge,
  networks: readonly X402NetworkId[],
): X402SchemeRequirements {
  const wanted = challenge.schemes.find((s) => networks.includes(s.network));
  if (!wanted) {
    throw new Error(
      `x402: no compatible scheme. supported=${networks.join(",")} ` +
        `challenge=${challenge.schemes.map((s) => s.network).join(",")}`,
    );
  }
  if (Date.now() > wanted.validUntil) {
    throw new Error("x402: challenge expired — please retry");
  }
  return wanted;
}

// ---------- Public API ----------

export interface PayAndCallArgs {
  /** Full base URL of the Aigarth gateway — e.g. "https://api.aigarth.cloud". */
  gatewayURL: string;
  method: "GET" | "POST";
  /** Resource path on the gateway — e.g. "/v1/chat/completions". */
  resource: string;
  body?: unknown;
  /** Object hook for tests. Defaults to globalThis.fetch. */
  fetchFn?: typeof fetch;
  /** Optional AbortSignal. */
  signal?: AbortSignal;
  /** Optional timeout in milliseconds; ignored when `signal` is also set. */
  timeoutMs?: number;
}

export interface PayAndCallResult<T = unknown> {
  /** The response's body. JSON when the response is JSON, else the raw text. */
  body: T;
  /** Parsed X-PAYMENT-RESPONSE receipt, when the call was paid. */
  receipt: X402Receipt | null;
  /** HTTP status of the final response. */
  status: number;
}

/**
 * Drop-in paid-request helper. Sends the request; on 402, signs a
 * payment via `signer` and retries; returns the parsed body + receipt.
 */
export async function payAndCall<T = unknown>(
  args: PayAndCallArgs,
  signer: X402PaymentSigner,
): Promise<PayAndCallResult<T>> {
  const initial = await rawCall(args, undefined);
  if (initial.status !== 402) {
    return {
      body: (initial.json ?? initial.text) as T,
      receipt: null,
      status: initial.status,
    };
  }

  // 402 path — parse challenge, sign, retry.
  const challenge = initial.json as X402Challenge;
  const requirement = pickScheme(challenge, signer.supportsNetworks);

  const xPayment = await signer.signPayment({
    resource: args.resource,
    requirement,
    nonce: requirement.nonce,
    payload: { amount: requirement.maxAmountRequired, request: args.body },
  });

  const retried = await rawCall(args, encodeHeader(xPayment));
  let receipt: X402Receipt | null = null;
  const receiptHeader = retried.headers["x-payment-response"];
  if (typeof receiptHeader === "string" && receiptHeader.length > 0) {
    try {
      receipt = decodeHeader<X402Receipt>(receiptHeader);
    } catch {
      // ignore: receipt is advisory
    }
  }
  return {
    body: (retried.json ?? retried.text) as T,
    receipt,
    status: retried.status,
  };
}

// ---------- Internal: thin fetch wrapper ----------

async function rawCall(
  args: PayAndCallArgs,
  xPayment: string | undefined,
): Promise<{
  status: number;
  headers: Record<string, string | string[] | undefined>;
  json: unknown;
  text: string;
}> {
  const url = new URL(args.resource, args.gatewayURL).toString();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (xPayment) headers["X-PAYMENT"] = xPayment;
  // No Bearer — the protocol is the auth.

  const init: RequestInit = {
    method: args.method,
    headers,
    signal: args.signal,
  };
  if (args.body !== undefined) {
    init.body = typeof args.body === "string" ? args.body : JSON.stringify(args.body);
  }

  const f = args.fetchFn ?? globalThis.fetch;
  const res = await f(url, init);
  const text = await res.text();
  let json: unknown;
  try {
    json = text.length === 0 ? null : JSON.parse(text);
  } catch {
    json = null;
  }
  const hdrs: Record<string, string | string[] | undefined> = {};
  res.headers.forEach((v, k) => {
    hdrs[k.toLowerCase()] = v;
  });
  return { status: res.status, headers: hdrs, json, text };
}

// ---------- Exposed surface ----------

export { encodeHeader as encodeX402Header, decodeHeader as decodeX402Header };

/**
 * Preview-only probe against the gateway's /v1/x402/challenge endpoint.
 * Returns a JSON challenge body without persisting anything. Useful
 * when an agent wants to estimate costs before signing.
 */
export async function previewChallenge(
  gatewayURL: string,
  resource: "/v1/chat/completions" | "/v1/embeddings" | "/v1/images/generations",
  fetchFn: typeof fetch = globalThis.fetch,
): Promise<X402Challenge | null> {
  const url = new URL("/v1/x402/challenge", gatewayURL).toString();
  try {
    const res = await fetchFn(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resource }),
    });
    if (!res.ok) return null;
    return (await res.json()) as X402Challenge;
  } catch {
    return null;
  }
}
