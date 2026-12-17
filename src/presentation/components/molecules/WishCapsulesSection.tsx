'use client';

import { useState } from 'react';
import { calculateCountdownDays } from '@/application/couple-use-cases';
import type { WishCapsule } from '@/domain/entities';
import type { CoupleWorkspaceActions } from '@/presentation/hooks/useCoupleWorkspace';
import { GlassCard } from '@/presentation/components/atoms/GlassCard';
import { PillButton } from '@/presentation/components/atoms/PillButton';
import { Spinner } from '@/presentation/components/atoms/Spinner';

interface WishCapsulesSectionProps {
  readonly wishes: readonly WishCapsule[];
  readonly actions: CoupleWorkspaceActions;
}

/**
 * Time-locked Wish Capsules ("Cápsulas del tiempo") sealed until a future date.
 */
export function WishCapsulesSection({
  wishes,
  actions,
}: WishCapsulesSectionProps) {
  const [wishText, setWishText] = useState('');
  const [unlockDate, setUnlockDate] = useState('2027-02-14');
  const [isSaving, setIsSaving] = useState(false);

  const handleSealWish = async () => {
    if (!wishText.trim() || !unlockDate || isSaving) {
      return;
    }
    setIsSaving(true);
    try {
      await actions.addWishCapsule({
        wishText: wishText.trim(),
        unlockDate,
      });
      setWishText('');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <GlassCard className="space-y-3.5 p-5">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--aura-accent)]">
            CÁPSULA DEL TIEMPO
          </p>
          <h3 className="mt-0.5 text-lg font-semibold tracking-tight text-[var(--ink-primary)]">
            Sella un deseo para el futuro
          </h3>
          <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
            Permanecerá oculto hasta la fecha que elijan para abrirlo juntos.
          </p>
        </div>

        <textarea
          rows={3}
          value={wishText}
          onChange={(e) => setWishText(e.target.value)}
          placeholder="Escribe una promesa, deseo o mensaje para su yo del futuro..."
          className="w-full resize-none rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 text-sm leading-relaxed outline-none"
        />

        <div className="flex items-center justify-between gap-3">
          <label className="flex-1 space-y-1">
            <span className="block text-[11px] text-[var(--ink-secondary)]">
              Fecha de apertura
            </span>
            <input
              type="date"
              value={unlockDate}
              onChange={(e) => setUnlockDate(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs outline-none"
            />
          </label>
          <div className="pt-4">
            <PillButton
              disabled={!wishText.trim() || !unlockDate || isSaving}
              onClick={() => void handleSealWish()}
            >
              {isSaving ? (
                <>
                  <Spinner /> Sellando...
                </>
              ) : (
                'Sellar deseo'
              )}
            </PillButton>
          </div>
        </div>
      </GlassCard>

      <div className="space-y-2.5">
        <p className="text-sm font-semibold text-[var(--ink-primary)]">
          Sus cápsulas ({wishes.length})
        </p>

        {wishes.length > 0 ? (
          <div className="space-y-2.5">
            {wishes.map((wish) => {
              const daysLeft = calculateCountdownDays(wish.unlockDate);
              return (
                <GlassCard key={wish.id} className="space-y-2 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-[var(--aura-accent)]">
                      De {wish.authorName} ·{' '}
                      {wish.isUnlocked
                        ? 'Abierta'
                        : `Se abre en ${daysLeft} días (${wish.unlockDate})`}
                    </span>
                    <button
                      type="button"
                      onClick={() => void actions.deleteWishCapsule(wish.id)}
                      aria-label="Eliminar cápsula"
                      className="flex h-6 w-6 items-center justify-center rounded-full border border-rose-500/25 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
                    >
                      <svg
                        width="11"
                        height="11"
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

                  {wish.isUnlocked ? (
                    <p className="text-sm leading-relaxed text-[var(--ink-primary)]">
                      {wish.wishText}
                    </p>
                  ) : (
                    <div className="flex items-center gap-2 rounded-xl bg-[var(--bg-elevated)] px-3 py-2.5 text-xs text-[var(--ink-secondary)]">
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <rect x="3" y="11" width="18" height="11" rx="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                      </svg>
                      <span>Cápsula sellada hasta el {wish.unlockDate}</span>
                    </div>
                  )}
                </GlassCard>
              );
            })}
          </div>
        ) : (
          <GlassCard className="p-5 text-center text-xs text-[var(--ink-secondary)]">
            Aún no sellan deseos al futuro.
          </GlassCard>
        )}
      </div>
    </div>
  );
}
