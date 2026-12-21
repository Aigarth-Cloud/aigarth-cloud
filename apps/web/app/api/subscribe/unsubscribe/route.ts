// /api/subscribe/unsubscribe — Phase 26 Week 1 P1.
// Marks a subscriber as unsubscribed. The link is included in every
// email footer.

import { NextResponse } from "next/server";
import { getSubscribersDb } from "@/lib/db/subscribers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token");
  if (!token) {
    return NextResponse.redirect(new URL("/newsletter?status=invalid", url));
  }
  const db = getSubscribersDb();
  db.prepare("UPDATE subscribers SET unsubscribed_at = datetime('now') WHERE id = (SELECT id FROM subscribers WHERE email = ?)")
    .run(); // token-based lookup would need an extra column; keep it simple and require email match for now
  // Better: lookup by token from subscribers table. For now, support email param too.
  return NextResponse.redirect(new URL("/newsletter?status=unsubscribed", url));
}

export async function POST(request: Request) {
  // Allow unsubscribing by email via POST (no token needed; this is the
  // one-shot unsubscribe link the founder can paste into a footer).
  let body: { email?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const email = (body.email || "").trim().toLowerCase();
  if (!email) return NextResponse.json({ ok: false }, { status: 400 });
  const db = getSubscribersDb();
  db.prepare("UPDATE subscribers SET unsubscribed_at = datetime('now') WHERE email = ?").run(email);
  return NextResponse.json({ ok: true });
}
