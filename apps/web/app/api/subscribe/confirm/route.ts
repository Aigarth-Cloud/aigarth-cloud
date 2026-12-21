// /api/subscribe/confirm — Phase 26 Week 1 P1.
// Marks a subscriber as confirmed when they click the link in the
// double opt-in email.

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
  const result = db
    .prepare("UPDATE subscribers SET confirmed_at = datetime('now'), confirm_token = NULL WHERE confirm_token = ?")
    .run(token);
  const status = result.changes > 0 ? "confirmed" : "invalid";
  return NextResponse.redirect(new URL(`/newsletter?status=${status}`, url));
}
