"use client";

import { useEffect, useState } from "react";
import Home from "@/components/Home";
import Game from "@/components/Game";
import { fetchState } from "@/lib/client";
import type { GameState, PlayerSlot } from "@/lib/types";

type Session = { code: string; slot: PlayerSlot };

const KEY = "panicasso-session";

export default function Page() {
  const [session, setSession] = useState<Session | null>(null);
  const [initial, setInitial] = useState<GameState | null>(null);
  const [ready, setReady] = useState(false);

  // Restore an in-progress session on reload (so a refresh doesn't kick you).
  useEffect(() => {
    const raw =
      typeof window !== "undefined" ? localStorage.getItem(KEY) : null;
    if (!raw) {
      setReady(true);
      return;
    }
    try {
      const saved = JSON.parse(raw) as Session;
      fetchState(saved.code).then((s) => {
        if (s) {
          setSession(saved);
          setInitial(s);
        } else {
          localStorage.removeItem(KEY);
        }
        setReady(true);
      });
    } catch {
      localStorage.removeItem(KEY);
      setReady(true);
    }
  }, []);

  function onJoined(code: string, slot: PlayerSlot, state: GameState) {
    const s = { code, slot };
    localStorage.setItem(KEY, JSON.stringify(s));
    setSession(s);
    setInitial(state);
  }

  if (!ready) {
    return (
      <div className="min-h-dvh flex items-center justify-center">
        <span className="font-display text-2xl text-ink/50 wobble">
          Loading…
        </span>
      </div>
    );
  }

  if (session && initial) {
    return (
      <div>
        <Game code={session.code} slot={session.slot} initial={initial} />
        <LeaveButton
          onLeave={() => {
            localStorage.removeItem(KEY);
            setSession(null);
            setInitial(null);
          }}
        />
      </div>
    );
  }

  return <Home onJoined={onJoined} />;
}

// Confirms before leaving so an accidental tap doesn't drop you from the game.
function LeaveButton({ onLeave }: { onLeave: () => void }) {
  const [confirming, setConfirming] = useState(false);

  if (confirming) {
    return (
      <div className="fixed bottom-4 inset-x-4 max-w-md mx-auto sticker bg-white p-3 flex items-center gap-2 pop-in z-50">
        <span className="font-body font-extrabold text-sm text-ink flex-1">
          Leave this game?
        </span>
        <button
          onClick={() => setConfirming(false)}
          className="btn bg-white px-4 py-2 text-base"
        >
          Stay
        </button>
        <button
          onClick={onLeave}
          className="btn bg-vermilion text-white px-4 py-2 text-base"
        >
          Leave
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={() => setConfirming(true)}
      className="fixed bottom-4 right-4 sticker-flat bg-white px-4 py-2 font-display text-base text-ink z-50"
    >
      Leave
    </button>
  );
}
