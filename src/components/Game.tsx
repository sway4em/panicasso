"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { GameState, PlayerSlot, DrawingSet } from "@/lib/types";
import { MODES } from "@/lib/modes";
import { action, fetchState, fetchDrawings } from "@/lib/client";
import Canvas, { CanvasHandle } from "./Canvas";

const ITEM_COUNT = 16;

// Each player gets a fixed crayon color for identity across the game.
const SLOT_COLOR: Record<PlayerSlot, string> = {
  A: "var(--cobalt)",
  B: "var(--vermilion)",
};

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
    <div className="min-h-dvh">
      <TopBar state={state} slot={slot} code={code} />
      <div className="max-w-md mx-auto px-4 pb-16">
        {state.phase === "lobby" && (
          <Lobby state={state} slot={slot} send={send} />
        )}
        {state.phase === "compose" && (
          <Compose state={state} isDrawer={isDrawer} send={send} />
        )}
        {state.phase === "drawing" && (
          <Drawing state={state} code={code} isDrawer={isDrawer} send={send} />
        )}
        {state.phase === "guessing" && (
          <Guessing state={state} code={code} isDrawer={isDrawer} send={send} />
        )}
        {state.phase === "roundEnd" && <RoundEnd state={state} send={send} />}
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
    <div className="max-w-md mx-auto px-4 pt-4 pb-3 flex items-center justify-between gap-2">
      <div className="sticker-flat bg-ink px-3 py-1.5 flex items-center gap-2">
        <span className="font-body font-bold text-paper/60 text-[10px] uppercase tracking-widest">
          Room
        </span>
        <span className="font-mono font-bold text-sunflower text-lg tracking-widest leading-none">
          {code}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <ScorePill
          label={state.players.A?.name || "P1"}
          score={state.scores.A}
          color={SLOT_COLOR.A}
          active={state.drawer === "A" && state.phase !== "lobby"}
          you={slot === "A"}
        />
        <ScorePill
          label={state.players.B?.name || "P2"}
          score={state.scores.B}
          color={SLOT_COLOR.B}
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
  color,
  active,
  you,
}: {
  label: string;
  score: number;
  color: string;
  active: boolean;
  you: boolean;
}) {
  return (
    <div
      className="sticker-flat px-2 py-1 flex items-center gap-1.5 text-white"
      style={{ background: active ? color : "#fff", color: active ? "#fff" : "var(--ink)" }}
    >
      {active && <span className="text-xs">✏️</span>}
      <span className="font-body font-extrabold text-xs max-w-14 truncate">
        {label}
        {you ? " (you)" : ""}
      </span>
      <span className="font-mono font-bold text-sm">{score}</span>
    </div>
  );
}

