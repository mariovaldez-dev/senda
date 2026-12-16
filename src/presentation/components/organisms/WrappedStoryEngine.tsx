'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  buildWrappedRecap,
  type WrappedScope,
} from '@/application/couple-use-cases';
import type { CoupleWorkspaceSnapshot } from '@/domain/entities';
import { AuraMeshBackdrop } from '@/presentation/components/atoms/AuraMeshBackdrop';
import { GlassCard } from '@/presentation/components/atoms/GlassCard';
import { MediaImage } from '@/presentation/components/atoms/MediaImage';
import { PillButton } from '@/presentation/components/atoms/PillButton';
import { TrackPreviewPlayer } from '@/presentation/components/molecules/TrackPreviewPlayer';

const CHAPTER_COUNT = 5;
const AUTO_ADVANCE_MS = 6000;

interface CountUpProps {
  readonly target: number;
  readonly suffix?: string;
}

function CountUpNumber({ target, suffix = '' }: CountUpProps) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      const id = window.requestAnimationFrame(() => setValue(target));
      return () => window.cancelAnimationFrame(id);
    }

    let frameId = 0;
    const start = performance.now();
    const duration = 900;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [target]);

  return (
    <span className="tabular-nums">
      {value.toLocaleString('es-MX')}
      {suffix}
    </span>
  );
}

interface WrappedStoryEngineProps {
  readonly workspace: CoupleWorkspaceSnapshot;
  readonly initialChapter?: number;
  readonly initialScope?: WrappedScope;
  readonly onClose: () => void;
}

/**
 * Animated 390x844 Instagram-Stories Wrapped Engine (Monthly & Annual).
 */
