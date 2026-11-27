import { NextResponse } from "next/server";
import { insertMany, isCollection } from "@/lib/db";
import { validateRecord } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(req: Request, { params }: { params: { collection: string } }) {
  if (!isCollection(params.collection)) {
    return NextResponse.json({ error: "Unknown collection" }, { status: 404 });
  }
  try {
    const body = await req.json();
    const rawItems = Array.isArray(body) ? body : [body];
    if (rawItems.length === 0 || rawItems.length > 200) {
      return NextResponse.json({ error: "Batch size must be between 1 and 200" }, { status: 400 });
    }
    const items = rawItems.map((item) => validateRecord(params.collection as never, item));
    const ids = await insertMany(params.collection, items);
    return NextResponse.json({ ids }, { status: 201 });
  } catch (e) {
    const msg = (e as Error).message || "Invalid request";
    const status = msg.includes("required") || msg.includes("Invalid") || msg.includes("cannot") ? 400 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}