function Panel({
  children,
  className = "",
  tilt,
}: {
  children: React.ReactNode;
  className?: string;
  tilt?: "l" | "r";
}) {
  const t = tilt === "l" ? "tilt-l" : tilt === "r" ? "tilt-r" : "";
  return (
    <div className={`sticker p-5 ${t} ${className}`}>{children}</div>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <div className="font-display text-ink/45 text-xs uppercase tracking-[0.15em]">
      {children}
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
    <div className="mt-4 flex flex-col gap-5">
      <Panel tilt="l">
        <Eyebrow>Who&apos;s playing</Eyebrow>
        <div className="mt-3 flex flex-col gap-2">
          <PlayerRow name={state.players.A?.name} tag="Host" color={SLOT_COLOR.A} />
          <PlayerRow name={state.players.B?.name} tag="Rival" color={SLOT_COLOR.B} />
        </div>
        {!bothHere && (
          <p className="mt-4 font-body font-bold text-ink/70 text-sm">
            Text your rival the code{" "}
            <span className="font-mono font-bold text-cobalt text-base">
              {state.code}
            </span>{" "}
            so they can hop in.
          </p>
        )}
      </Panel>

      <Panel tilt="r">
        <Eyebrow>The clock</Eyebrow>
        <div className="mt-1 flex items-end justify-between">
          <p className="font-display text-2xl text-ink">Seconds per drawing</p>
          <span className="font-mono font-bold text-3xl text-vermilion leading-none">
            {state.secondsPerItem}s
          </span>
        </div>
        <p className="font-body font-bold text-ink/55 text-sm mt-1 mb-3">
          Lower is meaner. 2–5s turns everyone into a Panicasso.
        </p>
        <input
          type="range"
          min={1}
          max={30}
          value={state.secondsPerItem}
          disabled={!isHost}
          onChange={(e) => send("config", { secondsPerItem: Number(e.target.value) })}
          className="w-full accent-vermilion h-3"
        />
      </Panel>

      <Panel className="bg-sunflower">
        <Eyebrow>How a round runs</Eyebrow>
        <ol className="mt-3 flex flex-col gap-2 font-body font-bold text-ink text-sm">
          <Step n={1}>Your rival secretly picks the 16 objects you&apos;ll draw.</Step>
          <Step n={2}>Draw all 16 before the clock runs dry each time.</Step>
          <Step n={3}>They name an object — you tap the scribble that matches.</Step>
          <Step n={4}>Swap roles. Most correct guesses wins.</Step>
        </ol>
      </Panel>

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
          className="btn w-full bg-mint py-4 text-2xl"
        >
          {bothHere ? "Let's go" : "Waiting for your rival…"}
        </button>
      ) : (
        <p className="text-center font-display text-lg text-ink/60 wobble">
          Waiting for the host to start…
        </p>
      )}
    </div>
  );
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex gap-2.5 items-start">
      <span className="font-mono font-bold shrink-0 w-6 h-6 grid place-items-center rounded-full border-[2.5px] border-ink bg-white text-xs">
        {n}
      </span>
      <span className="pt-0.5">{children}</span>
    </li>
  );
}

function PlayerRow({
  name,
  tag,
  color,
}: {
  name?: string;
  tag: string;
  color: string;
}) {
  return (
    <div className="flex items-center justify-between sticker-flat px-3 py-2">
      <div className="flex items-center gap-2.5">
        <span
          className="w-4 h-4 rounded-full border-[2.5px] border-ink"
          style={{ background: name ? color : "#fff" }}
        />
        <span className="font-body font-extrabold uppercase text-[10px] tracking-widest text-ink/50">
          {tag}
        </span>
      </div>
      {name ? (
        <span className="font-display text-lg text-ink truncate max-w-40">{name}</span>
      ) : (
        <span className="font-body font-bold text-ink/30 text-sm">empty seat</span>
      )}
    </div>
  );
}

