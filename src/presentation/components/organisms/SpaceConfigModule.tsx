'use client';

import { useState } from 'react';
import { calculateDaysTogether } from '@/application/couple-use-cases';
import type { CoupleWorkspaceSnapshot } from '@/domain/entities';
import type { CoupleWorkspaceActions } from '@/presentation/hooks/useCoupleWorkspace';
import { GlassCard } from '@/presentation/components/atoms/GlassCard';
import { PillButton } from '@/presentation/components/atoms/PillButton';
import { Spinner } from '@/presentation/components/atoms/Spinner';

interface SpaceConfigModuleProps {
  readonly workspace: CoupleWorkspaceSnapshot;
  readonly actions: CoupleWorkspaceActions;
  readonly onOpenAccountSheet: () => void;
}

/**
 * Couple Space Hub: Invite code, partner link status, anniversary & space details.
 */
export function SpaceConfigModule({
  workspace,
  actions,
  onOpenAccountSheet,
}: SpaceConfigModuleProps) {
  const [copied, setCopied] = useState(false);
  const [isRotating, setIsRotating] = useState(false);
  const [spaceNameInput, setSpaceNameInput] = useState(
    workspace.space.spaceName,
  );
  const [anniversaryInput, setAnniversaryInput] = useState(
    workspace.space.anniversaryDate,
  );
  const [isSaving, setIsSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  const daysTogether = calculateDaysTogether(workspace.space.anniversaryDate);

  const handleCopyCode = async () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(workspace.space.inviteCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleRotateCode = async () => {
    if (isRotating) {
      return;
    }
    setIsRotating(true);
    try {
      await actions.rotateInviteCode();
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2200);
    } finally {
      setIsRotating(false);
    }
  };

  const handleSaveDetails = async () => {
    if (isSaving) {
      return;
    }
    setIsSaving(true);
    try {
      await actions.updateSpaceDetails({
        spaceName: spaceNameInput.trim() || workspace.space.spaceName,
        anniversaryDate: anniversaryInput,
      });
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2200);
    } finally {
      setIsSaving(false);
    }
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `¡Únete a nuestro espacio en Senda! Usa este código: ${workspace.space.inviteCode}`,
  )}`;

  return (
    <section className="animate-chapter-enter space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">Espacio</h2>
        <button
          type="button"
          onClick={onOpenAccountSheet}
          className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          Mi cuenta ›
        </button>
      </div>

      {savedToast && (
        <div className="animate-chapter-enter rounded-full border border-emerald-500/30 bg-emerald-500/15 px-4 py-2 text-center text-xs font-medium text-emerald-300">
          ✓ Cambios guardados
        </div>
      )}

      {/* Couple Status + Overlapping Avatars */}
      <GlassCard className="flex items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex -space-x-2.5 shrink-0">
            <span className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[var(--bg-surface)] bg-[#7C3AED] text-xs font-bold text-white">
              {workspace.profile.displayName.slice(0, 1).toUpperCase()}
            </span>
            <span
              className={`flex h-10 w-10 items-center justify-center rounded-full border-2 border-[var(--bg-surface)] text-xs font-bold ${
                workspace.space.isPartnerConnected
                  ? 'bg-[#F2A388] text-black'
                  : 'border-dashed border-white/25 bg-[var(--bg-elevated)] text-[var(--ink-muted)]'
              }`}
            >
              {workspace.space.partnerName
                ? workspace.space.partnerName.slice(0, 1).toUpperCase()
                : '+'}
            </span>
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-tight">
              {workspace.space.spaceName} ·{' '}
              {workspace.space.isPartnerConnected ? 'Vinculados' : 'Falta 1 persona'}
            </p>
            <p className="truncate text-xs text-[var(--ink-secondary)]">
              Juntos desde {workspace.space.anniversaryDate} ({daysTogether} días)
            </p>
          </div>
        </div>
      </GlassCard>

      {/* Members List (1 de 2 / 2 de 2) */}
      <GlassCard className="divide-y divide-[var(--border-subtle)] overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <p className="text-xs font-semibold text-[var(--ink-primary)]">
            Integrantes
          </p>
          <span className="text-xs font-medium text-[var(--ink-secondary)] tabular-nums">
            {workspace.space.isPartnerConnected ? '2 de 2' : '1 de 2'}
          </span>
        </div>

        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#7C3AED] text-xs font-bold text-white">
              {workspace.profile.displayName.slice(0, 1).toUpperCase()}
            </span>
            <p className="truncate text-sm font-medium text-[var(--ink-primary)]">
              {workspace.profile.displayName}
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]">
            Tú
          </span>
        </div>

        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                workspace.space.isPartnerConnected
                  ? 'bg-[#F2A388] text-black'
                  : 'border border-dashed border-white/25 bg-[var(--bg-elevated)] text-[var(--ink-muted)]'
              }`}
            >
              {workspace.space.partnerName
                ? workspace.space.partnerName.slice(0, 1).toUpperCase()
                : '+'}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-[var(--ink-primary)]">
                {workspace.space.isPartnerConnected
                  ? (workspace.space.partnerName ?? 'Tu pareja')
                  : 'Falta tu pareja'}
              </p>
              {!workspace.space.isPartnerConnected && (
                <p className="text-[11px] text-[var(--ink-secondary)]">
                  Comparte el código para integrarla
                </p>
              )}
            </div>
          </div>
          {workspace.space.isPartnerConnected ? (
            <span className="shrink-0 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
              Conectado
            </span>
          ) : (
            <button
              type="button"
              onClick={() => void handleCopyCode()}
              className="shrink-0 rounded-full bg-[var(--cta-bg)] px-3 py-1 text-[11px] font-semibold text-[var(--cta-ink)]"
            >
              {copied ? 'Copiado' : 'Invitar'}
            </button>
          )}
        </div>
      </GlassCard>

      {/* Invite Code Card (estilo Stitch) */}
      <GlassCard className="space-y-3.5 p-5">
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
          CÓDIGO DE INVITACIÓN
        </p>
        <div className="flex items-center gap-2.5">
          <div className="flex-1 rounded-full bg-[var(--bg-elevated)] px-4 py-2.5 text-center text-sm font-bold tracking-wider text-[var(--ink-primary)]">
            {workspace.space.inviteCode}
          </div>
          <button
            type="button"
            onClick={() => void handleCopyCode()}
            className="shrink-0 rounded-full bg-[var(--cta-bg)] px-5 py-2.5 text-xs font-semibold text-[var(--cta-ink)] transition-transform active:scale-95"
          >
            {copied ? 'Copiado' : 'Copiar'}
          </button>
        </div>

        <div className="flex items-center justify-between pt-1 text-xs">
          <button
            type="button"
            disabled={isRotating}
            onClick={() => void handleRotateCode()}
            className="font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] disabled:opacity-50"
          >
            {isRotating ? 'Generando...' : 'Generar nuevo código'}
          </button>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[var(--aura-accent)] hover:underline"
          >
            Enviar por WhatsApp ↗
          </a>
        </div>
      </GlassCard>

      {/* Space Details */}
      <GlassCard className="space-y-4 p-5">
        <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--ink-secondary)]">
          DETALLES DEL ESPACIO
        </p>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[var(--ink-secondary)]">
            Nombre del espacio
          </span>
          <input
            type="text"
            value={spaceNameInput}
            onChange={(e) => setSpaceNameInput(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm outline-none"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[var(--ink-secondary)]">
            Fecha de aniversario / inicio
          </span>
          <input
            type="date"
            value={anniversaryInput}
            onChange={(e) => setAnniversaryInput(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm outline-none"
          />
        </label>

        <PillButton
          fullWidth
          disabled={isSaving}
          onClick={() => void handleSaveDetails()}
        >
          {isSaving ? (
            <>
              <Spinner /> Guardando...
            </>
          ) : (
            'Guardar cambios'
          )}
        </PillButton>
      </GlassCard>
    </section>
  );
}
