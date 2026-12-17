'use client';

import { useEffect, useRef, useState } from 'react';

const INK_COLORS: readonly string[] = [
  '#FFF8F4',
  '#F2A388',
  '#C4B5FD',
  '#93C5FD',
];

type StrokeSize = 'thin' | 'medium' | 'thick';

const STROKE_OPTIONS: ReadonlyArray<{
  readonly id: StrokeSize;
  readonly label: string;
  readonly dotClass: string;
  readonly compactWidth: number;
  readonly fullWidth: number;
}> = [
  {
    id: 'thin',
    label: 'Pincel fino',
    dotClass: 'h-1.5 w-1.5',
    compactWidth: 2.5,
    fullWidth: 3.5,
  },
  {
    id: 'medium',
    label: 'Pincel medio',
    dotClass: 'h-2.5 w-2.5',
    compactWidth: 5,
    fullWidth: 7,
  },
  {
    id: 'thick',
    label: 'Pincel grueso',
    dotClass: 'h-3.5 w-3.5',
    compactWidth: 9,
    fullWidth: 14,
  },
];

interface DoodleCanvasProps {
  readonly onChange: (blob: Blob | null) => void;
  readonly size?: 'compact' | 'fullscreen';
}

/**
 * Touch-friendly drawing pad for handwritten / doodle couple notes.
 */
export function DoodleCanvas({
  onChange,
  size = 'compact',
}: DoodleCanvasProps) {
  const [inkColor, setInkColor] = useState(INK_COLORS[1]);
  const [strokeSize, setStrokeSize] = useState<StrokeSize>('medium');
  const [hasStroke, setHasStroke] = useState(false);
  const [historyCount, setHistoryCount] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const historyRef = useRef<ImageData[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const rect = canvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
    }
  }, [size]);

  const getCoords = (
    e: React.PointerEvent<HTMLCanvasElement>,
    canvas: HTMLCanvasElement,
  ) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) {
      return;
    }
    historyRef.current = [
      ...historyRef.current.slice(-24),
      ctx.getImageData(0, 0, canvas.width, canvas.height),
    ];
    e.currentTarget.setPointerCapture(e.pointerId);
    const { x, y } = getCoords(e, canvas);
    const selectedStroke =
      STROKE_OPTIONS.find((opt) => opt.id === strokeSize) ?? STROKE_OPTIONS[1];
    ctx.strokeStyle = inkColor;
    ctx.lineWidth =
      size === 'fullscreen'
        ? selectedStroke.fullWidth
        : selectedStroke.compactWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    isDrawingRef.current = true;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) {
      return;
    }
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) {
      return;
    }
    const { x, y } = getCoords(e, canvas);
    ctx.lineTo(x, y);
    ctx.stroke();
    if (!hasStroke) {
      setHasStroke(true);
    }
  };

  const handlePointerUp = () => {
    if (!isDrawingRef.current) {
      return;
    }
    isDrawingRef.current = false;
    setHistoryCount(historyRef.current.length);
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    canvas.toBlob((blob) => {
      onChange(blob);
    }, 'image/png');
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const previous = historyRef.current.pop();
    if (!canvas || !ctx || !previous) {
      return;
    }
    ctx.putImageData(previous, 0, 0);
    const remaining = historyRef.current.length;
    setHistoryCount(remaining);
    if (remaining === 0) {
      setHasStroke(false);
      onChange(null);
      return;
    }
    canvas.toBlob((blob) => {
      onChange(blob);
    }, 'image/png');
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    historyRef.current = [];
    setHistoryCount(0);
    setHasStroke(false);
    onChange(null);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {STROKE_OPTIONS.map((opt) => {
            const active = strokeSize === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStrokeSize(opt.id)}
                aria-label={opt.label}
                className={`flex h-7 w-7 items-center justify-center rounded-full border transition-colors ${
                  active
                    ? 'border-white/50 bg-white/15'
                    : 'border-white/10 bg-black/25 opacity-70 hover:opacity-100'
                }`}
              >
                <span
                  className={`${opt.dotClass} rounded-full`}
                  style={{ backgroundColor: inkColor }}
                />
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          {INK_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => setInkColor(color)}
              aria-label={`Color ${color}`}
              className={`h-5 w-5 rounded-full border transition-transform ${
                inkColor === color
                  ? 'scale-115 border-white'
                  : 'border-white/20 opacity-70'
              }`}
              style={{ backgroundColor: color }}
            />
          ))}
          {historyCount > 0 && (
            <button
              type="button"
              onClick={handleUndo}
              className="ml-1 text-[11px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            >
              Deshacer
            </button>
          )}
          {hasStroke && (
            <button
              type="button"
              onClick={handleClear}
              className="text-[11px] text-rose-300 hover:text-rose-200"
            >
              Borrar
            </button>
          )}
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={size === 'fullscreen' ? 720 : 480}
        height={size === 'fullscreen' ? 960 : 240}
        data-no-pull-refresh="true"
        onTouchStart={(e) => e.stopPropagation()}
        onTouchMove={(e) => e.stopPropagation()}
        onTouchEnd={(e) => e.stopPropagation()}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`w-full touch-none select-none rounded-2xl border border-[var(--border-subtle)] bg-[#0C0C0F] ${
          size === 'fullscreen'
            ? 'h-[58dvh] min-h-[360px] max-h-[680px]'
            : 'h-36'
        }`}
      />
    </div>
  );
}
