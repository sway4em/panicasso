// Shared game types used by both the API routes and the client.

export type Phase =
  | "lobby" // waiting for second player + config
  | "compose" // the non-drawer builds the 16-item list for the drawer
  | "drawing" // current drawer is drawing all 16 items
  | "guessing" // picker asks, drawer identifies
  | "roundEnd" // show result of the round, ready for next
  | "gameOver"; // both players have drawn, show winner

export type PlayerSlot = "A" | "B";

export type Player = {
  slot: PlayerSlot;
  name: string;
  connected: boolean;
};

// One challenge posed during the guessing phase.
export type Challenge = {
  // index into the (original, unshuffled) items list
  itemIndex: number;
  // which shuffled tile the drawer tapped, or null if not answered yet
  answeredTile: number | null;
  correct: boolean | null;
};

export type GameState = {
  code: string;
  createdAt: number;
  updatedAt: number;
  phase: Phase;
  secondsPerItem: number;
  players: Record<PlayerSlot, Player | null>;

  // which player is drawing this round
  drawer: PlayerSlot;
  // how many rounds have been completed (each player draws once => 2 rounds)
  round: number; // 0-indexed, 0 or 1

  // The 16 items the current drawer must draw this round, composed by the
  // OTHER player during the compose phase (custom text or a template).
  items: string[];

  // Drawing progress for the current round.
  // The order the objects are shown to the drawer (indexes into items).
  drawOrder: number[];
  // How many drawings the current drawer has submitted so far.
  drawnCount: number;
  // The shuffled tile order: shuffledTiles[tilePosition] = original itemIndex.
  // Set once the drawer finishes drawing, used in the guessing phase.
  shuffledTiles: number[];

  // Guessing phase state.
  challenges: Challenge[];
  currentChallenge: number;

  // Scores keyed by the slot that was DRAWING when the point was earned.
  scores: Record<PlayerSlot, number>;
};

// Drawings are stored separately from the main state to keep the polled
// payload small. Keyed image data URLs, indexed by original item index.
export type DrawingSet = Record<number, string>;
