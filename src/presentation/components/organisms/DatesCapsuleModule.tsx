'use client';

import { useMemo, useState } from 'react';
import { calculateCountdownDays } from '@/application/couple-use-cases';
import type {
  CoupleWorkspaceSnapshot,
  ImportantDate,
  ImportantDateCategory,
} from '@/domain/entities';
import type { CoupleWorkspaceActions } from '@/presentation/hooks/useCoupleWorkspace';
import { BottomSheet } from '@/presentation/components/atoms/BottomSheet';
import {
  CustomSelect,
  type CustomSelectOption,
} from '@/presentation/components/atoms/CustomSelect';
import { GlassCard } from '@/presentation/components/atoms/GlassCard';
import { MediaImage } from '@/presentation/components/atoms/MediaImage';
import { PillButton } from '@/presentation/components/atoms/PillButton';
import { Spinner } from '@/presentation/components/atoms/Spinner';
import { CoupleCouponsSection } from '@/presentation/components/molecules/CoupleCouponsSection';
import { CouplePlansSection } from '@/presentation/components/molecules/CouplePlansSection';
import { LastTimeTrackersSection } from '@/presentation/components/molecules/LastTimeTrackersSection';
import { MonthCalendarCard } from '@/presentation/components/molecules/MonthCalendarCard';
import { WishCapsulesSection } from '@/presentation/components/molecules/WishCapsulesSection';

const DATE_CATEGORY_OPTIONS: readonly CustomSelectOption[] = [
  { value: 'date', label: 'Cita especial' },
  { value: 'trip', label: 'Viaje' },
  { value: 'anniversary', label: 'Aniversario' },
  { value: 'birthday', label: 'Cumpleaños' },
  { value: 'special', label: 'Otro hito' },
];

export type DatesSectionTab =
  | 'hub'
  | 'dates'
  | 'calendar'
  | 'plans'
  | 'capsules'
  | 'trackers'
  | 'coupons';

interface DatesCapsuleModuleProps {
  readonly workspace: CoupleWorkspaceSnapshot;
  readonly actions: CoupleWorkspaceActions;
  readonly initialTab?: DatesSectionTab;
}

/**
 * Dates, Calendar, Plans, Capsules & Trackers Hub + focused submodules.
 */
