import { Redis } from "@upstash/redis";
import type { GameState, DrawingSet } from "./types";

// Upstash Redis client. On Vercel these env vars are provided automatically
// when you add the Upstash integration from the Marketplace.
export const redis = Redis.fromEnv();

const TTL_SECONDS = 60 * 60 * 6; // games expire after 6 hours

const stateKey = (code: string) => `game:${code}:state`;
// Drawings for a given room + drawer slot, stored apart from the main state.
const drawingsKey = (code: string, slot: string) =>
  `game:${code}:drawings:${slot}`;

export async function getState(code: string): Promise<GameState | null> {
  const data = await redis.get<GameState>(stateKey(code));
  return data ?? null;
}

export async function setState(state: GameState): Promise<void> {
  state.updatedAt = Date.now();
  await redis.set(stateKey(state.code), state, { ex: TTL_SECONDS });
}

export async function getDrawings(
  code: string,
  slot: string
): Promise<DrawingSet> {
  const data = await redis.get<DrawingSet>(drawingsKey(code, slot));
  return data ?? {};
}

export async function saveDrawing(
  code: string,
  slot: string,
  itemIndex: number,
  dataUrl: string
): Promise<void> {
  const current = await getDrawings(code, slot);
  current[itemIndex] = dataUrl;
  await redis.set(drawingsKey(code, slot), current, { ex: TTL_SECONDS });
}

export async function clearDrawings(
  code: string,
  slot: string
): Promise<void> {
  await redis.del(drawingsKey(code, slot));
}
