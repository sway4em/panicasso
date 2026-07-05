import { NextRequest, NextResponse } from "next/server";
import { getDrawings } from "@/lib/redis";

export const runtime = "nodejs";

// Fetch the drawing images for a room + drawer slot. Called by the picker
// once during the guessing phase (and by the drawer to review), not polled.
export async function GET(req: NextRequest) {
  const code = (req.nextUrl.searchParams.get("code") || "")
    .toUpperCase()
    .trim();
  const slot = req.nextUrl.searchParams.get("slot") || "";
  if (slot !== "A" && slot !== "B") {
    return NextResponse.json({ error: "Bad slot" }, { status: 400 });
  }
  const drawings = await getDrawings(code, slot);
  return NextResponse.json(
    { drawings },
    { headers: { "Cache-Control": "no-store" } }
  );
}