export function DatesCapsuleModule({
  workspace,
  actions,
  initialTab = 'hub',
}: DatesCapsuleModuleProps) {
  const [sectionTab, setSectionTab] = useState<DatesSectionTab>(initialTab);
  const [showActionSheet, setShowActionSheet] = useState(false);
  const [showDateSheet, setShowDateSheet] = useState(false);
  const [showGiftSheet, setShowGiftSheet] = useState(false);
  const [selectedDate, setSelectedDate] = useState<ImportantDate | null>(null);

  // New important date
  const [dateTitle, setDateTitle] = useState('');
  const [targetDate, setTargetDate] = useState('2027-02-14');
  const [dateCategory, setDateCategory] =
    useState<ImportantDateCategory>('date');
  const [isSavingDate, setIsSavingDate] = useState(false);

  // New gift idea
  const [giftTitle, setGiftTitle] = useState('');
  const [isSecretGift, setIsSecretGift] = useState(true);
  const [isSavingGift, setIsSavingGift] = useState(false);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2400);
  };

  const sortedDates = useMemo(
    () =>
      [...workspace.importantDates].sort(
        (a, b) =>
          calculateCountdownDays(a.targetDate) -
          calculateCountdownDays(b.targetDate),
      ),
    [workspace.importantDates],
  );

  const heroDate = sortedDates[0];
  const heroPhotoUrl =
    heroDate?.photoUrl ??
    workspace.space.coverPhotoUrl ??
    '/images/dates-hero.jpg';
  const heroGift = workspace.giftIdeas[0];

  const handleAddDate = async () => {
    if (!dateTitle.trim() || !targetDate || isSavingDate) {
      return;
    }
    setIsSavingDate(true);
    try {
      await actions.addImportantDate({
        title: dateTitle.trim(),
        targetDate,
        category: dateCategory,
      });
      setDateTitle('');
      setShowDateSheet(false);
      showToast('✓ Fecha agregada');
    } finally {
      setIsSavingDate(false);
    }
  };

  const handleAddGift = async () => {
    if (!giftTitle.trim() || isSavingGift) {
      return;
    }
    setIsSavingGift(true);
    try {
      await actions.addGiftIdea({
        importantDateId: heroDate?.id,
        title: giftTitle.trim(),
        isSecret: isSecretGift,
      });
      setGiftTitle('');
      setShowGiftSheet(false);
      showToast('✓ Idea de regalo guardada');
    } finally {
      setIsSavingGift(false);
    }
  };

  const pendingPlansCount = (workspace.plans ?? []).filter(
    (p) => !p.isCompleted,
  ).length;
  const trackersCount = (workspace.trackers ?? []).length;
  const availableCouponsCount = (workspace.coupons ?? []).filter(
    (c) => !c.redeemedAt,
  ).length;

  return (
    <section className="animate-chapter-enter space-y-5">
      {sectionTab === 'hub' ? (
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Fechas</h2>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Su agenda compartida, planes y cápsulas
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowActionSheet(true)}
            aria-label="Agregar fecha o regalo"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--cta-bg)] text-lg font-semibold text-[var(--cta-ink)] shadow-lg transition-transform active:scale-95"
          >
            +
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSectionTab('hub')}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-sm text-[var(--ink-primary)]"
              aria-label="Volver a Fechas"
            >
              ‹
            </button>
            <h2 className="truncate text-2xl font-bold tracking-tight">
              {sectionTab === 'dates'
                ? 'Fechas y Regalos'
                : sectionTab === 'calendar'
                  ? 'Calendario'
                  : sectionTab === 'plans'
                    ? 'Planes y Ruleta'
                    : sectionTab === 'capsules'
                      ? 'Cápsulas del Tiempo'
                      : sectionTab === 'coupons'
                        ? 'Cuponera'
                        : 'Última vez que...'}
            </h2>
          </div>

          {sectionTab === 'dates' && (
            <button
              type="button"
              onClick={() => setShowActionSheet(true)}
              aria-label="Agregar fecha o regalo"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--cta-bg)] text-lg font-semibold text-[var(--cta-ink)] shadow-lg transition-transform active:scale-95"
            >
              +
            </button>
          )}
        </div>
      )}

      {/* HUB VIEW */}
      {sectionTab === 'hub' && (
        <div className="space-y-3">
          {/* Featured Card: Fechas y Regalos */}
          <button
            type="button"
            onClick={() => setSectionTab('dates')}
            className="flex w-full items-center justify-between gap-4 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left transition-transform active:scale-[0.99]"
          >
            <div className="min-w-0 space-y-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F2A388]/15 text-[#F2A388]">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M20 12v10H4V12" />
                  <path d="M2 7h20v5H2z" />
                  <path d="M12 22V7" />
                  <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" />
                  <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
                </svg>
              </span>
              <div>
                <p className="text-base font-semibold text-[var(--ink-primary)]">
                  Fechas y Regalos
                </p>
                <p className="mt-0.5 truncate text-xs text-[var(--ink-secondary)]">
                  {heroDate
                    ? `${heroDate.title} · D-${calculateCountdownDays(heroDate.targetDate)}`
                    : `${workspace.importantDates.length} fechas · ${workspace.giftIdeas.length} regalos`}
                </p>
              </div>
            </div>
            <span className="shrink-0 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1 text-[11px] font-medium text-[var(--ink-secondary)]">
              {workspace.importantDates.length}
            </span>
          </button>

          {/* 2x2 Grid of Submodules */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setSectionTab('calendar')}
              className="flex flex-col justify-between rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left transition-transform active:scale-[0.98]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#93C5FD]/15 text-[#93C5FD]">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="3" y="5" width="18" height="16" rx="3" />
                  <path d="M16 3v4M8 3v4M3 10h18" />
                </svg>
              </span>
              <div className="mt-4">
                <p className="text-sm font-semibold text-[var(--ink-primary)]">
                  Calendario
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
                  Vista del mes juntos
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSectionTab('plans')}
              className="flex flex-col justify-between rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left transition-transform active:scale-[0.98]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#C4B5FD]/15 text-[#C4B5FD]">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3 3" />
                </svg>
              </span>
              <div className="mt-4">
                <p className="text-sm font-semibold text-[var(--ink-primary)]">
                  Planes y Ruleta
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
                  {pendingPlansCount} por cumplir
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSectionTab('capsules')}
              className="flex flex-col justify-between rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left transition-transform active:scale-[0.98]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FDE68A]/15 text-[#FDE68A]">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="3" y="11" width="18" height="11" rx="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              </span>
              <div className="mt-4">
                <p className="text-sm font-semibold text-[var(--ink-primary)]">
                  Cápsulas
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
                  {workspace.wishCapsules.length} deseos sellados
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSectionTab('trackers')}
              className="flex flex-col justify-between rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left transition-transform active:scale-[0.98]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-300">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
              </span>
              <div className="mt-4">
                <p className="text-sm font-semibold text-[var(--ink-primary)]">
                  Última vez que...
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
                  {trackersCount} contadores
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSectionTab('coupons')}
              className="col-span-2 flex items-center justify-between gap-3 rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left transition-transform active:scale-[0.98]"
            >
              <div className="flex items-center gap-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-400/15 text-rose-300">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
                    <path d="M13 5v2M13 17v2M13 11v2" />
                  </svg>
                </span>
                <div>
                  <p className="text-sm font-semibold text-[var(--ink-primary)]">
                    Cuponera en pareja
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
                    {availableCouponsCount === 0
                      ? 'Crea vales canjeables'
                      : `${availableCouponsCount} ${availableCouponsCount === 1 ? 'vale disponible' : 'vales disponibles'}`}
                  </p>
                </div>
              </div>
              <span className="text-sm text-[var(--ink-muted)]">›</span>
            </button>
          </div>
        </div>
      )}

      {sectionTab === 'calendar' && (
        <MonthCalendarCard
          memories={workspace.memories}
          importantDates={workspace.importantDates}
          wishCapsules={workspace.wishCapsules}
        />
      )}

      {sectionTab === 'capsules' && (
        <WishCapsulesSection
          wishes={workspace.wishCapsules}
          actions={actions}
        />
      )}

      {sectionTab === 'plans' && (
        <CouplePlansSection
          coupleSpaceId={workspace.space.id}
          plans={workspace.plans ?? []}
          actions={actions}
        />
      )}

      {sectionTab === 'trackers' && (
        <LastTimeTrackersSection
          trackers={workspace.trackers ?? []}
          actions={actions}
        />
      )}

      {sectionTab === 'coupons' && (
        <CoupleCouponsSection
          coupons={workspace.coupons ?? []}
          currentUserId={workspace.profile.id}
          actions={actions}
        />
      )}

      {sectionTab === 'dates' && (
        <>

      {toastMessage && (
        <div className="animate-chapter-enter rounded-full border border-emerald-500/30 bg-emerald-500/15 px-4 py-2 text-center text-xs font-medium text-emerald-300">
          {toastMessage}
        </div>
      )}

      {heroDate && (
        <button
          type="button"
          onClick={() => setShowGiftSheet(true)}
          className="relative block h-64 w-full overflow-hidden rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-left transition-transform active:scale-[0.99]"
        >
          {heroPhotoUrl ? (
            <MediaImage src={heroPhotoUrl} alt={heroDate.title} />
          ) : (
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-br from-[var(--aura-primary)]/40 via-[var(--bg-surface)] to-[var(--aura-accent)]/30"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/30 to-black/20" />

          <div className="absolute inset-x-0 top-3.5 flex items-center justify-between px-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-md">
              <svg
                width="11"
                height="11"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#F2A388"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="11" width="18" height="11" rx="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              Modo Sorpresa
            </span>
            <span className="rounded-full bg-black/60 px-3 py-1 text-xs font-semibold tabular-nums text-white backdrop-blur-md">
              D - {calculateCountdownDays(heroDate.targetDate)}
            </span>
          </div>

          <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-[#F2A388]">
                {heroDate.title} · {heroDate.targetDate}
              </p>
              <p className="mt-0.5 truncate text-base font-semibold text-white">
                {heroGift
                  ? `Idea de regalo · ${heroGift.title}`
                  : 'Agrega una idea de regalo secreta'}
              </p>
            </div>
            <span className="shrink-0 text-white/80" aria-hidden="true">
              →
            </span>
          </div>
        </button>
      )}

      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
            PRÓXIMAS FECHAS
          </p>
          <button
            type="button"
            onClick={() => setShowDateSheet(true)}
            className="text-xs font-semibold text-[var(--aura-accent)]"
          >
            + Fecha
          </button>
        </div>

        {sortedDates.slice(1).length > 0 ? (
          <GlassCard className="divide-y divide-[var(--border-subtle)] overflow-hidden">
            {sortedDates.slice(1).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedDate(item)}
                className="flex w-full items-center justify-between px-4 py-3.5 text-left transition-colors hover:bg-white/[0.03] active:bg-white/[0.05]"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--bg-elevated)] text-[var(--aura-accent)]">
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="3" y="5" width="18" height="16" rx="3" />
                      <path d="M16 3v4M8 3v4M3 10h18" />
                    </svg>
                  </span>
                  <div>
                    <p className="text-sm font-medium text-[var(--ink-primary)]">
                      {item.title} · D - {calculateCountdownDays(item.targetDate)}
                    </p>
                    <p className="text-[11px] text-[var(--ink-secondary)]">
                      {item.targetDate}
                    </p>
                  </div>
                </div>
                <span className="text-sm text-[var(--ink-muted)]" aria-hidden="true">
                  ›
                </span>
              </button>
            ))}
          </GlassCard>
        ) : (
          <GlassCard className="flex items-center justify-between p-4">
            <div>
              <p className="text-sm font-semibold">Agrega otra fecha especial</p>
              <p className="text-xs text-[var(--ink-secondary)]">
                Un viaje, cena o cumpleaños próximo.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowDateSheet(true)}
              className="rounded-full bg-[var(--cta-bg)] px-3.5 py-1.5 text-xs font-semibold text-[var(--cta-ink)]"
            >
              + Agregar
            </button>
          </GlassCard>
        )}
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--ink-secondary)]">
            IDEAS DE REGALO ({workspace.giftIdeas.length})
          </p>
          <button
            type="button"
            onClick={() => setShowGiftSheet(true)}
            className="text-xs font-semibold text-[var(--aura-accent)]"
          >
            + Idea
          </button>
        </div>

        {workspace.giftIdeas.length > 0 ? (
          <div className="space-y-2">
            {workspace.giftIdeas.map((gift) => (
              <GlassCard
                key={gift.id}
                className="flex items-center justify-between p-4"
              >
                <div className="min-w-0 flex-1 pr-3">
                  <p className="truncate text-sm font-semibold">{gift.title}</p>
                  {gift.notes && (
                    <p className="truncate text-xs text-[var(--ink-secondary)]">
                      {gift.notes}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[10px] text-[var(--ink-secondary)]">
                    {gift.isSecret ? 'Sorpresa · Privada' : 'Compartida'}
                  </span>
                  <button
                    type="button"
                    onClick={() => void actions.deleteGiftIdea(gift.id)}
                    aria-label={`Eliminar ${gift.title}`}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-rose-500/25 bg-rose-500/10 text-rose-300 transition-colors hover:bg-rose-500/20"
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
              </GlassCard>
            ))}
          </div>
        ) : (
          <GlassCard className="p-4 text-center text-xs text-[var(--ink-secondary)]">
            Guarda ideas de regalo secretas para sorprender a tu pareja.
          </GlassCard>
        )}
      </div>
        </>
      )}

      <BottomSheet
        isOpen={showActionSheet}
        title="Agregar hito o regalo"
        onClose={() => setShowActionSheet(false)}
      >
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => {
              setShowActionSheet(false);
              setShowDateSheet(true);
            }}
            className="flex w-full items-center justify-between rounded-2xl bg-[var(--bg-elevated)] px-4 py-3.5 text-left text-sm font-medium transition-transform active:scale-[0.98]"
          >
            <span>Nueva fecha especial</span>
            <span className="text-xs text-[var(--ink-muted)]">›</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowActionSheet(false);
              setShowGiftSheet(true);
            }}
            className="flex w-full items-center justify-between rounded-2xl bg-[var(--bg-elevated)] px-4 py-3.5 text-left text-sm font-medium transition-transform active:scale-[0.98]"
          >
            <span>Nueva idea de regalo</span>
            <span className="text-xs text-[var(--ink-muted)]">›</span>
          </button>
        </div>
      </BottomSheet>

      <BottomSheet
        isOpen={showDateSheet}
        title="Nueva fecha especial"
        size="form"
        onClose={() => setShowDateSheet(false)}
      >
        <div className="space-y-3.5">
          <input
            type="text"
            value={dateTitle}
            onChange={(e) => setDateTitle(e.target.value)}
            placeholder="Título (ej. Viaje a Oaxaca, Cena...) *"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-3 text-sm outline-none"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              aria-label="Fecha del evento"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm outline-none"
            />
            <CustomSelect
              value={dateCategory}
              options={DATE_CATEGORY_OPTIONS}
              onChange={(val) => setDateCategory(val as ImportantDateCategory)}
            />
          </div>
          <PillButton
            fullWidth
            disabled={!dateTitle.trim() || !targetDate || isSavingDate}
            onClick={() => void handleAddDate()}
          >
            {isSavingDate ? (
              <>
                <Spinner /> Guardando fecha...
              </>
            ) : (
              'Guardar fecha'
            )}
          </PillButton>
        </div>
      </BottomSheet>

      <BottomSheet
        isOpen={showGiftSheet}
        title="Nueva idea de regalo"
        size="form"
        onClose={() => setShowGiftSheet(false)}
      >
        <div className="space-y-3.5">
          <input
            type="text"
            value={giftTitle}
            onChange={(e) => setGiftTitle(e.target.value)}
            placeholder="Ej. Cámara instantánea o cena sorpresa... *"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-3 text-sm outline-none"
          />
          <label className="inline-flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
            <input
              type="checkbox"
              checked={isSecretGift}
              onChange={(e) => setIsSecretGift(e.target.checked)}
            />
            Ocultar a mi pareja (Modo Sorpresa)
          </label>
          <PillButton
            fullWidth
            disabled={!giftTitle.trim() || isSavingGift}
            onClick={() => void handleAddGift()}
          >
            {isSavingGift ? (
              <>
                <Spinner /> Guardando idea...
              </>
            ) : (
              'Guardar idea'
            )}
          </PillButton>
        </div>
      </BottomSheet>

      <BottomSheet
        isOpen={Boolean(selectedDate)}
        title={selectedDate?.title ?? 'Fecha especial'}
        onClose={() => setSelectedDate(null)}
      >
        {selectedDate && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-2xl bg-[var(--bg-elevated)] px-4 py-3.5">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--aura-accent)]">
                  {DATE_CATEGORY_OPTIONS.find(
                    (opt) => opt.value === selectedDate.category,
                  )?.label ?? 'Hito'}
                </p>
                <p className="mt-0.5 text-sm font-semibold text-[var(--ink-primary)]">
                  {selectedDate.targetDate}
                </p>
              </div>
              <span className="rounded-full bg-[var(--cta-bg)] px-3 py-1 text-xs font-bold tabular-nums text-[var(--cta-ink)]">
                Faltan {calculateCountdownDays(selectedDate.targetDate)} días
              </span>
            </div>

            <div className="flex gap-2">
              <PillButton
                fullWidth
                onClick={() => {
                  setSelectedDate(null);
                  setShowGiftSheet(true);
                }}
              >
                Agregar idea de regalo
              </PillButton>
              <button
                type="button"
                onClick={() => {
                  const id = selectedDate.id;
                  setSelectedDate(null);
                  void actions.deleteImportantDate(id);
                }}
                className="shrink-0 rounded-full border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-300"
              >
                Eliminar
              </button>
            </div>
          </div>
        )}
      </BottomSheet>
    </section>
  );
}
