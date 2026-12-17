'use client';

import { useState } from 'react';
import type { CoupleCoupon } from '@/domain/entities';
import type { CoupleWorkspaceActions } from '@/presentation/hooks/useCoupleWorkspace';
import { GlassCard } from '@/presentation/components/atoms/GlassCard';
import { PillButton } from '@/presentation/components/atoms/PillButton';
import { Spinner } from '@/presentation/components/atoms/Spinner';

const COUPON_PRESETS: readonly string[] = [
  'Cena cocinada por mí',
  'Elegir película hoy',
  'Masaje de 20 min',
  'Café y desayuno en cama',
];

interface CoupleCouponsSectionProps {
  readonly coupons: readonly CoupleCoupon[];
  readonly currentUserId: string;
  readonly actions: CoupleWorkspaceActions;
}

/**
 * Redeemable couple vouchers ("Cuponera") with instant push notifications.
 */
export function CoupleCouponsSection({
  coupons,
  currentUserId,
  actions,
}: CoupleCouponsSectionProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [redeemingId, setRedeemingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleCreate = async () => {
    if (!title.trim() || isSaving) {
      return;
    }
    setIsSaving(true);
    try {
      await actions.addCoupon({
        title: title.trim(),
        description: description.trim() || undefined,
      });
      setTitle('');
      setDescription('');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRedeem = async (coupon: CoupleCoupon) => {
    setRedeemingId(coupon.id);
    try {
      await actions.redeemCoupon(coupon.id, coupon.title);
    } finally {
      setRedeemingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <GlassCard className="space-y-3 p-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--ink-secondary)]">
          REGALAR UN VALE
        </p>

        <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {COUPON_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setTitle(preset)}
              className="shrink-0 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1 text-[11px] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            >
              {preset}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ej. Vale por una tarde sin prisas..."
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm outline-none"
        />
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Detalle o condición opcional..."
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs outline-none"
        />
        <PillButton
          fullWidth
          disabled={!title.trim() || isSaving}
          onClick={() => void handleCreate()}
        >
          {isSaving ? (
            <>
              <Spinner /> Creando vale...
            </>
          ) : (
            'Crear vale'
          )}
        </PillButton>
      </GlassCard>

      {coupons.length > 0 ? (
        <div className="space-y-2.5">
          {coupons.map((coupon) => {
            const isRedeemed = Boolean(coupon.redeemedAt);
            const isMine = coupon.createdBy === currentUserId;
            return (
              <GlassCard
                key={coupon.id}
                className={`space-y-2.5 p-4 ${isRedeemed ? 'opacity-70' : ''}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-[var(--aura-accent)]">
                      {isMine
                        ? 'Regalaste este vale'
                        : `De ${coupon.createdByName}`}
                    </p>
                    <h3 className="mt-0.5 text-sm font-semibold text-[var(--ink-primary)]">
                      {coupon.title}
                    </h3>
                    {coupon.description && (
                      <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                        {coupon.description}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (confirmDeleteId === coupon.id) {
                        setConfirmDeleteId(null);
                        void actions.deleteCoupon(coupon.id);
                      } else {
                        setConfirmDeleteId(coupon.id);
                      }
                    }}
                    aria-label="Eliminar vale"
                    className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold transition-colors ${
                      confirmDeleteId === coupon.id
                        ? 'border-rose-400 bg-rose-500 text-white'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-muted)] hover:text-rose-300'
                    }`}
                  >
                    {confirmDeleteId === coupon.id ? '¿Borrar?' : '✕'}
                  </button>
                </div>

                <div className="flex items-center justify-between pt-1">
                  {isRedeemed ? (
                    <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3 py-1 text-[11px] font-medium text-emerald-300">
                      Canjeado por {coupon.redeemedByName ?? 'tu pareja'}
                    </span>
                  ) : (
                    <>
                      <span className="text-[11px] text-[var(--ink-muted)]">
                        Disponible para canjear
                      </span>
                      <button
                        type="button"
                        disabled={redeemingId === coupon.id}
                        onClick={() => void handleRedeem(coupon)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cta-bg)] px-4 py-1.5 text-xs font-semibold text-[var(--cta-ink)] transition-transform active:scale-95 disabled:opacity-50"
                      >
                        {redeemingId === coupon.id ? (
                          <Spinner className="h-3 w-3" />
                        ) : (
                          'Canjear'
                        )}
                      </button>
                    </>
                  )}
                </div>
              </GlassCard>
            );
          })}
        </div>
      ) : (
        <GlassCard className="p-5 text-center">
          <p className="text-sm font-semibold">Sin vales todavía</p>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            Crea un vale arriba para consentir a tu pareja cuando quiera canjearlo.
          </p>
        </GlassCard>
      )}
    </div>
  );
}
