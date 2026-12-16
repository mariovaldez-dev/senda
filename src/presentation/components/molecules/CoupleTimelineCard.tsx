'use client';

import { calculateDaysTogether } from '@/application/couple-use-cases';
import type { RelationshipStatus } from '@/domain/entities';
import { GlassCard } from '@/presentation/components/atoms/GlassCard';

interface CoupleTimelineCardProps {
  readonly anniversaryDate: string;
  readonly relationshipStatus: RelationshipStatus;
}

const STAGE_LABELS: Record<RelationshipStatus, string> = {
  dating: 'Juntos desde',
  engaged: 'Comprometidos desde',
  married: 'Casados desde',
  living_together: 'Viviendo juntos desde',
};

function parseLocalDate(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) {
    return new Date();
  }
  return new Date(y, m - 1, d);
}

function getTimelineMetrics(anniversaryDate: string) {
  const start = parseLocalDate(anniversaryDate);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const totalDays = calculateDaysTogether(anniversaryDate);

  let yearsElapsed = today.getFullYear() - start.getFullYear();
  const candidateThisYear = new Date(
    today.getFullYear(),
    start.getMonth(),
    start.getDate(),
  );
  if (candidateThisYear > today) {
    yearsElapsed = Math.max(0, yearsElapsed - 1);
  }

  const cycleStart = new Date(
    start.getFullYear() + yearsElapsed,
    start.getMonth(),
    start.getDate(),
  );
  const cycleEnd = new Date(
    start.getFullYear() + yearsElapsed + 1,
    start.getMonth(),
    start.getDate(),
  );

  const msPerDay = 1000 * 60 * 60 * 24;
  const cycleTotalDays = Math.max(
    1,
    Math.round((cycleEnd.getTime() - cycleStart.getTime()) / msPerDay),
  );
  const cycleElapsedDays = Math.max(
    0,
    Math.round((today.getTime() - cycleStart.getTime()) / msPerDay),
  );
  const daysRemaining = Math.max(0, cycleTotalDays - cycleElapsedDays);
  const progressPct = Math.max(
    4,
    Math.min(100, Math.round((cycleElapsedDays / cycleTotalDays) * 100)),
  );

  const formatter = new Intl.DateTimeFormat('es-MX', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return {
    totalDays,
    nextYearNumber: yearsElapsed + 1,
    formattedStart: formatter.format(start),
    formattedCycleStart: formatter.format(cycleStart),
    daysRemaining,
    progressPct,
  };
}

/**
 * Clean iOS-style timeline progress card from relationship start toward next anniversary.
 */
export function CoupleTimelineCard({
  anniversaryDate,
  relationshipStatus,
}: CoupleTimelineCardProps) {
  const metrics = getTimelineMetrics(anniversaryDate);
  const stageLabel = STAGE_LABELS[relationshipStatus];
  const nextMilestoneLabel =
    metrics.nextYearNumber === 1
      ? '1er aniversario'
      : `${metrics.nextYearNumber}° aniversario`;

  return (
    <GlassCard className="space-y-4 p-5 text-left">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-[var(--ink-primary)]">
            {stageLabel} {metrics.formattedStart}
          </p>
          <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
            Rumbo a su {nextMilestoneLabel}
          </p>
        </div>
        <span className="shrink-0 text-base font-bold tracking-tight text-[var(--ink-primary)] tabular-nums">
          {metrics.totalDays} días
        </span>
      </div>

      {/* Progress Track */}
      <div className="relative h-2 w-full rounded-full bg-[var(--bg-elevated)]">
        <div
          className="h-full rounded-full bg-[#F2A388] transition-all duration-700"
          style={{ width: `${metrics.progressPct}%` }}
        />
        <span
          aria-hidden="true"
          className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white ring-2 ring-[#F2A388]"
          style={{ left: `${metrics.progressPct}%` }}
        />
      </div>

      <div className="flex items-center justify-between text-[11px] text-[var(--ink-secondary)] tabular-nums">
        <span>{metrics.formattedCycleStart}</span>
        <span className="font-medium text-[var(--ink-primary)]">
          Hoy · {metrics.progressPct}%
        </span>
        <span>En {metrics.daysRemaining} días</span>
      </div>
    </GlassCard>
  );
}
