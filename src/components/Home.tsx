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
      const r = await createRoom(name.trim() || "Player 1");
      onJoined(r.code, r.slot, r.state);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleJoin() {
    if (!name.trim()) {
      setError("Add a name before you join");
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
    <div className="min-h-dvh flex flex-col items-center justify-center px-5 py-10 gap-7">
      {/* Hero: the loud poster wordmark, hand-placed on paper */}
      <div className="text-center pop-in">
        <div className="inline-block sticker tilt-l px-6 py-4 mb-4">
          <h1 className="font-display text-5xl sm:text-6xl leading-none text-vermilion">
            PANIC
            <span className="text-cobalt">ASSO</span>
          </h1>
        </div>
        <p className="font-body font-extrabold text-lg max-w-xs mx-auto text-ink">
          Draw 16 lookalikes against a merciless clock. Then prove you can tell
          your own panicked scribbles apart.
        </p>
      </div>

      <div className="w-full max-w-sm flex flex-col gap-4">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="What should we call you?"
          maxLength={20}
          className="field w-full px-4 py-3.5 text-lg"
        />

        <button
          onClick={handleCreate}
          disabled={busy}
          className="btn w-full bg-sunflower py-4 text-2xl"
        >
          Start a game
        </button>

        <div className="flex items-center gap-3 font-display text-ink/50 text-sm">
          <div className="h-1 flex-1 rounded-full bg-ink/15" />
          OR JUMP IN
          <div className="h-1 flex-1 rounded-full bg-ink/15" />
        </div>

        <div className="flex gap-2.5">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="CODE"
            maxLength={4}
            inputMode="text"
            autoCapitalize="characters"
            className="field flex-1 px-4 py-3.5 text-2xl tracking-[0.3em] uppercase font-mono text-center"
          />
          <button
            onClick={handleJoin}
            disabled={busy || code.length < 4}
            className="btn bg-mint px-6 text-xl"
          >
            Join
          </button>
        </div>

        {error && (
          <div className="sticker-flat bg-vermilion text-white font-extrabold text-center px-4 py-2.5">
            {error}
          </div>
        )}
      </div>

      <p className="font-body font-bold text-ink/45 text-sm text-center max-w-xs">
        Two players · two phones · one very short attention span
      </p>
    </div>
  );
}
