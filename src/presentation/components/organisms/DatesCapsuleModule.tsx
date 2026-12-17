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
import { CouplePlansSection } from '@/presentation/components/molecules/CouplePlansSection';
import { WishCapsulesSection } from '@/presentation/components/molecules/WishCapsulesSection';

const DATE_CATEGORY_OPTIONS: readonly CustomSelectOption[] = [
  { value: 'date', label: 'Cita especial' },
  { value: 'trip', label: 'Viaje' },
  { value: 'anniversary', label: 'Aniversario' },
  { value: 'birthday', label: 'Cumpleaños' },
  { value: 'special', label: 'Otro hito' },
];

interface DatesCapsuleModuleProps {
  readonly workspace: CoupleWorkspaceSnapshot;
  readonly actions: CoupleWorkspaceActions;
  readonly initialTab?: 'dates' | 'plans' | 'capsules';
}

/**
 * Dates & Surprise Gifts Module (Countdown D-X + Secret Gift Ideas).
 */
export function DatesCapsuleModule({
  workspace,
  actions,
  initialTab = 'dates',
}: DatesCapsuleModuleProps) {
  const [sectionTab, setSectionTab] = useState<'dates' | 'plans' | 'capsules'>(
    initialTab,
  );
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

  return (
    <section className="animate-chapter-enter space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">
          {sectionTab === 'dates'
            ? 'Fechas y Regalos'
            : sectionTab === 'plans'
              ? 'Planes y Ruleta'
              : 'Cápsulas del Tiempo'}
        </h2>

        {sectionTab === 'dates' && (
          <button
            type="button"
            onClick={() => setShowActionSheet(true)}
            aria-label="Agregar fecha o regalo"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--cta-bg)] text-lg font-semibold text-[var(--cta-ink)] shadow-lg transition-transform active:scale-95"
          >
            +
          </button>
        )}
      </div>

      {/* Segmented Switch: Fechas | Planes | Cápsulas */}
      <div className="grid grid-cols-3 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 text-xs">
        <button
          type="button"
          onClick={() => setSectionTab('dates')}
          className={`rounded-full py-2 font-medium transition-colors ${
            sectionTab === 'dates'
              ? 'bg-[var(--cta-bg)] font-semibold text-[var(--cta-ink)]'
              : 'text-[var(--ink-secondary)]'
          }`}
        >
          Fechas
        </button>
        <button
          type="button"
          onClick={() => setSectionTab('plans')}
          className={`rounded-full py-2 font-medium transition-colors ${
            sectionTab === 'plans'
              ? 'bg-[var(--cta-bg)] font-semibold text-[var(--cta-ink)]'
              : 'text-[var(--ink-secondary)]'
          }`}
        >
          Planes
        </button>
        <button
          type="button"
          onClick={() => setSectionTab('capsules')}
          className={`rounded-full py-2 font-medium transition-colors ${
            sectionTab === 'capsules'
              ? 'bg-[var(--cta-bg)] font-semibold text-[var(--cta-ink)]'
              : 'text-[var(--ink-secondary)]'
          }`}
        >
          Cápsulas
        </button>
      </div>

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
