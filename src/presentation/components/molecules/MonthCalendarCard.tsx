'use client';

import { useMemo, useState } from 'react';
import type { ImportantDate, Memory, WishCapsule } from '@/domain/entities';
import { GlassCard } from '@/presentation/components/atoms/GlassCard';

interface MonthCalendarCardProps {
  readonly memories: readonly Memory[];
  readonly importantDates: readonly ImportantDate[];
  readonly wishCapsules: readonly WishCapsule[];
}

const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

/**
 * Interactive monthly couple calendar highlighting memories, dates, and capsules.
 */
export function MonthCalendarCard({
  memories,
  importantDates,
  wishCapsules,
}: MonthCalendarCardProps) {
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDayIso, setSelectedDayIso] = useState<string | null>(null);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;

  const monthTitle = new Intl.DateTimeFormat('es-MX', {
    month: 'long',
    year: 'numeric',
  }).format(cursor);

  const eventsByDate = useMemo(() => {
    const map = new Map<
      string,
      {
        readonly memories: Memory[];
        readonly dates: ImportantDate[];
        readonly capsules: WishCapsule[];
      }
    >();

    const ensure = (iso: string) => {
      let entry = map.get(iso);
      if (!entry) {
        entry = { memories: [], dates: [], capsules: [] };
        map.set(iso, entry);
      }
      return entry;
    };

    for (const m of memories) {
      ensure(m.memoryDate).memories.push(m);
    }
    for (const d of importantDates) {
      ensure(d.targetDate).dates.push(d);
    }
    for (const w of wishCapsules) {
      ensure(w.unlockDate).capsules.push(w);
    }

    return map;
  }, [importantDates, memories, wishCapsules]);

  const selectedEvents = selectedDayIso ? eventsByDate.get(selectedDayIso) : null;

  return (
    <GlassCard className="space-y-3.5 p-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold capitalize text-[var(--ink-primary)]">
          {monthTitle}
        </p>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setSelectedDayIso(null);
              setCursor(new Date(year, month - 1, 1));
            }}
            aria-label="Mes anterior"
            className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--bg-elevated)] text-xs text-[var(--ink-secondary)] hover:text-white"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedDayIso(null);
              setCursor(new Date(year, month + 1, 1));
            }}
            aria-label="Mes siguiente"
            className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--bg-elevated)] text-xs text-[var(--ink-secondary)] hover:text-white"
          >
            ›
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-medium text-[var(--ink-muted)]">
        {WEEKDAYS.map((day, idx) => (
          <span key={`${day}-${idx}`}>{day}</span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-xs">
        {Array.from({ length: firstWeekday }).map((_, idx) => (
          <span key={`empty-${idx}`} />
        ))}
        {Array.from({ length: daysInMonth }).map((_, idx) => {
          const dayNum = idx + 1;
          const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
          const info = eventsByDate.get(iso);
          const isSelected = selectedDayIso === iso;
          const hasAny = Boolean(
            info &&
              (info.memories.length > 0 ||
                info.dates.length > 0 ||
                info.capsules.length > 0),
          );

          return (
            <button
              key={iso}
              type="button"
              onClick={() => setSelectedDayIso(isSelected ? null : iso)}
              className={`flex flex-col items-center justify-center rounded-xl py-1.5 transition-colors ${
                isSelected
                  ? 'bg-[var(--cta-bg)] font-bold text-[var(--cta-ink)]'
                  : hasAny
                    ? 'bg-[var(--bg-elevated)] text-[var(--ink-primary)]'
                    : 'text-[var(--ink-secondary)] hover:bg-white/[0.04]'
              }`}
            >
              <span className="tabular-nums">{dayNum}</span>
              <span className="mt-0.5 flex h-1.5 items-center gap-0.5">
                {info && info.memories.length > 0 && (
                  <span className="h-1 w-1 rounded-full bg-[#F2A388]" />
                )}
                {info && info.dates.length > 0 && (
                  <span className="h-1 w-1 rounded-full bg-[#C4B5FD]" />
                )}
                {info && info.capsules.length > 0 && (
                  <span className="h-1 w-1 rounded-full bg-[#93C5FD]" />
                )}
              </span>
            </button>
          );
        })}
      </div>

      {selectedDayIso && (
        <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-3 text-xs">
          <p className="text-[11px] font-medium text-[var(--ink-secondary)]">
            {selectedDayIso}
          </p>
          {!selectedEvents ? (
            <p className="text-[var(--ink-muted)]">Sin eventos en este día.</p>
          ) : (
            <div className="space-y-1">
              {selectedEvents.memories.map((m) => (
                <p key={m.id} className="text-[#F2A388]">
                  Recuerdo: {m.title}
                </p>
              ))}
              {selectedEvents.dates.map((d) => (
                <p key={d.id} className="text-[#C4B5FD]">
                  Fecha: {d.title}
                </p>
              ))}
              {selectedEvents.capsules.map((c) => (
                <p key={c.id} className="text-[#93C5FD]">
                  Cápsula: de {c.authorName}
                </p>
              ))}
            </div>
          )}
        </div>
      )}
    </GlassCard>
  );
}
