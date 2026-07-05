import { NextRequest, NextResponse } from "next/server";
import { getState, setState } from "@/lib/redis";

export const runtime = "nodejs";

// Join an existing room as player B. If B is taken, the request is rejected
// (this is a strictly 2-player game).
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const code = String(body.code || "").toUpperCase().trim();
  const name = String(body.name || "").slice(0, 20) || "Player 2";

  const state = await getState(code);
  if (!state) {
    return NextResponse.json({ error: "Room not found" }, { status: 404 });
  }
  if (state.players.B) {
    return NextResponse.json({ error: "Room is full" }, { status: 409 });
  }

  state.players.B = { slot: "B", name, connected: true };
  await setState(state);

  return NextResponse.json({ code, slot: "B", state });
}
