import { NextRequest, NextResponse } from "next/server";
import { getState, setState } from "@/lib/redis";
import { newGame, makeCode } from "@/lib/game";

export const runtime = "nodejs";

// Create a new room. The creator becomes player A (the host).
export async function POST(req: NextRequest) {
  const { name } = await req.json().catch(() => ({ name: "" }));

  // Find an unused code.
  let code = makeCode();
  for (let i = 0; i < 5; i++) {
    const existing = await getState(code);
    if (!existing) break;
    code = makeCode();
  }

  const state = newGame(code);
  state.players.A = {
    slot: "A",
    name: (name || "Player 1").slice(0, 20),
    connected: true,
  };
  await setState(state);

  return NextResponse.json({ code, slot: "A", state });
}
