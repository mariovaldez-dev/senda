'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { CouplePlan, PlanCategory } from '@/domain/entities';
import { uploadCoupleImage } from '@/infrastructure/supabase/storage-uploader';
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

const PLAN_CATEGORY_OPTIONS: readonly CustomSelectOption[] = [
  { value: 'date', label: 'Cita' },
  { value: 'food', label: 'Comida' },
  { value: 'trip', label: 'Viaje' },
  { value: 'home', label: 'En casa' },
  { value: 'adventure', label: 'Aventura' },
];

const CATEGORY_LABELS: Record<PlanCategory, string> = {
  date: 'Cita',
  food: 'Comida',
  trip: 'Viaje',
  home: 'En casa',
  adventure: 'Aventura',
};

const FALLBACK_ROULETTE_IDEAS: readonly string[] = [
  'Noche de tacos y caminata',
  'Maratón de pelis con palomitas',
  'Ir por café y postre sin prisas',
  'Cocinar una receta nueva juntos',
  'Ver el atardecer en un mirador',
];

interface CouplePlansSectionProps {
  readonly coupleSpaceId: string;
  readonly plans: readonly CouplePlan[];
  readonly actions: CoupleWorkspaceActions;
}

/**
 * Shared Couple Bucket List + Interactive Date Roulette with 1-tap Memory conversion.
 */
