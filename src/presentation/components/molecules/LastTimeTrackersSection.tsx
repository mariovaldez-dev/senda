'use client';

import { useState } from 'react';
import { calculateDaysTogether } from '@/application/couple-use-cases';
import type { CoupleTracker } from '@/domain/entities';
import type { CoupleWorkspaceActions } from '@/presentation/hooks/useCoupleWorkspace';
import { GlassCard } from '@/presentation/components/atoms/GlassCard';

interface LastTimeTrackersSectionProps {
  readonly trackers: readonly CoupleTracker[];
  readonly actions: CoupleWorkspaceActions;
}

/**
 * "Última vez que..." relationship milestone counters with 1-tap reset to today.
 */
export function LastTimeTrackersSection({
  trackers,
  actions,
}: LastTimeTrackersSectionProps) {
  const [title, setTitle] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const handleAdd = async () => {
    if (!title.trim() || isAdding) {
      return;
    }
    setIsAdding(true);
    try {
      await actions.addTracker(title.trim());
      setTitle('');
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold text-[var(--ink-primary)]">
        Última vez que...
      </p>

      <div className="flex gap-2">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ej. Última cita sin celular, Última escapada..."
          className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs outline-none"
        />
        <button
          type="button"
          disabled={!title.trim() || isAdding}
          onClick={() => void handleAdd()}
          className="shrink-0 rounded-full bg-[var(--cta-bg)] px-4 py-2 text-xs font-semibold text-[var(--cta-ink)] disabled:opacity-40"
        >
          Agregar
        </button>
      </div>

      {trackers.length > 0 ? (
        <GlassCard className="divide-y divide-[var(--border-subtle)] overflow-hidden">
          {trackers.map((tracker) => {
            const daysSince = calculateDaysTogether(tracker.lastEventAt);
            return (
              <div
                key={tracker.id}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[var(--ink-primary)]">
                    {tracker.title}
                  </p>
                  <p className="text-[11px] text-[var(--ink-secondary)] tabular-nums">
                    {daysSince === 0 ? 'Hoy' : `Hace ${daysSince} días`} ·{' '}
                    {tracker.lastEventAt}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void actions.resetTracker(tracker.id)}
                    className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1 text-[11px] font-medium text-[var(--ink-primary)] hover:border-white/25"
                  >
                    Hoy
                  </button>
                  <button
                    type="button"
                    onClick={() => void actions.deleteTracker(tracker.id)}
                    aria-label={`Eliminar ${tracker.title}`}
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-rose-500/25 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
                  >
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M3 6h18" />
                      <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                    </svg>
                  </button>
                </div>
              </div>
            );
          })}
        </GlassCard>
      ) : (
        <GlassCard className="p-4 text-center text-xs text-[var(--ink-secondary)]">
          Lleva la cuenta de cuándo fue su última cita, viaje o noche de pelis.
        </GlassCard>
      )}
    </div>
  );
}
