"use client";

import { useState } from "react";
import { createRoom, joinRoom } from "@/lib/client";
import type { GameState, PlayerSlot } from "@/lib/types";

type View = "menu" | "create" | "join";

export default function Home({
  onJoined,
}: {
  onJoined: (code: string, slot: PlayerSlot, state: GameState) => void;
}) {
  const [view, setView] = useState<View>("menu");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function goto(v: View) {
    setError("");
    setView(v);
  }

  async function handleCreate() {
    if (!name.trim()) {
      setError("Add a name first");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const r = await createRoom(name.trim());
      onJoined(r.code, r.slot, r.state);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleJoin() {
    if (code.length < 4) {
      setError("That code looks too short");
      return;
    }
    if (!name.trim()) {
      setError("Add a name so your rival knows who they're up against");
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
      {/* Hero wordmark stays on every step as an anchor */}
      <div className="text-center pop-in">
        <div className="inline-block sticker tilt-l px-6 py-4 mb-4">
          <h1 className="font-display text-5xl sm:text-6xl leading-none text-vermilion">
            PANIC<span className="text-cobalt">ASSO</span>
          </h1>
        </div>
        {view === "menu" && (
          <p className="font-body font-extrabold text-lg max-w-xs mx-auto text-ink">
            Draw 16 lookalikes against a merciless clock. Then prove you can
            tell your own panicked scribbles apart.
          </p>
        )}
      </div>

      <div className="w-full max-w-sm flex flex-col gap-4">
        {view === "menu" && (
          <>
            <button
              onClick={() => goto("create")}
              className="btn w-full bg-sunflower py-5 text-2xl"
            >
              Start a new game
            </button>
            <button
              onClick={() => goto("join")}
              className="btn w-full bg-mint py-5 text-2xl"
            >
              Join with a code
            </button>
            <p className="font-body font-bold text-ink/45 text-sm text-center mt-1">
              Two players · two phones · one very short attention span
            </p>
          </>
        )}

        {view === "create" && (
          <StepCard title="Name yourself" onBack={() => goto("menu")}>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleCreate()}
              placeholder="e.g. Pablo"
              maxLength={20}
              className="field w-full px-4 py-3.5 text-xl text-center"
            />
            <button
              onClick={handleCreate}
              disabled={busy || !name.trim()}
              className="btn w-full bg-cobalt text-white py-4 text-xl"
            >
              {busy ? "Setting up…" : "Create room"}
            </button>
          </StepCard>
        )}

        {view === "join" && (
          <StepCard title="Join a room" onBack={() => goto("menu")}>
            <div>
              <label className="font-display text-ink/45 text-xs uppercase tracking-[0.15em]">
                Room code
              </label>
              <input
                autoFocus
                value={code}
                onChange={(e) =>
                  setCode(
                    e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "")
                  )
                }
                placeholder="ABCD"
                maxLength={4}
                autoCapitalize="characters"
                className="field w-full mt-1 px-4 py-3.5 text-3xl tracking-[0.4em] uppercase font-mono text-center"
              />
            </div>
            <div>
              <label className="font-display text-ink/45 text-xs uppercase tracking-[0.15em]">
                Your name
              </label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleJoin()}
                placeholder="e.g. Frida"
                maxLength={20}
                className="field w-full mt-1 px-4 py-3.5 text-xl text-center"
              />
            </div>
            <button
              onClick={handleJoin}
              disabled={busy || code.length < 4 || !name.trim()}
              className="btn w-full bg-cobalt text-white py-4 text-xl"
            >
              {busy ? "Knocking…" : "Join game"}
            </button>
          </StepCard>
        )}

        {error && (
          <div className="sticker-flat bg-vermilion text-white font-extrabold text-center px-4 py-2.5 pop-in">
            {error}
          </div>
        )}
      </div>
    </div>
  );
}

function StepCard({
  title,
  onBack,
  children,
}: {
  title: string;
  onBack: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 pop-in">
      <div className="flex items-center gap-3">
        <button
          onClick={onBack}
          aria-label="Back"
          className="btn bg-white w-11 h-11 grid place-items-center text-xl shrink-0"
        >
          ←
        </button>
        <h2 className="font-display text-2xl text-ink">{title}</h2>
      </div>
      {children}
    </div>
  );
}
