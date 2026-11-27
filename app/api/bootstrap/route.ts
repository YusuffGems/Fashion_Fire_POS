// GET /api/bootstrap → every collection in one response (the app is small, so the
// browser keeps all data and calculates dashboards / reports itself).
import { NextResponse } from "next/server";
import { listAll, storageMode } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const all = await listAll();
    const body: Record<string, unknown> = { storage: storageMode() };
    for (const [k, rows] of Object.entries(all)) body[k] = rows.map((r) => ({ ...r.data, id: r.id }));
    return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
