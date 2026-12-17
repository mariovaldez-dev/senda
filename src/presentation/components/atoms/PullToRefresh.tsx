'use client';

import { type ReactNode, useRef, useState } from 'react';
import { Spinner } from '@/presentation/components/atoms/Spinner';

interface PullToRefreshProps {
  readonly onRefresh: () => Promise<void>;
  readonly children: ReactNode;
}

const PULL_THRESHOLD = 56;
const MAX_PULL = 88;

/**
 * Touch pull-to-refresh wrapper for mobile web & standalone PWA mode.
 */
export function PullToRefresh({ onRefresh, children }: PullToRefreshProps) {
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const startYRef = useRef<number | null>(null);
  const isPullingRef = useRef(false);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (
      e.target instanceof Element &&
      e.target.closest('canvas, [data-no-pull-refresh="true"]')
    ) {
      startYRef.current = null;
      return;
    }
    if (isRefreshing || window.scrollY > 2) {
      startYRef.current = null;
      return;
    }
    startYRef.current = e.touches[0]?.clientY ?? null;
    isPullingRef.current = false;
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (isRefreshing || startYRef.current === null) {
      return;
    }
    if (window.scrollY > 2) {
      startYRef.current = null;
      setPullDistance(0);
      return;
    }
    const currentY = e.touches[0]?.clientY ?? startYRef.current;
    const deltaY = currentY - startYRef.current;
    if (deltaY > 6) {
      isPullingRef.current = true;
      const damped = Math.min(MAX_PULL, deltaY * 0.45);
      setPullDistance(damped);
    } else {
      setPullDistance(0);
    }
  };

  const handleTouchEnd = async () => {
    if (isRefreshing || !isPullingRef.current) {
      startYRef.current = null;
      setPullDistance(0);
      return;
    }

    const shouldRefresh = pullDistance >= PULL_THRESHOLD;
    startYRef.current = null;
    isPullingRef.current = false;

    if (!shouldRefresh) {
      setPullDistance(0);
      return;
    }

    setIsRefreshing(true);
    setPullDistance(48);
    try {
      await onRefresh();
    } finally {
      setIsRefreshing(false);
      setPullDistance(0);
    }
  };

  const isReady = pullDistance >= PULL_THRESHOLD;
  const indicatorVisible = pullDistance > 8 || isRefreshing;

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={() => void handleTouchEnd()}
      className="relative overscroll-y-contain"
    >
      {/* Floating Pull Indicator */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-3 z-40 flex justify-center transition-all duration-200"
        style={{
          opacity: indicatorVisible ? 1 : 0,
          transform: `translateY(${Math.max(0, pullDistance - 24)}px)`,
        }}
      >
        <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[var(--bg-surface)]/95 px-3.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] shadow-lg backdrop-blur-xl">
          {isRefreshing ? (
            <>
              <Spinner />
              <span>Actualizando...</span>
            </>
          ) : (
            <>
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={`transition-transform duration-200 ${
                  isReady ? 'rotate-180 text-[#F2A388]' : 'text-[var(--ink-secondary)]'
                }`}
                aria-hidden="true"
              >
                <path d="M12 5v14" />
                <path d="m19 12-7 7-7-7" />
              </svg>
              <span>
                {isReady ? 'Suelta para actualizar' : 'Desliza para actualizar'}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Content shift */}
      <div
        className="transition-transform duration-200 ease-out"
        style={{
          transform:
            pullDistance > 0 ? `translateY(${pullDistance}px)` : undefined,
        }}
      >
        {children}
      </div>
    </div>
  );
}
