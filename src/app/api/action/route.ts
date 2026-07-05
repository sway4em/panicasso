import { NextRequest, NextResponse } from "next/server";
import { getState, setState, saveDrawing, clearDrawings } from "@/lib/redis";
import {
  beginCompose,
  beginDrawing,
  beginGuessing,
  advanceRound,
  allChallengesDone,
  ITEM_COUNT,
} from "@/lib/game";
import type { PlayerSlot } from "@/lib/types";

export const runtime = "nodejs";

type Body = {
  code?: string;
  slot?: PlayerSlot;
  action?: string;
  // action-specific payloads
  secondsPerItem?: number;
  items?: string[]; // the 16 items composed for the drawer
  itemIndex?: number;
  dataUrl?: string;
  tile?: number; // tile position tapped during guessing
};

// Clean up a submitted item list: trim, drop blanks, cap length, take 16.
function sanitizeItems(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((s) => String(s ?? "").trim().slice(0, 40))
    .filter((s) => s.length > 0)
    .slice(0, ITEM_COUNT);
}

function bad(msg: string, status = 400) {
  return NextResponse.json({ error: msg }, { status });
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as Body;
  const code = String(body.code || "").toUpperCase().trim();
  const slot = body.slot;
  const action = body.action;

  if (!code || (slot !== "A" && slot !== "B") || !action) {
    return bad("Missing code/slot/action");
  }

  const state = await getState(code);
  if (!state) return bad("Room not found", 404);

  switch (action) {
    case "config": {
      // Only the host (A) configures, only in lobby.
      if (slot !== "A" || state.phase !== "lobby") return bad("Not allowed");
      if (typeof body.secondsPerItem === "number") {
        state.secondsPerItem = Math.max(
          1,
          Math.min(60, Math.round(body.secondsPerItem))
        );
      }
      break;
    }

    case "start": {
      // Host starts the game from the lobby once both players are present.
      // Player A draws first, so player B composes A's list first.
      if (slot !== "A" || state.phase !== "lobby") return bad("Not allowed");
      if (!state.players.A || !state.players.B) return bad("Need 2 players");
      state.round = 0;
      state.drawer = "A";
      state.scores = { A: 0, B: 0 };
      await clearDrawings(code, "A");
      await clearDrawings(code, "B");
      beginCompose(state);
      break;
    }

    case "submitList": {
      // The NON-drawer submits the 16 items the drawer must draw.
      if (slot === state.drawer || state.phase !== "compose") {
        return bad("Not allowed");
      }
      const items = sanitizeItems(body.items);
      if (items.length < ITEM_COUNT) {
        return bad(`Need ${ITEM_COUNT} items`);
      }
      beginDrawing(state, items);
      break;
    }

    case "submitDrawing": {
      // The drawer submits one drawing. Stored in the separate drawings key.
      if (slot !== state.drawer || state.phase !== "drawing") {
        return bad("Not your turn to draw");
      }
      if (
        typeof body.itemIndex !== "number" ||
        typeof body.dataUrl !== "string"
      ) {
        return bad("Missing drawing");
      }
      await saveDrawing(code, state.drawer, body.itemIndex, body.dataUrl);
      state.drawnCount = Math.min(
        state.drawnCount + 1,
        state.drawOrder.length
      );
      if (state.drawnCount >= state.drawOrder.length) {
        beginGuessing(state);
      }
      break;
    }

    case "pick": {
      // The picker (non-drawer) chooses an item to challenge the drawer with.
      if (slot === state.drawer || state.phase !== "guessing") {
        return bad("Not allowed");
      }
      if (typeof body.itemIndex !== "number") return bad("Missing item");
      // Don't allow re-picking an already-challenged item.
      if (state.challenges.some((c) => c.itemIndex === body.itemIndex)) {
        return bad("Already used");
      }
      // Only one active (unanswered) challenge at a time.
      if (
        state.currentChallenge >= 0 &&
        state.challenges[state.currentChallenge] &&
        state.challenges[state.currentChallenge].answeredTile === null
      ) {
        return bad("Waiting for answer");
      }
      state.challenges.push({
        itemIndex: body.itemIndex,
        answeredTile: null,
        correct: null,
      });
      state.currentChallenge = state.challenges.length - 1;
      break;
    }

    case "answer": {
      // The drawer taps the tile they think matches the current challenge.
      if (slot !== state.drawer || state.phase !== "guessing") {
        return bad("Not allowed");
      }
      const ch = state.challenges[state.currentChallenge];
      if (!ch || ch.answeredTile !== null) return bad("No active challenge");
      if (typeof body.tile !== "number") return bad("Missing tile");

      ch.answeredTile = body.tile;
      // shuffledTiles[tilePosition] gives the original itemIndex of that tile.
      const guessedItem = state.shuffledTiles[body.tile];
      ch.correct = guessedItem === ch.itemIndex;
      if (ch.correct) state.scores[state.drawer] += 1;

      if (allChallengesDone(state)) {
        state.phase = "roundEnd";
      }
      break;
    }

    case "nextRound": {
      // Either player can advance from the round-end screen.
      if (state.phase !== "roundEnd") return bad("Not allowed");
      advanceRound(state);
      break;
    }

    case "rematch": {
      // From game over, host resets back to a fresh lobby (keeps players).
      if (slot !== "A" || state.phase !== "gameOver") return bad("Not allowed");
      state.phase = "lobby";
      state.round = 0;
      state.drawer = "A";
      state.scores = { A: 0, B: 0 };
      state.items = [];
      state.drawOrder = [];
      state.drawnCount = 0;
      state.shuffledTiles = [];
      state.challenges = [];
      state.currentChallenge = -1;
      await clearDrawings(code, "A");
      await clearDrawings(code, "B");
      break;
    }

    default:
      return bad("Unknown action");
  }

  await setState(state);
  return NextResponse.json({ state });
}
