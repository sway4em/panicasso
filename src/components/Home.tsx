"use client";

import { useState } from "react";
import { createRoom, joinRoom } from "@/lib/client";
import type { GameState, PlayerSlot } from "@/lib/types";

export default function Home({
  onJoined,
}: {
  onJoined: (code: string, slot: PlayerSlot, state: GameState) => void;
}) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleCreate() {
    setBusy(true);
    setError("");
    try {
      const r = await createRoom(name || "Player 1");
      onJoined(r.code, r.slot, r.state);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleJoin() {
    if (!name.trim()) {
      setError("Enter a username before joining");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const r = await joinRoom(code, name.trim());
      onJoined(r.code, r.slot, r.state);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center px-6 py-10 gap-8 bg-gradient-to-b from-indigo-50 to-white">
      <div className="text-center">
        <h1 className="text-5xl font-black tracking-tight text-indigo-900">
          Panicasso
        </h1>
        <p className="mt-2 text-gray-500 max-w-xs">
          Draw 16 lookalikes against the clock. Then prove you know which
          panicked scribble was which.
        </p>
      </div>

      <div className="w-full max-w-sm flex flex-col gap-4">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          maxLength={20}
          className="w-full rounded-xl border border-gray-300 px-4 py-3 text-lg text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
        />

        <button
          onClick={handleCreate}
          disabled={busy}
          className="w-full rounded-xl bg-indigo-600 text-white py-3 text-lg font-semibold active:scale-95 transition disabled:opacity-50"
        >
          Create a room
        </button>

        <div className="flex items-center gap-3 text-gray-400 text-sm">
          <div className="h-px flex-1 bg-gray-200" />
          or join
          <div className="h-px flex-1 bg-gray-200" />
        </div>

        <div className="flex gap-2">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="CODE"
            maxLength={4}
            className="flex-1 rounded-xl border border-gray-300 px-4 py-3 text-lg tracking-widest uppercase font-mono text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
          <button
            onClick={handleJoin}
            disabled={busy || code.length < 4 || !name.trim()}
            className="rounded-xl bg-gray-900 text-white px-5 py-3 font-semibold active:scale-95 transition disabled:opacity-50"
          >
            Join
          </button>
        </div>

        {error && (
          <p className="text-center text-red-600 text-sm">{error}</p>
        )}
      </div>
    </div>
  );
}