export function CouplePlansSection({
  coupleSpaceId,
  plans,
  actions,
}: CouplePlansSectionProps) {
  const [filter, setFilter] = useState<'pending' | 'done'>('pending');
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<PlanCategory>('date');
  const [isAdding, setIsAdding] = useState(false);

  // Roulette state
  const [isSpinning, setIsSpinning] = useState(false);
  const [rouletteDisplay, setRouletteDisplay] = useState<string | null>(null);
  const [pickedPlan, setPickedPlan] = useState<CouplePlan | null>(null);
  const spinTimerRef = useRef<number | null>(null);

  // Convert completed plan to Memory sheet
  const [convertPlan, setConvertPlan] = useState<CouplePlan | null>(null);
  const [memStory, setMemStory] = useState('');
  const [memPhotoUrl, setMemPhotoUrl] = useState<string | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isSavingMemory, setIsSavingMemory] = useState(false);

  useEffect(() => {
    return () => {
      if (spinTimerRef.current !== null) {
        window.clearInterval(spinTimerRef.current);
      }
    };
  }, []);

  const pendingPlans = useMemo(
    () => plans.filter((p) => !p.isCompleted),
    [plans],
  );
  const completedPlans = useMemo(
    () => plans.filter((p) => p.isCompleted),
    [plans],
  );
  const visiblePlans = filter === 'pending' ? pendingPlans : completedPlans;

  const handleAddPlan = async () => {
    if (!newTitle.trim() || isAdding) {
      return;
    }
    setIsAdding(true);
    try {
      await actions.addPlan({
        title: newTitle.trim(),
        category: newCategory,
      });
      setNewTitle('');
    } finally {
      setIsAdding(false);
    }
  };

  const handleSpinRoulette = () => {
    if (isSpinning) {
      return;
    }
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(12);
    }
    const pool: readonly { readonly title: string; readonly plan?: CouplePlan }[] =
      pendingPlans.length > 0
        ? pendingPlans.map((p) => ({ title: p.title, plan: p }))
        : FALLBACK_ROULETTE_IDEAS.map((title) => ({ title }));

    setIsSpinning(true);
    setPickedPlan(null);
    let ticks = 0;

    if (spinTimerRef.current !== null) {
      window.clearInterval(spinTimerRef.current);
    }

    spinTimerRef.current = window.setInterval(() => {
      ticks += 1;
      const randomCandidate = pool[Math.floor(Math.random() * pool.length)];
      if (randomCandidate) {
        setRouletteDisplay(randomCandidate.title);
      }
      if (ticks >= 10 && spinTimerRef.current !== null) {
        window.clearInterval(spinTimerRef.current);
        spinTimerRef.current = null;
        setIsSpinning(false);
        const winner = pool[Math.floor(Math.random() * pool.length)];
        if (winner) {
          setRouletteDisplay(winner.title);
          setPickedPlan(winner.plan ?? null);
        }
      }
    }, 85);
  };

  const handleTogglePlan = async (plan: CouplePlan) => {
    const markingDone = !plan.isCompleted;
    await actions.togglePlanCompleted(plan.id);
    if (markingDone) {
      setConvertPlan(plan);
      setMemStory('');
      setMemPhotoUrl(null);
    }
  };

  const handlePhotoSelect = async (file: File) => {
    setIsUploadingPhoto(true);
    try {
      const url = await uploadCoupleImage({
        file,
        coupleSpaceId,
        folder: 'memories',
      });
      setMemPhotoUrl(url);
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleSaveMemoryFromPlan = async () => {
    if (!convertPlan || !memPhotoUrl || isSavingMemory) {
      return;
    }
    setIsSavingMemory(true);
    try {
      await actions.addMemory({
        title: convertPlan.title,
        story: memStory.trim() || `Plan completado: ${convertPlan.title}`,
        photoUrl: memPhotoUrl,
        tag: convertPlan.category === 'trip' ? 'viaje' : 'especial',
        moodColor: '#F2A388',
        memoryDate: new Date().toISOString().slice(0, 10),
        isFavorite: false,
      });
      setConvertPlan(null);
      setMemPhotoUrl(null);
      setMemStory('');
    } finally {
      setIsSavingMemory(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Date Roulette Card */}
      <GlassCard className="space-y-4 p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--aura-accent)]">
              RULETA DE CITAS
            </p>
            <h3 className="mt-0.5 text-lg font-semibold tracking-tight text-[var(--ink-primary)]">
              ¿Qué hacemos hoy?
            </h3>
          </div>
          <span className="rounded-full bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] text-[var(--ink-secondary)] tabular-nums">
            {pendingPlans.length > 0
              ? `${pendingPlans.length} en lista`
              : 'Ideas sugeridas'}
          </span>
        </div>

        <div className="flex min-h-[68px] items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-center">
          <AnimatePresence mode="wait">
            <motion.p
              key={rouletteDisplay ?? 'idle'}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.12 }}
              className="text-sm font-semibold text-[var(--ink-primary)]"
            >
              {rouletteDisplay ??
                'Gira la ruleta para elegir su siguiente plan al azar'}
            </motion.p>
          </AnimatePresence>
        </div>

        <div className="flex gap-2">
          <PillButton fullWidth disabled={isSpinning} onClick={handleSpinRoulette}>
            {isSpinning ? 'Eligiendo...' : 'Elegir plan al azar'}
          </PillButton>
          {pickedPlan && !isSpinning && (
            <PillButton
              variant="glass"
              onClick={() => void handleTogglePlan(pickedPlan)}
            >
              Hecho
            </PillButton>
          )}
        </div>
      </GlassCard>

      {/* Add Plan Form */}
      <GlassCard className="space-y-3 p-4">
        <p className="text-xs font-semibold text-[var(--ink-primary)]">
          Agregar a su lista por hacer
        </p>
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Ej. Ir a cenar ramen, Picnic en el parque..."
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm outline-none"
        />
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <CustomSelect
              value={newCategory}
              options={PLAN_CATEGORY_OPTIONS}
              onChange={(val) => setNewCategory(val as PlanCategory)}
            />
          </div>
          <button
            type="button"
            disabled={!newTitle.trim() || isAdding}
            onClick={() => void handleAddPlan()}
            className="shrink-0 rounded-full bg-[var(--cta-bg)] px-5 py-2.5 text-xs font-semibold text-[var(--cta-ink)] disabled:opacity-40"
          >
            {isAdding ? 'Agregando...' : 'Agregar'}
          </button>
        </div>
      </GlassCard>

      {/* Bucket List Items */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-[var(--ink-primary)]">
            Por hacer juntos
          </p>
          <div className="flex gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => setFilter('pending')}
              className={`rounded-full px-3 py-1 font-medium ${
                filter === 'pending'
                  ? 'bg-[var(--cta-bg)] text-[var(--cta-ink)]'
                  : 'bg-[var(--bg-surface)] text-[var(--ink-secondary)]'
              }`}
            >
              Pendientes ({pendingPlans.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('done')}
              className={`rounded-full px-3 py-1 font-medium ${
                filter === 'done'
                  ? 'bg-[var(--cta-bg)] text-[var(--cta-ink)]'
                  : 'bg-[var(--bg-surface)] text-[var(--ink-secondary)]'
              }`}
            >
              Hechos ({completedPlans.length})
            </button>
          </div>
        </div>

        {visiblePlans.length > 0 ? (
          <GlassCard className="divide-y divide-[var(--border-subtle)] overflow-hidden">
            {visiblePlans.map((plan) => (
              <div
                key={plan.id}
                className="flex items-center justify-between gap-3 px-4 py-3.5"
              >
                <button
                  type="button"
                  onClick={() => void handleTogglePlan(plan)}
                  aria-label={
                    plan.isCompleted
                      ? `Marcar ${plan.title} como pendiente`
                      : `Completar ${plan.title}`
                  }
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      plan.isCompleted
                        ? 'border-[#F2A388] bg-[#F2A388] text-black'
                        : 'border-white/25 bg-transparent'
                    }`}
                  >
                    {plan.isCompleted && (
                      <svg
                        width="11"
                        height="11"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`truncate text-sm font-medium ${
                        plan.isCompleted
                          ? 'text-[var(--ink-muted)] line-through'
                          : 'text-[var(--ink-primary)]'
                      }`}
                    >
                      {plan.title}
                    </p>
                    <p className="text-[11px] text-[var(--ink-secondary)]">
                      {CATEGORY_LABELS[plan.category]}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => void actions.deletePlan(plan.id)}
                  aria-label={`Eliminar ${plan.title}`}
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
            ))}
          </GlassCard>
        ) : (
          <GlassCard className="p-5 text-center text-xs text-[var(--ink-secondary)]">
            {filter === 'pending'
              ? 'Agrega sus próximas metas, viajes o citas por cumplir.'
              : 'Aún no completan planes juntos.'}
          </GlassCard>
        )}
      </div>

      {/* BottomSheet: Convert Completed Plan to Memory */}
      <BottomSheet
        isOpen={Boolean(convertPlan)}
        title="Plan completado"
        size="form"
        onClose={() => setConvertPlan(null)}
      >
        {convertPlan && (
          <div className="space-y-4">
            <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
              Completaron <strong className="text-white">{convertPlan.title}</strong>. ¿Quieres subir una foto para guardarlo en sus Recuerdos?
            </p>

            <label className="relative flex h-40 w-full cursor-pointer items-center justify-center overflow-hidden rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
              {memPhotoUrl ? (
                <MediaImage src={memPhotoUrl} alt={convertPlan.title} />
              ) : (
                <span className="text-xs font-medium text-[var(--ink-secondary)]">
                  {isUploadingPhoto
                    ? 'Subiendo foto...'
                    : 'Toca para elegir 1 foto'}
                </span>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    void handlePhotoSelect(file);
                  }
                }}
              />
            </label>

            <textarea
              rows={2}
              value={memStory}
              onChange={(e) => setMemStory(e.target.value)}
              placeholder="¿Qué tal estuvo? (opcional)"
              className="w-full resize-none rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-sm outline-none"
            />

            <div className="flex gap-2">
              <PillButton
                fullWidth
                disabled={!memPhotoUrl || isSavingMemory || isUploadingPhoto}
                onClick={() => void handleSaveMemoryFromPlan()}
              >
                {isSavingMemory ? (
                  <>
                    <Spinner /> Guardando...
                  </>
                ) : (
                  'Guardar en Recuerdos'
                )}
              </PillButton>
              <PillButton
                variant="glass"
                onClick={() => setConvertPlan(null)}
              >
                Luego
              </PillButton>
            </div>
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
