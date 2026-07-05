"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { GameState, PlayerSlot, DrawingSet } from "@/lib/types";
import { MODES } from "@/lib/modes";
import { action, fetchState, fetchDrawings } from "@/lib/client";
import Canvas, { CanvasHandle } from "./Canvas";

const ITEM_COUNT = 16;

export default function Game({
  code,
  slot,
  initial,
}: {
  code: string;
  slot: PlayerSlot;
  initial: GameState;
}) {
  const [state, setState] = useState<GameState>(initial);

  // Poll the server for state updates ~ every second.
  useEffect(() => {
    let alive = true;
    const tick = async () => {
      const s = await fetchState(code);
      if (alive && s) setState(s);
    };
    const id = setInterval(tick, 1000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [code]);

  const send = useCallback(
    async (act: string, extra: Record<string, unknown> = {}) => {
      const s = await action(code, slot, act, extra);
      setState(s);
      return s;
    },
    [code, slot]
  );

  const isDrawer = state.drawer === slot;

  return (
    <div className="min-h-dvh bg-gradient-to-b from-indigo-50 to-white text-gray-900">
      <TopBar state={state} slot={slot} code={code} />
      <div className="max-w-md mx-auto px-4 pb-10">
        {state.phase === "lobby" && (
          <Lobby state={state} slot={slot} send={send} />
        )}
        {state.phase === "compose" && (
          <Compose state={state} isDrawer={isDrawer} send={send} />
        )}
        {state.phase === "drawing" && (
          <Drawing state={state} isDrawer={isDrawer} send={send} />
        )}
        {state.phase === "guessing" && (
          <Guessing
            state={state}
            code={code}
            isDrawer={isDrawer}
            send={send}
          />
        )}
        {state.phase === "roundEnd" && (
          <RoundEnd state={state} send={send} />
        )}
        {state.phase === "gameOver" && (
          <GameOver state={state} slot={slot} send={send} />
        )}
      </div>
    </div>
  );
}

type SendFn = (act: string, extra?: Record<string, unknown>) => Promise<GameState>;

function TopBar({
  state,
  slot,
  code,
}: {
  state: GameState;
  slot: PlayerSlot;
  code: string;
}) {
  return (
    <div className="max-w-md mx-auto px-4 pt-4 flex items-center justify-between text-sm">
      <span className="font-mono font-bold text-indigo-700 bg-indigo-100 px-2 py-1 rounded-lg">
        {code}
      </span>
      <div className="flex items-center gap-3">
        <ScorePill
          label={state.players.A?.name || "P1"}
          score={state.scores.A}
          active={state.drawer === "A" && state.phase !== "lobby"}
          you={slot === "A"}
        />
        <ScorePill
          label={state.players.B?.name || "P2"}
          score={state.scores.B}
          active={state.drawer === "B" && state.phase !== "lobby"}
          you={slot === "B"}
        />
      </div>
    </div>
  );
}

function ScorePill({
  label,
  score,
  active,
  you,
}: {
  label: string;
  score: number;
  active: boolean;
  you: boolean;
}) {
  return (
    <div
      className={`px-2 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 ${
        active ? "bg-indigo-600 text-white" : "bg-white text-gray-600 border border-gray-200"
      }`}
    >
      <span className="max-w-16 truncate">
        {label}
        {you ? " (you)" : ""}
      </span>
      <span className="font-mono">{score}</span>
    </div>
  );
}

function Lobby({
  state,
  slot,
  send,
}: {
  state: GameState;
  slot: PlayerSlot;
  send: SendFn;
}) {
  const isHost = slot === "A";
  const bothHere = !!state.players.A && !!state.players.B;
  const [busy, setBusy] = useState(false);

  return (
    <div className="mt-8 flex flex-col gap-6">
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
        <h2 className="font-bold text-lg mb-3 text-gray-900">Players</h2>
        <PlayerRow name={state.players.A?.name} label="Player 1 (host)" />
        <PlayerRow name={state.players.B?.name} label="Player 2" />
        {!bothHere && (
          <p className="mt-3 text-sm text-gray-500">
            Share code <span className="font-mono font-bold">{state.code}</span>{" "}
            with your partner so they can join.
          </p>
        )}
      </div>

      <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
        <h2 className="font-bold text-lg mb-1 text-gray-900">
          Seconds per drawing
        </h2>
        <p className="text-xs text-gray-500 mb-3">
          Lower = more chaos. 2-5s is brutal and fun.
        </p>
        <div className="flex items-center gap-3">
          <input
            type="range"
            min={1}
            max={30}
            value={state.secondsPerItem}
            disabled={!isHost}
            onChange={(e) =>
              send("config", { secondsPerItem: Number(e.target.value) })
            }
            className="flex-1 accent-indigo-600"
          />
          <span className="font-mono font-bold text-indigo-700 w-14 text-right">
            {state.secondsPerItem}s
          </span>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 text-sm text-gray-600">
        <p className="font-semibold text-gray-900 mb-1">How a round works</p>
        Each player secretly builds the <b>16 objects</b> for the other to draw
        — so you never draw a list you&apos;ve seen. Player 1 draws first, so
        Player 2 writes their list first.
      </div>

      {isHost ? (
        <button
          disabled={!bothHere || busy}
          onClick={async () => {
            setBusy(true);
            try {
              await send("start");
            } finally {
              setBusy(false);
            }
          }}
          className="w-full rounded-xl bg-indigo-600 text-white py-4 text-lg font-bold active:scale-95 transition disabled:opacity-40"
        >
          {bothHere ? "Start game" : "Waiting for player 2..."}
        </button>
      ) : (
        <p className="text-center text-gray-500">
          Waiting for the host to start...
        </p>
      )}
    </div>
  );
}

function PlayerRow({ name, label }: { name?: string; label: string }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
      <span className="text-gray-500 text-sm">{label}</span>
      {name ? (
        <span className="font-semibold text-gray-900">{name}</span>
      ) : (
        <span className="text-gray-300 text-sm italic">empty</span>
      )}
    </div>
  );
}

// The non-drawer composes the 16 items the drawer must draw. They can type
// their own or load one of the predefined template lists as a starting point.
function Compose({
  state,
  isDrawer,
  send,
}: {
  state: GameState;
  isDrawer: boolean;
  send: SendFn;
}) {
  const drawerName = state.players[state.drawer]?.name || "your opponent";
  const [items, setItems] = useState<string[]>(() =>
    Array.from({ length: ITEM_COUNT }, () => "")
  );
  const [busy, setBusy] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);

  if (isDrawer) {
    return (
      <Waiting
        title="Your list is being written"
        subtitle="Your opponent is choosing the 16 objects you'll have to draw."
        emoji="📝"
      />
    );
  }

  const filled = items.filter((s) => s.trim().length > 0).length;
  const ready = filled >= ITEM_COUNT;

  function setAt(i: number, val: string) {
    setItems((prev) => {
      const next = [...prev];
      next[i] = val;
      return next;
    });
  }

  function loadTemplate(templateItems: string[]) {
    setItems(templateItems.slice(0, ITEM_COUNT));
    setShowTemplates(false);
  }

  return (
    <div className="mt-4 flex flex-col gap-4">
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 text-center">
        <div className="text-xs uppercase tracking-wide text-gray-400">
          Build the list for
        </div>
        <div className="text-2xl font-black text-indigo-700">{drawerName}</div>
        <p className="text-xs text-gray-500 mt-1">
          Pick 16 similar objects so quick sketches are hard to tell apart.
        </p>
      </div>

      <button
        onClick={() => setShowTemplates((s) => !s)}
        className="rounded-xl bg-white border border-gray-300 text-gray-800 py-3 font-semibold active:scale-95 transition"
      >
        {showTemplates ? "Hide templates" : "Load a template list"}
      </button>

      {showTemplates && (
        <div className="grid grid-cols-2 gap-2">
          {MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => loadTemplate(m.items)}
              className="text-left rounded-xl p-3 border border-gray-200 bg-white active:scale-95 transition"
            >
              <div className="text-xl">{m.emoji}</div>
              <div className="font-semibold text-sm text-gray-900">
                {m.name}
              </div>
              <div className="text-[11px] text-gray-400 truncate">
                {m.items.slice(0, 3).join(", ")}...
              </div>
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        {items.map((val, i) => (
          <div key={i} className="flex items-center gap-1">
            <span className="text-xs text-gray-300 w-5 text-right font-mono">
              {i + 1}
            </span>
            <input
              value={val}
              onChange={(e) => setAt(i, e.target.value)}
              placeholder="object"
              maxLength={40}
              className="w-full rounded-lg border border-gray-300 px-2 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>
        ))}
      </div>

      <button
        disabled={!ready || busy}
        onClick={async () => {
          setBusy(true);
          try {
            await send("submitList", { items });
          } finally {
            setBusy(false);
          }
        }}
        className="w-full rounded-xl bg-indigo-600 text-white py-4 text-lg font-bold active:scale-95 transition disabled:opacity-40"
      >
        {ready ? "Send list & start their turn" : `Fill all 16 (${filled}/16)`}
      </button>
    </div>
  );
}

function Drawing({
  state,
  isDrawer,
  send,
}: {
  state: GameState;
  isDrawer: boolean;
  send: SendFn;
}) {
  const total = state.drawOrder.length;
  const idx = state.drawnCount; // current item to draw (0-indexed)
  const canvasRef = useRef<CanvasHandle>(null);
  const [timeLeft, setTimeLeft] = useState(state.secondsPerItem);
  const [submitting, setSubmitting] = useState(false);
  const submitRef = useRef(submitting);
  submitRef.current = submitting;

  const currentItemIndex = state.drawOrder[idx];

  const submit = useCallback(async () => {
    if (submitRef.current) return;
    setSubmitting(true);
    const dataUrl = canvasRef.current?.toDataURL() ?? "";
    try {
      await send("submitDrawing", { itemIndex: currentItemIndex, dataUrl });
      canvasRef.current?.clear();
    } finally {
      setSubmitting(false);
    }
  }, [send, currentItemIndex]);

  // Countdown timer per item. Resets whenever we move to a new item.
  useEffect(() => {
    if (!isDrawer) return;
    setTimeLeft(state.secondsPerItem);
    const started = Date.now();
    const id = setInterval(() => {
      const elapsed = (Date.now() - started) / 1000;
      const left = state.secondsPerItem - elapsed;
      setTimeLeft(Math.max(0, left));
      if (left <= 0) {
        clearInterval(id);
        submit();
      }
    }, 100);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, isDrawer, state.secondsPerItem]);

  if (!isDrawer) {
    return (
      <Waiting
        title="Opponent is drawing"
        subtitle={`${state.drawnCount} / ${total} drawn`}
        emoji="✏️"
      />
    );
  }

  const pct = Math.max(0, Math.min(100, (timeLeft / state.secondsPerItem) * 100));

  return (
    <div className="mt-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-sm text-gray-500">
          Drawing {idx + 1} of {total}
        </span>
        <span className="font-mono font-bold text-indigo-700">
          {timeLeft.toFixed(1)}s
        </span>
      </div>

      <div className="h-2 w-full bg-gray-200 rounded-full overflow-hidden">
        <div
          className="h-full bg-indigo-600 transition-[width] duration-100 ease-linear"
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="text-center py-3">
        <div className="text-xs uppercase tracking-wide text-gray-400">
          Draw this
        </div>
        <div className="text-3xl font-black text-gray-900 capitalize">
          {state.items[currentItemIndex]}
        </div>
      </div>

      <Canvas ref={canvasRef} disabled={submitting} />

      <div className="flex gap-2">
        <button
          onClick={() => canvasRef.current?.clear()}
          className="rounded-xl bg-white border border-gray-300 text-gray-700 px-4 py-3 font-semibold active:scale-95 transition"
        >
          Clear
        </button>
        <button
          onClick={submit}
          disabled={submitting}
          className="flex-1 rounded-xl bg-indigo-600 text-white py-3 font-bold active:scale-95 transition disabled:opacity-50"
        >
          {idx + 1 === total ? "Finish" : "Next"}
        </button>
      </div>
    </div>
  );
}

function Guessing({
  state,
  code,
  isDrawer,
  send,
}: {
  state: GameState;
  code: string;
  isDrawer: boolean;
  send: SendFn;
}) {
  const [drawings, setDrawings] = useState<DrawingSet>({});

  // Load the drawer's images once (both players need them).
  useEffect(() => {
    fetchDrawings(code, state.drawer).then(setDrawings);
  }, [code, state.drawer]);

  const usedItems = new Set(state.challenges.map((c) => c.itemIndex));
  const active =
    state.currentChallenge >= 0
      ? state.challenges[state.currentChallenge]
      : null;
  const awaitingAnswer = active && active.answeredTile === null;
  const remaining = state.drawOrder.length - state.challenges.length;

  return (
    <div className="mt-4 flex flex-col gap-4">
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 text-center">
        {isDrawer ? (
          awaitingAnswer ? (
            <>
              <div className="text-xs uppercase tracking-wide text-gray-400">
                Which drawing was
              </div>
              <div className="text-2xl font-black text-indigo-700 capitalize">
                {state.items[active!.itemIndex]}?
              </div>
              <div className="text-xs text-gray-500 mt-1">
                Tap the matching scribble below.
              </div>
            </>
          ) : (
            <div className="text-gray-500">
              Waiting for opponent to pick an object...
            </div>
          )
        ) : awaitingAnswer ? (
          <div className="text-gray-500">
            You asked for{" "}
            <span className="font-bold capitalize text-indigo-700">
              {state.items[active!.itemIndex]}
            </span>
            . Waiting for their answer...
          </div>
        ) : (
          <>
            <div className="text-xs uppercase tracking-wide text-gray-400">
              Your turn to quiz
            </div>
            <div className="text-lg font-bold text-gray-900">
              Tap an object below ({remaining} left)
            </div>
          </>
        )}
      </div>

      {/* The drawer's shuffled drawings — shown to BOTH players. */}
      <div className="grid grid-cols-4 gap-2">
        {state.shuffledTiles.map((itemIndex, tile) => {
          const img = drawings[itemIndex];
          const answeredHere = state.challenges.some(
            (c) => c.answeredTile === tile
          );
          const canTap = isDrawer && awaitingAnswer && !answeredHere;
          return (
            <button
              key={tile}
              disabled={!canTap}
              onClick={() => canTap && send("answer", { tile })}
              className={`aspect-square rounded-lg overflow-hidden border bg-white ${
                answeredHere
                  ? "border-gray-200 opacity-40"
                  : canTap
                  ? "border-indigo-300 active:scale-95"
                  : "border-gray-200"
              }`}
            >
              {img ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={img}
                  alt="scribble"
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="w-full h-full bg-gray-50" />
              )}
            </button>
          );
        })}
      </div>

      {/* Picker's object list */}
      {!isDrawer && !awaitingAnswer && (
        <div className="grid grid-cols-2 gap-2">
          {state.items.slice(0, state.drawOrder.length).map((label, i) => {
            const used = usedItems.has(i);
            return (
              <button
                key={i}
                disabled={used}
                onClick={() => send("pick", { itemIndex: i })}
                className={`rounded-xl px-3 py-3 text-sm font-semibold border transition capitalize ${
                  used
                    ? "bg-gray-100 text-gray-300 border-gray-100 line-through"
                    : "bg-white text-gray-900 border-gray-200 active:scale-95"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}

      {/* Progress of challenges answered */}
      <div className="flex flex-wrap gap-1 justify-center">
        {state.challenges.map((c, i) => (
          <span
            key={i}
            className={`w-6 h-6 rounded-md text-xs flex items-center justify-center font-bold ${
              c.answeredTile === null
                ? "bg-gray-200 text-gray-400"
                : c.correct
                ? "bg-green-500 text-white"
                : "bg-red-400 text-white"
            }`}
          >
            {c.answeredTile === null ? "?" : c.correct ? "✓" : "✗"}
          </span>
        ))}
      </div>
    </div>
  );
}

function RoundEnd({ state, send }: { state: GameState; send: SendFn }) {
  const drawerName = state.players[state.drawer]?.name || "Drawer";
  const correct = state.challenges.filter((c) => c.correct).length;
  const total = state.challenges.length;
  const [busy, setBusy] = useState(false);
  const lastRound = state.round === 1;

  return (
    <div className="mt-10 flex flex-col items-center gap-6 text-center">
      <div className="text-5xl">🎯</div>
      <div>
        <h2 className="text-2xl font-black text-gray-900">Round complete</h2>
        <p className="text-gray-600 mt-2">
          <span className="font-bold">{drawerName}</span> identified{" "}
          <span className="font-bold text-indigo-700">
            {correct} / {total}
          </span>{" "}
          drawings correctly.
        </p>
      </div>
      <button
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            await send("nextRound");
          } finally {
            setBusy(false);
          }
        }}
        className="w-full max-w-xs rounded-xl bg-indigo-600 text-white py-4 text-lg font-bold active:scale-95 transition disabled:opacity-50"
      >
        {lastRound ? "See final result" : "Next round (swap roles)"}
      </button>
    </div>
  );
}

function GameOver({
  state,
  slot,
  send,
}: {
  state: GameState;
  slot: PlayerSlot;
  send: SendFn;
}) {
  const a = state.scores.A;
  const b = state.scores.B;
  const nameA = state.players.A?.name || "Player 1";
  const nameB = state.players.B?.name || "Player 2";
  const tie = a === b;
  const winner = a > b ? "A" : "B";
  const youWon = !tie && winner === slot;
  const isHost = slot === "A";
  const [busy, setBusy] = useState(false);

  return (
    <div className="mt-12 flex flex-col items-center gap-6 text-center">
      <div className="text-6xl">{tie ? "🤝" : youWon ? "🏆" : "😅"}</div>
      <h2 className="text-3xl font-black text-gray-900">
        {tie ? "It's a tie!" : `${winner === "A" ? nameA : nameB} wins!`}
      </h2>
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 w-full max-w-xs">
        <ScoreLine name={nameA} score={a} win={!tie && winner === "A"} />
        <ScoreLine name={nameB} score={b} win={!tie && winner === "B"} />
      </div>
      {isHost ? (
        <button
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await send("rematch");
            } finally {
              setBusy(false);
            }
          }}
          className="w-full max-w-xs rounded-xl bg-indigo-600 text-white py-4 text-lg font-bold active:scale-95 transition disabled:opacity-50"
        >
          Rematch
        </button>
      ) : (
        <p className="text-gray-500">Waiting for host to start a rematch...</p>
      )}
    </div>
  );
}

function ScoreLine({
  name,
  score,
  win,
}: {
  name: string;
  score: number;
  win: boolean;
}) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
      <span className="font-semibold text-gray-900 flex items-center gap-1">
        {win && "👑"} {name}
      </span>
      <span className="font-mono font-bold text-2xl text-indigo-700">
        {score}
      </span>
    </div>
  );
}

function Waiting({
  title,
  subtitle,
  emoji,
}: {
  title: string;
  subtitle?: string;
  emoji: string;
}) {
  return (
    <div className="mt-20 flex flex-col items-center gap-4 text-center">
      <div className="text-5xl animate-pulse">{emoji}</div>
      <h2 className="text-xl font-bold text-gray-900">{title}</h2>
      {subtitle && <p className="text-gray-500 max-w-xs">{subtitle}</p>}
    </div>
  );
}
