'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { MediaImage } from '@/presentation/components/atoms/MediaImage';

export interface HeroSlide {
  readonly id: string;
  readonly badge: string;
  readonly title: string;
  readonly italicWord: string;
  readonly subtitle: string;
  readonly imageUrl?: string;
  readonly ctaLabel: string;
  readonly onAction: () => void;
}

interface HeroCarouselProps {
  readonly slides: readonly HeroSlide[];
}

/**
 * Swipeable & auto-advancing Hero Carousel inspired by the Obsidian Aura reference video.
 */
export function HeroCarousel({ slides }: HeroCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const pointerStartX = useRef<number | null>(null);

  const safeIndex = slides.length > 0 ? activeIndex % slides.length : 0;
  const current = slides[safeIndex];

  const goNext = useCallback(() => {
    if (slides.length <= 1) {
      return;
    }
    setActiveIndex((prev) => (prev + 1) % slides.length);
  }, [slides.length]);

  const goPrev = useCallback(() => {
    if (slides.length <= 1) {
      return;
    }
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  }, [slides.length]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isPaused || prefersReduced || slides.length <= 1) {
      return undefined;
    }
    const timer = window.setInterval(goNext, 5500);
    return () => window.clearInterval(timer);
  }, [goNext, isPaused, slides.length]);

  if (!current) {
    return null;
  }

  return (
    <div
      className="space-y-3"
      onPointerEnter={() => setIsPaused(true)}
      onPointerLeave={() => setIsPaused(false)}
    >
      <div
        onPointerDown={(e) => {
          pointerStartX.current = e.clientX;
          setIsPaused(true);
        }}
        onPointerUp={(e) => {
          if (pointerStartX.current !== null) {
            const deltaX = e.clientX - pointerStartX.current;
            if (deltaX < -40) {
              goNext();
            } else if (deltaX > 40) {
              goPrev();
            }
          }
          pointerStartX.current = null;
          setIsPaused(false);
        }}
        className="relative h-72 touch-pan-y select-none overflow-hidden rounded-[26px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
      >
        <div key={current.id} className="animate-backdrop-fade relative h-full w-full">
          {current.imageUrl ? (
            <MediaImage src={current.imageUrl} alt={current.title} />
          ) : (
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-br from-[var(--aura-primary)]/45 via-[var(--bg-surface)] to-[var(--aura-accent)]/30"
            />
          )}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(to top, rgba(0,0,0,0.96) 0%, rgba(0,0,0,0.82) 52%, rgba(0,0,0,0.32) 100%)',
            }}
          />

          <div className="animate-chapter-enter absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 p-5 text-center [text-shadow:0_2px_12px_rgba(0,0,0,0.8)]">
            <span className="rounded-full bg-black/55 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.16em] text-white/90 backdrop-blur-md">
              {current.badge}
            </span>
            <h2 className="text-2xl font-bold tracking-tight text-white">
              {current.title} {current.italicWord}
            </h2>
            <p className="line-clamp-2 text-xs text-white/85">{current.subtitle}</p>
            <button
              type="button"
              onClick={current.onAction}
              className="mt-1 rounded-full bg-white px-5 py-2 text-xs font-semibold text-black shadow-lg transition-transform active:scale-95"
            >
              {current.ctaLabel}
            </button>
          </div>
        </div>
      </div>

      {slides.length > 1 && (
        <div className="flex items-center justify-center gap-1.5">
          {slides.map((slide, idx) => {
            const isCurrent = idx === safeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Ver tarjeta ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  isCurrent
                    ? 'w-5 bg-[var(--ink-primary)]'
                    : 'w-1.5 bg-[var(--border-subtle)]'
                }`}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
