// /api/subscribe — Phase 26 Week 1 P1. Newsletter capture form.
//
// Flow:
//   1. Validate the email. Reject obvious bots (no @, no dot, etc.).
//   2. Look up the subscriber. If new, insert with a confirm_token.
//   3. Send a confirmation email via Resend (if RESEND_API_KEY is set).
//      If Resend isn't configured, we still store the row — the founder
//      can re-broadcast later from the dashboard.
//   4. Always return the same shape so we don't leak whether the email
//      already exists (basic anti-enumeration).
//
// Env (optional, all have safe fallbacks):
//   RESEND_API_KEY          — if missing, emails don't send but the
//                             row is still stored.
//   RESEND_FROM             — defaults to "Aigarth Cloud <hello@aigarth.cloud>".
//   NEXT_PUBLIC_SITE_URL    — used for the confirm link. Defaults to
//                             https://aigarth.cloud.
//
// Confirm + unsubscribe endpoints live at:
//   /api/subscribe/confirm?token=...
//   /api/subscribe/unsubscribe?token=...

import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { Resend } from "resend";
import { getSubscribersDb } from "@/lib/db/subscribers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SOURCE_RE = /^[a-z0-9_\-\/\.]{1,64}$/i;

function makeToken(): string {
  return crypto.randomBytes(24).toString("base64url");
}

function isBot(honeypot: string | null): boolean {
  return typeof honeypot === "string" && honeypot.length > 0;
}

export async function POST(request: Request) {
  let body: { email?: string; source?: string; hp?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid json" }, { status: 400 });
  }

  const email = (body.email || "").trim().toLowerCase();
  const source = (body.source || "unknown").trim();
  const hp = (body.hp || "").trim();

  if (isBot(hp)) {
    // 200 to bots so they don't learn anything.
    return NextResponse.json({ ok: true });
  }
  if (!EMAIL_RE.test(email) || email.length > 254) {
    return NextResponse.json({ ok: false, error: "invalid email" }, { status: 400 });
  }
  if (!SOURCE_RE.test(source)) {
    return NextResponse.json({ ok: false, error: "invalid source" }, { status: 400 });
  }

  const db = getSubscribersDb();
  const existing = db.prepare("SELECT id, confirm_token, confirmed_at, unsubscribed_at FROM subscribers WHERE email = ?").get(email) as
    | { id: number; confirm_token: string | null; confirmed_at: string | null; unsubscribed_at: string | null }
    | undefined;

  let token: string;
  let referrer = request.headers.get("referer") || "";
  let userAgent = request.headers.get("user-agent") || "";

  if (existing) {
    // Already on the list. Re-confirm if they unsubscribed.
    if (existing.unsubscribed_at) {
      const newToken = makeToken();
      db.prepare(
        "UPDATE subscribers SET unsubscribed_at = NULL, confirm_token = ?, source = ?, referrer = ?, user_agent = ?, created_at = datetime('now') WHERE id = ?"
      ).run(newToken, source, referrer.slice(0, 512), userAgent.slice(0, 512), existing.id);
      token = newToken;
    } else {
      token = existing.confirm_token || makeToken();
      if (!existing.confirm_token) {
        db.prepare("UPDATE subscribers SET confirm_token = ? WHERE id = ?").run(token, existing.id);
      }
    }
  } else {
    token = makeToken();
    db.prepare(
      "INSERT INTO subscribers (email, source, confirm_token, referrer, user_agent) VALUES (?, ?, ?, ?, ?)"
    ).run(email, source, token, referrer.slice(0, 512), userAgent.slice(0, 512));
  }

  // Send confirmation email via Resend. Never fail the request on
  // email-send failure; the row is stored regardless so the founder
  // can re-send from the dashboard later.
  const apiKey = process.env.RESEND_API_KEY;
  if (apiKey) {
    try {
      const resend = new Resend(apiKey);
      const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://aigarth.cloud";
      const fromAddr = process.env.RESEND_FROM || "Aigarth Cloud <hello@aigarth.cloud>";
      const confirmUrl = `${siteUrl}/api/subscribe/confirm?token=${encodeURIComponent(token)}`;
      await resend.emails.send({
        from: fromAddr,
        to: email,
        subject: "Confirm your Aigarth Cloud subscription",
        html: `
          <div style="font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; max-width: 560px; margin: 0 auto; padding: 32px 24px; color: #0D121C;">
            <h1 style="font-size: 22px; margin: 0 0 12px;">One more step.</h1>
            <p style="margin: 0 0 24px; line-height: 1.55;">Confirm your subscription to get the weekly Aigarth Cloud note. We send product updates, new ANNs, and the build-in-public thread. No marketing fluff.</p>
            <p style="margin: 0 0 28px;">
              <a href="${confirmUrl}" style="display: inline-block; padding: 12px 22px; background: #0D121C; color: #FAFAF9; text-decoration: none; border-radius: 8px; font-weight: 500;">Confirm subscription</a>
            </p>
            <p style="font-size: 13px; color: #6B7280; margin: 24px 0 0; line-height: 1.5;">If you didn't request this, ignore the email. You won't be added.</p>
          </div>
        `,
        text: `Confirm your Aigarth Cloud subscription: ${confirmUrl}`,
      });
    } catch (err) {
      // Don't fail the API call. Log and move on.
      console.error("resend send failed:", (err as Error).message);
    }
  }

  return NextResponse.json({ ok: true });
}
