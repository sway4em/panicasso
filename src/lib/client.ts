"use client";

import type { GameState, DrawingSet, PlayerSlot } from "./types";

async function post(path: string, body: unknown) {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

export async function createRoom(name: string) {
  return post("/api/create", { name }) as Promise<{
    code: string;
    slot: PlayerSlot;
    state: GameState;
  }>;
}

export async function joinRoom(code: string, name: string) {
  return post("/api/join", { code, name }) as Promise<{
    code: string;
    slot: PlayerSlot;
    state: GameState;
  }>;
}

export async function fetchState(code: string): Promise<GameState | null> {
  const res = await fetch(`/api/state?code=${encodeURIComponent(code)}`, {
    cache: "no-store",
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data.state as GameState;
}

export async function fetchDrawings(
  code: string,
  slot: PlayerSlot
): Promise<DrawingSet> {
  const res = await fetch(
    `/api/drawings?code=${encodeURIComponent(code)}&slot=${slot}`,
    { cache: "no-store" }
  );
  if (!res.ok) return {};
  const data = await res.json();
  return data.drawings as DrawingSet;
}

export async function action(
  code: string,
  slot: PlayerSlot,
  action: string,
  extra: Record<string, unknown> = {}
): Promise<GameState> {
  const data = await post("/api/action", { code, slot, action, ...extra });
  return data.state as GameState;
}
