"use client";

import { useEffect, useState } from "react";
import Home from "@/components/Home";
import Game from "@/components/Game";
import { fetchState } from "@/lib/client";
import type { GameState, PlayerSlot } from "@/lib/types";

type Session = { code: string; slot: PlayerSlot };

const KEY = "scribble-grid-session";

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
      <div className="min-h-dvh flex items-center justify-center text-gray-400">
        Loading...
      </div>
    );
  }

  if (session && initial) {
    return (
      <div>
        <Game code={session.code} slot={session.slot} initial={initial} />
        <button
          onClick={() => {
            localStorage.removeItem(KEY);
            setSession(null);
            setInitial(null);
          }}
          className="fixed bottom-3 right-3 text-xs text-gray-400 underline"
        >
          Leave
        </button>
      </div>
    );
  }

  return <Home onJoined={onJoined} />;
}