// The non-drawer composes the 16 items the drawer must draw.
function Compose({
  state,
  isDrawer,
  send,
}: {
  state: GameState;
  isDrawer: boolean;
  send: SendFn;
}) {
  const drawerName = state.players[state.drawer]?.name || "your rival";
  const [items, setItems] = useState<string[]>(() =>
    Array.from({ length: ITEM_COUNT }, () => "")
  );
  const [busy, setBusy] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);

  if (isDrawer) {
    return (
      <Waiting
        title="Your list is being cooked up"
        subtitle={`${state.players[
          state.drawer === "A" ? "B" : "A"
        ]?.name || "Your rival"} is choosing 16 objects for you to draw. Stretch those fingers.`}
        emoji="🕵️"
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

  return (
    <div className="mt-4 flex flex-col gap-4">
      <Panel tilt="l" className="text-center">
        <Eyebrow>Build the list for</Eyebrow>
        <div
          className="font-display text-4xl mt-1"
          style={{ color: SLOT_COLOR[state.drawer] }}
        >
          {drawerName}
        </div>
        <p className="font-body font-bold text-ink/60 text-sm mt-2">
          Pick 16 things that look alike, so a rushed doodle is impossible to
          tell apart. That&apos;s the whole trap.
        </p>
      </Panel>

      <button
        onClick={() => setShowTemplates((s) => !s)}
        className="btn bg-grape text-white py-3 text-lg"
      >
        {showTemplates ? "Hide starter packs" : "Steal a starter pack"}
      </button>

      {showTemplates && (
        <div className="grid grid-cols-2 gap-2.5 pop-in">
          {MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => {
                setItems(m.items.slice(0, ITEM_COUNT));
                setShowTemplates(false);
              }}
              className="sticker-flat bg-white text-left p-3 active:translate-y-0.5 transition-transform"
            >
              <div className="text-2xl leading-none">{m.emoji}</div>
              <div className="font-display text-base text-ink mt-1 leading-tight">
                {m.name}
              </div>
              <div className="font-body font-semibold text-[11px] text-ink/45 truncate">
                {m.items.slice(0, 3).join(", ")}…
              </div>
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        {items.map((val, i) => {
          const done = val.trim().length > 0;
          return (
            <div
              key={i}
              className="flex items-center gap-1.5 field px-2 py-1.5"
              style={done ? { borderColor: "var(--mint)" } : undefined}
            >
              <span className="font-mono font-bold text-xs text-ink/35 w-5 text-right">
                {i + 1}
              </span>
              <input
                value={val}
                onChange={(e) => setAt(i, e.target.value)}
                placeholder="object"
                maxLength={40}
                className="w-full bg-transparent outline-none font-body font-bold text-sm text-ink placeholder:text-ink/30 placeholder:font-semibold"
              />
            </div>
          );
        })}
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
        className="btn w-full bg-mint py-4 text-xl"
      >
        {ready ? "Send it — start their turn" : `Fill all 16 (${filled}/16)`}
      </button>
    </div>
  );
}

// The non-drawer watches the gallery fill in near-real-time as their rival
// submits each scribble — so they're never just staring at a spinner.
function Spectator({
  state,
  code,
  total,
}: {
  state: GameState;
  code: string;
  total: number;
}) {
  const [drawings, setDrawings] = useState<DrawingSet>({});
  useEffect(() => {
    let alive = true;
    const tick = async () => {
      const d = await fetchDrawings(code, state.drawer);
      if (alive) setDrawings(d);
    };
    tick();
    const id = setInterval(tick, 1200);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [code, state.drawer]);

  const done = state.drawnCount;
  return (
    <div className="mt-4 flex flex-col gap-4">
      <div className="sticker p-4 text-center">
        <Eyebrow>They&apos;re drawing — watch it happen</Eyebrow>
        <div className="font-display text-3xl text-cobalt mt-1">
          {done} <span className="text-ink/30">/ {total}</span> done
        </div>
        <p className="font-body font-bold text-ink/55 text-sm mt-1">
          You won&apos;t see which is which — that&apos;s the point. Just enjoy
          the chaos.
        </p>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {Array.from({ length: total }, (_, i) => {
          // Reveal in submission order, but hide the labels/order meaning.
          const itemIndex = state.drawOrder[i];
          const img = i < done ? drawings[itemIndex] : undefined;
          return (
            <div
              key={i}
              className={`aspect-square sticker-flat overflow-hidden ${
                img ? "bg-white pop-in" : "bg-paper-2"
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
                <div className="w-full h-full grid place-items-center font-mono text-ink/25 text-lg">
                  {i === done ? "✏️" : ""}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Drawing({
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
  const total = state.drawOrder.length;
  const idx = state.drawnCount;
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
    return <Spectator state={state} code={code} total={total} />;
  }

  const frac = timeLeft / state.secondsPerItem;
  const pct = Math.max(0, Math.min(100, frac * 100));
  // Signature: bar + number shift mint -> sunflower -> vermilion and shake.
  const barColor =
    frac > 0.5 ? "var(--mint)" : frac > 0.25 ? "var(--sunflower)" : "var(--vermilion)";
  const panicking = frac <= 0.25;

  return (
    <div className="mt-4 flex flex-col gap-3">
      <div className="flex items-center justify-between px-1">
        <span className="font-display text-ink/60 text-sm">
          Drawing {idx + 1} / {total}
        </span>
        <span
          className={`font-mono font-bold text-3xl leading-none ${panicking ? "panicking" : ""}`}
          style={{ color: barColor }}
        >
          {timeLeft.toFixed(1)}s
        </span>
      </div>

      <div className="h-4 w-full rounded-full border-[3px] border-ink bg-white overflow-hidden">
        <div
          className="h-full transition-[width] duration-100 ease-linear"
          style={{ width: `${pct}%`, background: barColor }}
        />
      </div>

      <div className="sticker py-4 text-center" style={{ background: "#fff" }}>
        <Eyebrow>Draw this — fast</Eyebrow>
        <div className="font-display text-4xl text-ink capitalize mt-1 leading-tight">
          {state.items[currentItemIndex]}
        </div>
      </div>

      <div className={panicking ? "panicking" : ""}>
        <Canvas ref={canvasRef} disabled={submitting} />
      </div>

      <div className="flex gap-2.5">
        <button
          onClick={() => canvasRef.current?.clear()}
          className="btn bg-white px-5 py-3 text-lg"
        >
          Clear
        </button>
        <button
          onClick={submit}
          disabled={submitting}
          className="btn flex-1 bg-cobalt text-white py-3 text-xl"
        >
          {idx + 1 === total ? "Done!" : "Next →"}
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

  useEffect(() => {
    fetchDrawings(code, state.drawer).then(setDrawings);
  }, [code, state.drawer]);

  const usedItems = new Set(state.challenges.map((c) => c.itemIndex));
  const active =
    state.currentChallenge >= 0 ? state.challenges[state.currentChallenge] : null;
  const awaitingAnswer = active && active.answeredTile === null;
  const remaining = state.drawOrder.length - state.challenges.length;

  return (
    <div className="mt-4 flex flex-col gap-4">
      <div className="sticker p-4 text-center">
        {isDrawer ? (
          awaitingAnswer ? (
            <>
              <Eyebrow>Which scribble was</Eyebrow>
              <div className="font-display text-3xl text-vermilion capitalize leading-tight">
                {state.items[active!.itemIndex]}?
              </div>
              <p className="font-body font-bold text-ink/55 text-sm mt-1">
                Tap your matching masterpiece below.
              </p>
            </>
          ) : (
            <p className="font-display text-xl text-ink/60 wobble">
              Waiting for a challenge…
            </p>
          )
        ) : awaitingAnswer ? (
          <p className="font-body font-extrabold text-ink text-lg">
            You asked for{" "}
            <span className="font-display text-cobalt capitalize">
              {state.items[active!.itemIndex]}
            </span>
            . Can they find it?
          </p>
        ) : (
          <>
            <Eyebrow>Your turn to quiz</Eyebrow>
            <div className="font-display text-2xl text-ink">
              Name an object — {remaining} left
            </div>
          </>
        )}
      </div>

      {/* The drawer's shuffled gallery — visible to BOTH players. */}
      <div className="grid grid-cols-4 gap-2">
        {state.shuffledTiles.map((itemIndex, tile) => {
          const img = drawings[itemIndex];
          const answeredHere = state.challenges.some((c) => c.answeredTile === tile);
          const canTap = isDrawer && awaitingAnswer && !answeredHere;
          return (
            <button
              key={tile}
              disabled={!canTap}
              onClick={() => canTap && send("answer", { tile })}
              className={`aspect-square sticker-flat overflow-hidden bg-white transition-transform ${
                answeredHere ? "opacity-30" : canTap ? "active:translate-y-0.5" : ""
              }`}
              style={canTap ? { borderColor: "var(--cobalt)" } : undefined}
            >
              {img ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={img} alt="scribble" className="w-full h-full object-contain" />
              ) : (
                <div className="w-full h-full bg-paper-2" />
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
                className={`sticker-flat px-3 py-2.5 font-body font-extrabold text-sm capitalize transition-transform ${
                  used
                    ? "opacity-30 line-through"
                    : "bg-white active:translate-y-0.5"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}

      {/* Scoreboard of challenges answered */}
      {state.challenges.length > 0 && (
        <div className="flex flex-wrap gap-1.5 justify-center">
          {state.challenges.map((c, i) => (
            <span
              key={i}
              className="w-7 h-7 rounded-lg border-[2.5px] border-ink grid place-items-center font-mono font-bold text-sm text-white"
              style={{
                background:
                  c.answeredTile === null
                    ? "#fff"
                    : c.correct
                    ? "var(--mint)"
                    : "var(--vermilion)",
                color: c.answeredTile === null ? "var(--ink)" : "#fff",
              }}
            >
              {c.answeredTile === null ? "?" : c.correct ? "✓" : "✗"}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function RoundEnd({ state, send }: { state: GameState; send: SendFn }) {
  const drawerName = state.players[state.drawer]?.name || "Drawer";
  const correct = state.challenges.filter((c) => c.correct).length;
  const total = state.challenges.length;
  const [busy, setBusy] = useState(false);
  const lastRound = state.round === 1;
  const pct = total ? correct / total : 0;
  const verdict =
    pct >= 0.8 ? "Certified genius" : pct >= 0.5 ? "Not bad!" : "Total chaos";

  return (
    <div className="mt-8 flex flex-col items-center gap-6 text-center">
      <div className="text-6xl pop-in">🎯</div>
      <Panel tilt="r" className="w-full max-w-xs">
        <Eyebrow>Round complete</Eyebrow>
        <div className="font-display text-6xl text-cobalt leading-none mt-2">
          {correct}
          <span className="text-ink/30 text-4xl">/{total}</span>
        </div>
        <p className="font-body font-extrabold text-ink mt-2">
          {drawerName} — {verdict}
        </p>
      </Panel>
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
        className="btn w-full max-w-xs bg-sunflower py-4 text-xl"
      >
        {lastRound ? "See who won" : "Swap roles →"}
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
    <div className="mt-8 flex flex-col items-center gap-6 text-center">
      <div className="text-7xl pop-in">{tie ? "🤝" : youWon ? "🏆" : "😅"}</div>
      <h2 className="font-display text-5xl leading-none" style={{ color: tie ? "var(--grape)" : SLOT_COLOR[winner] }}>
        {tie ? "Dead heat!" : `${winner === "A" ? nameA : nameB} wins!`}
      </h2>
      <Panel className="w-full max-w-xs">
        <ScoreLine name={nameA} score={a} color={SLOT_COLOR.A} win={!tie && winner === "A"} />
        <div className="h-0.5 bg-ink/10 my-1" />
        <ScoreLine name={nameB} score={b} color={SLOT_COLOR.B} win={!tie && winner === "B"} />
      </Panel>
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
          className="btn w-full max-w-xs bg-mint py-4 text-xl"
        >
          Run it back
        </button>
      ) : (
        <p className="font-display text-lg text-ink/60 wobble">
          Waiting for a rematch…
        </p>
      )}
    </div>
  );
}

function ScoreLine({
  name,
  score,
  color,
  win,
}: {
  name: string;
  score: number;
  color: string;
  win: boolean;
}) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className="font-display text-xl text-ink flex items-center gap-1.5 truncate">
        {win && "👑"}
        <span className="w-3 h-3 rounded-full border-2 border-ink shrink-0" style={{ background: color }} />
        <span className="truncate max-w-36">{name}</span>
      </span>
      <span className="font-mono font-bold text-3xl" style={{ color }}>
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
    <div className="mt-16 flex flex-col items-center gap-4 text-center">
      <div className="text-6xl wobble">{emoji}</div>
      <h2 className="font-display text-3xl text-ink leading-tight">{title}</h2>
      {subtitle && (
        <p className="font-body font-bold text-ink/55 max-w-xs">{subtitle}</p>
      )}
    </div>
  );
}
