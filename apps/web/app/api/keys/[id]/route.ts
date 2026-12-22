import { NextRequest, NextResponse } from "next/server";
import { getAigarth } from "@/lib/server/aigarth";
import { getSession } from "@/lib/server/session";

export async function DELETE(_req: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const a = await getAigarth();
  if (!a) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  try {
    await a.keys.revoke(params.id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