export function WrappedStoryEngine({
  workspace,
  initialChapter = 0,
  initialScope,
  onClose,
}: WrappedStoryEngineProps) {
  const [nowDate] = useState(() => new Date());
  const [scope, setScope] = useState<WrappedScope>(
    initialScope ?? { kind: 'annual', year: nowDate.getFullYear() },
  );
  const recap = useMemo(
    () => buildWrappedRecap(workspace, scope),
    [scope, workspace],
  );
  const [chapter, setChapter] = useState(
    Math.max(0, Math.min(CHAPTER_COUNT - 1, initialChapter)),
  );
  const [isPaused, setIsPaused] = useState(false);
  const [selectedMonthIdx, setSelectedMonthIdx] = useState(
    recap.peakMonth.monthIndex,
  );
  const [focusedFanIdx, setFocusedFanIdx] = useState(0);
  const [sharedToast, setSharedToast] = useState(false);

  const goNext = useCallback(() => {
    setChapter((prev) => (prev < CHAPTER_COUNT - 1 ? prev + 1 : prev));
  }, []);

  const goPrev = useCallback(() => {
    setChapter((prev) => (prev > 0 ? prev - 1 : prev));
  }, []);

  // Auto-advance every 6 seconds (respects pause & reduced motion)
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isPaused || prefersReduced || chapter >= CHAPTER_COUNT - 1) {
      return undefined;
    }
    const timer = window.setTimeout(goNext, AUTO_ADVANCE_MS);
    return () => window.clearTimeout(timer);
  }, [chapter, goNext, isPaused]);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') {
        goNext();
      } else if (event.key === 'ArrowLeft') {
        goPrev();
      } else if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, onClose]);

  const activeMonth =
    recap.monthlyColors[selectedMonthIdx] ?? recap.peakMonth;

  const handleShareRecap = async () => {
    const summary = `Nuestro 2026 Wrapped (${workspace.space.spaceName}): ${recap.daysTogether} días juntos, ${recap.totalMemories} recuerdos y ${recap.totalNotes} notas.`;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(summary);
      setSharedToast(true);
      setTimeout(() => setSharedToast(false), 2200);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-0 sm:p-4">
      <div
        onPointerDown={() => setIsPaused(true)}
        onPointerUp={() => setIsPaused(false)}
        onPointerLeave={() => setIsPaused(false)}
        className="relative flex h-dvh w-full max-w-[390px] flex-col justify-between overflow-hidden bg-[var(--bg-canvas)] text-[var(--ink-primary)] sm:h-[844px] sm:max-h-[92dvh] sm:rounded-[40px] sm:border sm:border-white/15"
      >
        <AuraMeshBackdrop variant="fullscreen" />

        {/* Segmented Story Progress Bar */}
        <header className="relative z-20 space-y-3 px-4 pt-5">
          <div className="flex gap-1.5">
            {Array.from({ length: CHAPTER_COUNT }, (_, idx) => {
              const isPast = idx < chapter;
              const isCurrent = idx === chapter;
              return (
                <div
                  key={idx}
                  className="h-1 flex-1 overflow-hidden rounded-full bg-white/20"
                >
                  <div
                    className={`h-full rounded-full bg-white transition-all ${
                      isPast
                        ? 'w-full'
                        : isCurrent
                          ? 'w-full duration-[6000ms] ease-linear'
                          : 'w-0'
                    }`}
                  />
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 rounded-full border border-white/15 bg-black/40 p-0.5 text-[10px] backdrop-blur-md">
              <button
                type="button"
                onClick={() =>
                  setScope({ kind: 'monthly', year: nowDate.getFullYear(), month: nowDate.getMonth() })
                }
                className={`rounded-full px-2.5 py-1 font-medium transition-colors ${
                  scope.kind === 'monthly'
                    ? 'bg-white text-black font-semibold'
                    : 'text-white/75'
                }`}
              >
                Mes
              </button>
              <button
                type="button"
                onClick={() =>
                  setScope({ kind: 'annual', year: nowDate.getFullYear() })
                }
                className={`rounded-full px-2.5 py-1 font-medium transition-colors ${
                  scope.kind === 'annual'
                    ? 'bg-white text-black font-semibold'
                    : 'text-white/75'
                }`}
              >
                Año
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar Wrapped"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/40 text-xs text-white backdrop-blur-md"
            >
              ✕
            </button>
          </div>
        </header>

        {/* Tap Zones (Left = Prev, Right = Next) */}
        <div className="pointer-events-none absolute inset-y-20 inset-x-0 z-10 flex">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Capítulo anterior"
            className="pointer-events-auto h-full w-1/3 cursor-pointer opacity-0"
          />
          <div className="h-full w-1/3" />
          <button
            type="button"
            onClick={goNext}
            aria-label="Siguiente capítulo"
            className="pointer-events-auto h-full w-1/3 cursor-pointer opacity-0"
          />
        </div>

        {/* Chapter Content */}
        <div className="relative z-20 flex flex-1 flex-col justify-center px-6 py-4">
          {chapter === 0 && (
            <div key="cap-0" className="animate-chapter-enter space-y-5 text-center">
              <span className="inline-block rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-3.5 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--aura-accent)]">
                DESDE {workspace.space.anniversaryDate} ·{' '}
                <CountUpNumber target={recap.daysTogether} suffix=" DÍAS" />
              </span>

              <h2 className="font-display text-4xl font-semibold tracking-tight">
                {scope.kind === 'monthly' ? (
                  <>
                    Resumen de <em className="font-normal italic">{recap.scopeTitle.split(' ')[0]}</em>
                  </>
                ) : (
                  <>
                    Nuestro {nowDate.getFullYear()}{' '}
                    <em className="font-normal italic">Recap</em>
                  </>
                )}
              </h2>
              <p className="text-sm text-[var(--ink-secondary)]">
                {scope.kind === 'monthly'
                  ? `Lo que vivieron este mes en ${workspace.space.spaceName}.`
                  : `Los mejores recuerdos de cada mes para ${workspace.space.spaceName}.`}
              </p>

              {workspace.space.coverPhotoUrl && (
                <div className="relative mx-auto h-64 w-56 overflow-hidden rounded-[24px] border border-white/15 shadow-2xl">
                  <MediaImage
                    src={workspace.space.coverPhotoUrl}
                    alt={workspace.space.spaceName}
                  />
                </div>
              )}

              <div className="pt-2">
                <PillButton fullWidth onClick={goNext}>
                  Empezar nuestro recap
                </PillButton>
              </div>
            </div>
          )}

          {chapter === 1 && (
            <div key="cap-1" className="animate-chapter-enter space-y-5 text-center">
              <div className="space-y-1">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--ink-secondary)]">
                  CAPÍTULO 02 — ESTADOS DE ÁNIMO
                </p>
                <h2 className="font-display text-3xl font-semibold">
                  Nuestro año en <em className="font-normal italic">color</em>
                </h2>
              </div>

              {/* 12-Month Interactive Color Ring */}
              <div className="relative mx-auto flex h-60 w-60 items-center justify-center">
                <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90">
                  {recap.monthlyColors.map((month, idx) => {
                    const radius = 78;
                    const circumference = 2 * Math.PI * radius;
                    const segmentLength = circumference / 12;
                    const gap = 5;
                    const isSelected = idx === selectedMonthIdx;

                    return (
                      <circle
                        key={month.monthShort}
                        cx="100"
                        cy="100"
                        r={radius}
                        fill="transparent"
                        stroke={month.color}
                        strokeWidth={isSelected ? 20 : 14}
                        strokeDasharray={`${segmentLength - gap} ${circumference}`}
                        strokeDashoffset={-idx * segmentLength}
                        strokeLinecap="round"
                        onClick={() => setSelectedMonthIdx(idx)}
                        className="cursor-pointer transition-all duration-300"
                      />
                    );
                  })}
                </svg>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-8">
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--aura-accent)]">
                    {activeMonth.monthName}
                  </p>
                  <p className="text-2xl font-bold tabular-nums">
                    {activeMonth.memoryCount}
                  </p>
                  <p className="truncate text-[11px] text-[var(--ink-secondary)]">
                    {activeMonth.highlight}
                  </p>
                </div>
              </div>

              <GlassCard className="p-3.5 text-xs text-[var(--ink-secondary)]">
                Toca cualquier segmento del anillo para explorar el mood de cada mes.
              </GlassCard>
            </div>
          )}

          {chapter === 2 && (
            <div key="cap-2" className="animate-chapter-enter space-y-5">
              <div className="space-y-1 text-center">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--ink-secondary)]">
                  CAPÍTULO 03 — ESTADÍSTICAS
                </p>
                <h2 className="font-display text-3xl font-semibold">
                  Un año en <em className="font-normal italic">números</em>
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <GlassCard className="p-4">
                  <p className="font-mono text-3xl font-bold">
                    <CountUpNumber target={recap.totalMemories} />
                  </p>
                  <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                    Recuerdos guardados
                  </p>
                </GlassCard>
                <GlassCard className="p-4">
                  <p className="font-mono text-3xl font-bold">
                    <CountUpNumber target={recap.totalNotes} />
                  </p>
                  <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                    Notas de amor
                  </p>
                </GlassCard>
                <GlassCard className="p-4">
                  <p className="font-mono text-3xl font-bold">
                    <CountUpNumber target={recap.estimatedKm} suffix=" km" />
                  </p>
                  <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                    Recorridos juntos
                  </p>
                </GlassCard>
                <GlassCard className="p-4">
                  <p className="font-mono text-3xl font-bold">
                    <CountUpNumber target={workspace.space.streakDays} />
                  </p>
                  <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                    Días de racha
                  </p>
                </GlassCard>
              </div>

              {recap.featuredPrompt && (
                <GlassCard className="space-y-1.5 p-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--aura-accent)]">
                    LO QUE NOS DIJIMOS
                  </p>
                  <p className="text-xs font-semibold">
                    {recap.featuredPrompt.question}
                  </p>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    “{recap.featuredPrompt.partnerAnswer}”
                  </p>
                </GlassCard>
              )}
            </div>
          )}

          {chapter === 3 && (
            <div key="cap-3" className="animate-chapter-enter space-y-5">
              <div className="space-y-1 text-center">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--ink-secondary)]">
                  CAPÍTULO 04 — SHARED MEMORIES
                </p>
                <h2 className="font-display text-3xl font-semibold">
                  Momentos en <em className="font-normal italic">abanico</em>
                </h2>
              </div>

              {/* Fanned Memory Deck */}
              <div className="relative mx-auto flex h-64 w-full items-center justify-center">
                {recap.favoriteMemories.map((memory, idx) => {
                  const rotations = [-10, -3, 4, 10];
                  const offsets = [-36, -12, 12, 36];
                  const isFocused = idx === focusedFanIdx;

                  return (
                    <button
                      key={memory.id}
                      type="button"
                      onClick={() => setFocusedFanIdx(idx)}
                      style={{
                        transform: isFocused
                          ? 'translateX(0) rotate(0deg) scale(1.06)'
                          : `translateX(${offsets[idx] ?? 0}px) rotate(${rotations[idx] ?? 0}deg)`,
                        zIndex: isFocused ? 20 : idx + 1,
                      }}
                      className="absolute h-52 w-40 overflow-hidden rounded-[20px] border border-white/20 shadow-2xl transition-all duration-300"
                    >
                      <MediaImage src={memory.photoUrl} alt={memory.title} />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
                      <p className="absolute inset-x-2.5 bottom-2.5 truncate text-left text-[11px] font-semibold text-white">
                        {memory.title}
                      </p>
                    </button>
                  );
                })}
              </div>

              <GlassCard className="p-4 text-center">
                <p className="text-xs font-semibold">
                  {recap.favoriteMemories[focusedFanIdx]?.title}
                </p>
                <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                  {recap.favoriteMemories[focusedFanIdx]?.story}
                </p>
              </GlassCard>
            </div>
          )}

          {chapter === 4 && (
            <div key="cap-4" className="animate-chapter-enter space-y-5">
              <div className="space-y-1 text-center">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--ink-secondary)]">
                  CAPÍTULO 05 — BANDA SONORA Y LUGARES
                </p>
                <h2 className="font-display text-3xl font-semibold">
                  Lugares que <em className="font-normal italic">elegimos</em>
                </h2>
              </div>

              <div className="flex flex-wrap justify-center gap-2">
                {recap.topPlaces.map((place) => (
                  <span
                    key={place}
                    className="rounded-full border border-white/15 bg-[var(--bg-surface)]/80 px-3.5 py-1.5 text-xs font-medium backdrop-blur-md"
                  >
                    📍 {place}
                  </span>
                ))}
              </div>

              {recap.topTrack && (
                <TrackPreviewPlayer
                  track={recap.topTrack}
                  preferredApp={workspace.profile.preferredMusicApp}
                />
              )}

              <div className="flex flex-col gap-2.5 pt-2">
                <PillButton fullWidth onClick={() => void handleShareRecap()}>
                  {sharedToast ? 'Resumen copiado ✓' : 'Compartir nuestro Wrapped'}
                </PillButton>
                <PillButton fullWidth variant="glass" onClick={onClose}>
                  Volver al Inicio
                </PillButton>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
