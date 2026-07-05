import { NextRequest, NextResponse } from "next/server";
import { getState } from "@/lib/redis";

export const runtime = "nodejs";

// Lightweight poll endpoint. Returns just the game state (no drawing images).
export async function GET(req: NextRequest) {
  const code = (req.nextUrl.searchParams.get("code") || "")
    .toUpperCase()
    .trim();
  const state = await getState(code);
  if (!state) {
    return NextResponse.json({ error: "Room not found" }, { status: 404 });
  }
  return NextResponse.json(
    { state },
    { headers: { "Cache-Control": "no-store" } }
  );
}
