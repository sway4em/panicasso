"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";

export type CanvasHandle = {
  toDataURL: () => string;
  clear: () => void;
  isBlank: () => boolean;
};

// A touch/mouse drawing surface sized to a square. Uses a fixed internal
// resolution so exported images are consistent across devices.
const RES = 512;

const Canvas = forwardRef<CanvasHandle, { disabled?: boolean }>(
  function Canvas({ disabled }, ref) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const drawing = useRef(false);
    const last = useRef<{ x: number; y: number } | null>(null);
    const dirty = useRef(false);

    useImperativeHandle(ref, () => ({
      toDataURL: () => canvasRef.current?.toDataURL("image/png") ?? "",
      clear: () => {
        const ctx = canvasRef.current?.getContext("2d");
        if (ctx && canvasRef.current) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, RES, RES);
        }
        dirty.current = false;
      },
      isBlank: () => !dirty.current,
    }));

    useEffect(() => {
      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, RES, RES);
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.strokeStyle = "#111827";
        ctx.lineWidth = 10;
      }
    }, []);

    function pos(e: React.PointerEvent) {
      const c = canvasRef.current!;
      const rect = c.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * RES;
      const y = ((e.clientY - rect.top) / rect.height) * RES;
      return { x, y };
    }

    function start(e: React.PointerEvent) {
      if (disabled) return;
      e.preventDefault();
      drawing.current = true;
      last.current = pos(e);
      (e.target as Element).setPointerCapture?.(e.pointerId);
    }

    function move(e: React.PointerEvent) {
      if (!drawing.current || disabled) return;
      e.preventDefault();
      const ctx = canvasRef.current?.getContext("2d");
      if (!ctx || !last.current) return;
      const p = pos(e);
      ctx.beginPath();
      ctx.moveTo(last.current.x, last.current.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      last.current = p;
      dirty.current = true;
    }

    function end() {
      drawing.current = false;
      last.current = null;
    }

    return (
      <canvas
        ref={canvasRef}
        width={RES}
        height={RES}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerLeave={end}
        onPointerCancel={end}
        className="w-full aspect-square touch-none rounded-2xl bg-white border-[3px] border-ink select-none"
        style={{ boxShadow: "5px 6px 0 0 var(--ink)", touchAction: "none" }}
      />
    );
  }
);

export default Canvas;
