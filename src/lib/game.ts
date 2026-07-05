import type { GameState, PlayerSlot } from "./types";
import { getMode } from "./modes";

export const ITEM_COUNT = 16;

export function makeCode(): string {
  // Unambiguous characters only (no O/0, I/1).
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 4; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function range(n: number): number[] {
  return Array.from({ length: n }, (_, i) => i);
}

export function newGame(code: string): GameState {
  const now = Date.now();
  return {
    code,
    createdAt: now,
    updatedAt: now,
    phase: "lobby",
    modeId: "round",
    secondsPerItem: 5,
    players: { A: null, B: null },
    drawer: "A",
    round: 0,
    drawOrder: [],
    drawnCount: 0,
    shuffledTiles: [],
    challenges: [],
    currentChallenge: -1,
    scores: { A: 0, B: 0 },
  };
}

export function other(slot: PlayerSlot): PlayerSlot {
  return slot === "A" ? "B" : "A";
}

export function bothPresent(state: GameState): boolean {
  return !!state.players.A && !!state.players.B;
}

// Prepare a fresh drawing round for the current drawer.
export function beginDrawing(state: GameState): void {
  const mode = getMode(state.modeId);
  const count = mode ? Math.min(ITEM_COUNT, mode.items.length) : ITEM_COUNT;
  state.drawOrder = shuffle(range(count));
  state.drawnCount = 0;
  state.shuffledTiles = [];
  state.challenges = [];
  state.currentChallenge = -1;
  state.phase = "drawing";
}

// Called when the drawer has drawn all items: lock in the shuffled tile order.
export function beginGuessing(state: GameState): void {
  state.shuffledTiles = shuffle([...state.drawOrder]);
  state.challenges = [];
  state.currentChallenge = -1;
  state.phase = "guessing";
}

export function itemsPicked(state: GameState): Set<number> {
  return new Set(state.challenges.map((c) => c.itemIndex));
}

export function allChallengesDone(state: GameState): boolean {
  const total = state.drawOrder.length;
  const answered = state.challenges.filter((c) => c.answeredTile !== null)
    .length;
  return answered >= total;
}

// Advance to the next round or end the game.
export function advanceRound(state: GameState): void {
  if (state.round === 0) {
    state.round = 1;
    state.drawer = other(state.drawer);
    beginDrawing(state);
  } else {
    state.phase = "gameOver";
  }
}
