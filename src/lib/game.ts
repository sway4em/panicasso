import type { GameState, PlayerSlot } from "./types";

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
    secondsPerItem: 5,
    players: { A: null, B: null },
    drawer: "A",
    round: 0,
    items: [],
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

// Begin the compose phase: the non-drawer will build the drawer's 16 items.
export function beginCompose(state: GameState): void {
  state.items = [];
  state.drawOrder = [];
  state.drawnCount = 0;
  state.shuffledTiles = [];
  state.challenges = [];
  state.currentChallenge = -1;
  state.phase = "compose";
}

// Lock in the composed items and start the drawing phase for the drawer.
export function beginDrawing(state: GameState, items: string[]): void {
  state.items = items.slice(0, ITEM_COUNT);
  state.drawOrder = shuffle(range(state.items.length));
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
    beginCompose(state);
  } else {
    state.phase = "gameOver";
  }
}
