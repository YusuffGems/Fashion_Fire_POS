import { NextResponse } from "next/server";
import { deleteOne, isCollection, updateOne } from "@/lib/db";
import { validateRecord } from "@/lib/validation";

export const dynamic = "force-dynamic";

type Ctx = { params: { collection: string; id: string } };

export async function PUT(req: Request, { params }: Ctx) {
  if (!isCollection(params.collection)) {
    return NextResponse.json({ error: "Unknown collection" }, { status: 404 });
  }
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid record ID" }, { status: 400 });
  }
  try {
    const raw = await req.json();
    const data = validateRecord(params.collection as never, raw);
    await updateOne(params.collection, id, data);
    return NextResponse.json({ ok: true });
  } catch (e) {
    const msg = (e as Error).message || "Update failed";
    const status = msg.includes("required") || msg.includes("Invalid") ? 400 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  if (!isCollection(params.collection)) {
    return NextResponse.json({ error: "Unknown collection" }, { status: 404 });
  }
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid record ID" }, { status: 400 });
  }
  try {
    await deleteOne(params.collection, id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
