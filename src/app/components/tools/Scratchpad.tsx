import { useCallback, useEffect, useRef, useState } from "react";
import { Undo2, Trash2, Eraser, Pen } from "lucide-react";

type Point = { x: number; y: number };
type Stroke = { color: string; size: number; points: Point[] };

const COLORS = ["#101a30", "#2b53f5", "#e11d48"];

export function Scratchpad({
  active = true,
  sizeSignal,
}: {
  active?: boolean;
  /** Меняется при ресайзе панели — повод пере-замерить холст. */
  sizeSignal?: string | number;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokesRef = useRef<Stroke[]>([]);
  const drawingRef = useRef<Stroke | null>(null);

  const [color, setColor] = useState(COLORS[0]);
  const [erasing, setErasing] = useState(false);
  const [, force] = useState(0);
  const rerender = () => force((n) => n + 1);

  const drawStroke = useCallback((ctx: CanvasRenderingContext2D, stroke: Stroke) => {
    if (stroke.points.length === 0) return;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.globalCompositeOperation = stroke.color === "eraser" ? "destination-out" : "source-over";
    ctx.strokeStyle = stroke.color === "eraser" ? "rgba(0,0,0,1)" : stroke.color;
    ctx.lineWidth = stroke.size;
    ctx.beginPath();
    const [first, ...rest] = stroke.points;
    ctx.moveTo(first.x, first.y);
    if (rest.length === 0) ctx.lineTo(first.x + 0.01, first.y + 0.01);
    else for (const p of rest) ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.globalCompositeOperation = "source-over";
  }, []);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);
    for (const stroke of strokesRef.current) drawStroke(ctx, stroke);
  }, [drawStroke]);

  const fitCanvas = useCallback(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const { width, height } = wrap.getBoundingClientRect();
    if (width < 2 || height < 2) return; // ещё не в потоке — попробуем позже
    const w = Math.round(width * dpr);
    const h = Math.round(height * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    redraw();
  }, [redraw]);

  // Первичный замер + наблюдение за размером контейнера
  useEffect(() => {
    fitCanvas();
    const t = setTimeout(fitCanvas, 60);
    const wrap = wrapRef.current;
    const ro = wrap ? new ResizeObserver(() => fitCanvas()) : null;
    if (wrap && ro) ro.observe(wrap);
    window.addEventListener("resize", fitCanvas);
    return () => {
      clearTimeout(t);
      ro?.disconnect();
      window.removeEventListener("resize", fitCanvas);
    };
  }, [fitCanvas]);

  // Когда вкладка активируется или панель меняет размер — пере-замеряемся
  // (напрямую, без rAF: в фоновой вкладке rAF может не срабатывать).
  useEffect(() => {
    fitCanvas();
    const t = setTimeout(fitCanvas, 60);
    return () => clearTimeout(t);
  }, [active, sizeSignal, fitCanvas]);

  const pointFromEvent = (e: React.PointerEvent): Point => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const onPointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    fitCanvas();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* не критично — обойдёмся без capture */
    }
    const stroke: Stroke = {
      color: erasing ? "eraser" : color,
      size: erasing ? 20 : 2.5,
      points: [pointFromEvent(e)],
    };
    drawingRef.current = stroke;
    strokesRef.current.push(stroke);
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) {
      const dpr = window.devicePixelRatio || 1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawStroke(ctx, stroke);
    }
    rerender(); // убрать плейсхолдер
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const stroke = drawingRef.current;
    if (!stroke) return;
    e.preventDefault();
    stroke.points.push(pointFromEvent(e));
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawStroke(ctx, { ...stroke, points: stroke.points.slice(-2) });
  };

  const onPointerUp = () => {
    if (drawingRef.current) {
      drawingRef.current = null;
      rerender();
    }
  };

  const undo = () => {
    strokesRef.current.pop();
    redraw();
    rerender();
  };
  const clear = () => {
    strokesRef.current = [];
    redraw();
    rerender();
  };

  const empty = strokesRef.current.length === 0;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={() => setErasing(false)}
          className={`inline-flex size-8 items-center justify-center rounded-md border transition-colors ${
            !erasing ? "border-primary bg-secondary text-primary" : "border-border hover:bg-muted"
          }`}
          aria-label="Карандаш"
        >
          <Pen size={15} />
        </button>
        {COLORS.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => {
              setColor(c);
              setErasing(false);
            }}
            className={`size-6 rounded-full border-2 transition-transform ${
              color === c && !erasing ? "scale-110 border-foreground" : "border-transparent"
            }`}
            style={{ background: c }}
            aria-label={`Цвет ${c}`}
          />
        ))}
        <button
          type="button"
          onClick={() => setErasing(true)}
          className={`ml-1 inline-flex size-8 items-center justify-center rounded-md border transition-colors ${
            erasing ? "border-primary bg-secondary text-primary" : "border-border hover:bg-muted"
          }`}
          aria-label="Ластик"
        >
          <Eraser size={15} />
        </button>

        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={undo}
            disabled={empty}
            className="inline-flex size-8 items-center justify-center rounded-md border border-border transition-colors hover:bg-muted disabled:opacity-40"
            aria-label="Отменить"
          >
            <Undo2 size={15} />
          </button>
          <button
            type="button"
            onClick={clear}
            disabled={empty}
            className="inline-flex size-8 items-center justify-center rounded-md border border-border text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-40"
            aria-label="Очистить"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      <div
        ref={wrapRef}
        className="relative min-h-[16rem] w-full flex-1 touch-none overflow-hidden rounded-lg border border-border bg-white"
      >
        <canvas
          ref={canvasRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onPointerLeave={onPointerUp}
          className="absolute inset-0 h-full w-full touch-none"
        />
        {empty && (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">
            Черновик для решения
          </span>
        )}
      </div>
    </div>
  );
}
