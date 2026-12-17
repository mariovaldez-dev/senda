'use client';

import Link from 'next/link';
import { useState } from 'react';
import type {
  AuraId,
  CoupleWorkspaceSnapshot,
  MusicAppId,
} from '@/domain/entities';
import type { CoupleWorkspaceActions } from '@/presentation/hooks/useCoupleWorkspace';
import { usePwaAndNotifications } from '@/presentation/hooks/usePwaAndNotifications';
import {
  clearStoredPin,
  hasStoredPin,
  saveStoredPin,
} from '@/presentation/components/atoms/AppPinLock';
import { BottomSheet } from '@/presentation/components/atoms/BottomSheet';
import { MediaImage } from '@/presentation/components/atoms/MediaImage';
import { PillButton } from '@/presentation/components/atoms/PillButton';
import { Spinner } from '@/presentation/components/atoms/Spinner';

const AURA_OPTIONS: ReadonlyArray<{
  readonly id: AuraId;
  readonly label: string;
  readonly swatch: string;
}> = [
  { id: 'obsidian_violet', label: 'Obsidian Violet', swatch: '#7C3AED' },
  { id: 'obsidian_peach', label: 'Obsidian Peach', swatch: '#E07A5B' },
  { id: 'midnight_rose', label: 'Midnight Rose', swatch: '#DB2777' },
  { id: 'emerald_night', label: 'Emerald Night', swatch: '#10B981' },
  { id: 'editorial_light', label: 'Editorial Light', swatch: '#F4F3EC' },
];

const MUSIC_APPS: ReadonlyArray<{
  readonly id: MusicAppId;
  readonly label: string;
}> = [
  { id: 'spotify', label: 'Spotify' },
  { id: 'apple_music', label: 'Apple Music' },
  { id: 'amazon_music', label: 'Amazon' },
  { id: 'youtube_music', label: 'YouTube' },
];

interface AccountProfileSheetProps {
  readonly isOpen: boolean;
  readonly workspace: CoupleWorkspaceSnapshot;
  readonly actions: CoupleWorkspaceActions;
  readonly onClose: () => void;
}

/**
 * Personal Account, Appearance (Aura), Music App, Privacy & Account Deletion Sheet.
 */
export function AccountProfileSheet({
  isOpen,
  workspace,
  actions,
  onClose,
}: AccountProfileSheetProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [pinEnabled, setPinEnabled] = useState(() => hasStoredPin());
  const [showPinForm, setShowPinForm] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const pwa = usePwaAndNotifications();

  const handleDeleteAccount = async () => {
    if (deleteConfirmText.trim().toUpperCase() !== 'ELIMINAR' || isDeleting) {
      return;
    }
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await actions.deleteAccount();
      onClose();
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : 'No se pudo eliminar la cuenta.',
      );
      setIsDeleting(false);
    }
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      title="Tu cuenta y preferencias"
      size="form"
      onClose={() => {
        setConfirmingDelete(false);
        setDeleteConfirmText('');
        onClose();
      }}
    >
      {confirmingDelete ? (
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
            Esta acción eliminará permanentemente tu cuenta, perfil y acceso al
            espacio de pareja. Si eres el único miembro activo, también se
            eliminará el espacio y sus recuerdos.
          </p>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[var(--ink-secondary)]">
              Escribe <strong>ELIMINAR</strong> para confirmar
            </span>
            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="ELIMINAR"
              className="w-full rounded-xl border border-rose-500/40 bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm uppercase outline-none"
            />
          </label>

          {deleteError && (
            <p className="text-xs text-rose-400">{deleteError}</p>
          )}

          <div className="space-y-2 pt-1">
            <button
              type="button"
              disabled={
                deleteConfirmText.trim().toUpperCase() !== 'ELIMINAR' ||
                isDeleting
              }
              onClick={() => void handleDeleteAccount()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-rose-600 py-3.5 text-sm font-semibold text-white transition-opacity disabled:opacity-40"
            >
              {isDeleting ? (
                <>
                  <Spinner /> Eliminando cuenta...
                </>
              ) : (
                'Confirmar eliminación permanente'
              )}
            </button>
            <PillButton
              fullWidth
              variant="ghost"
              onClick={() => setConfirmingDelete(false)}
            >
              Cancelar
            </PillButton>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* User Identity */}
          <div className="flex items-center gap-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--bg-surface)] text-base font-semibold text-[var(--aura-accent)]">
              {workspace.profile.avatarUrl ? (
                <MediaImage
                  src={workspace.profile.avatarUrl}
                  alt={workspace.profile.displayName}
                />
              ) : (
                workspace.profile.displayName.slice(0, 1).toUpperCase()
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">
                {workspace.profile.displayName}
              </p>
              <p className="truncate text-xs text-[var(--ink-secondary)]">
                {workspace.profile.email ?? 'Cuenta activa'}
              </p>
            </div>
          </div>

          {/* Preferred Music App */}
          <div className="space-y-2">
            <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--ink-secondary)]">
              TU APP DE MÚSICA PREFERIDA
            </p>
            <div className="grid grid-cols-2 gap-2">
              {MUSIC_APPS.map((app) => {
                const active = workspace.profile.preferredMusicApp === app.id;
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => void actions.updatePreferredMusicApp(app.id)}
                    className={`rounded-2xl border px-3 py-2 text-xs font-medium transition-all ${
                      active
                        ? 'border-[var(--ink-primary)] bg-[var(--cta-bg)] text-[var(--cta-ink)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)]'
                    }`}
                  >
                    {app.label} {active ? '✓' : ''}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5 Curated Auras */}
          <div className="space-y-2">
            <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--ink-secondary)]">
              APARIENCIA (AURA)
            </p>
            <div className="flex flex-wrap gap-2">
              {AURA_OPTIONS.map((aura) => {
                const active = workspace.profile.activeAura === aura.id;
                return (
                  <button
                    key={aura.id}
                    type="button"
                    onClick={() => void actions.updateAura(aura.id)}
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-all ${
                      active
                        ? 'border-[var(--ink-primary)] bg-[var(--bg-elevated)] text-[var(--ink-primary)]'
                        : 'border-[var(--border-subtle)] text-[var(--ink-secondary)]'
                    }`}
                  >
                    <span
                      className="h-3 w-3 rounded-full border border-white/20"
                      style={{ backgroundColor: aura.swatch }}
                    />
                    {aura.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* PWA Install & Web Push Notifications */}
          <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
            <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--ink-secondary)]">
              APP Y NOTIFICACIONES
            </p>

            {pwa.canPromptInstall && (
              <PillButton
                fullWidth
                variant="glass"
                onClick={() => void pwa.triggerInstall()}
              >
                Instalar app en tu dispositivo
              </PillButton>
            )}

            {!pwa.canPromptInstall && !pwa.isInstalled && pwa.isIos && (
              <p className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs text-[var(--ink-secondary)]">
                En iPhone: toca <strong>Compartir (⬆) → Agregar a inicio</strong>{' '}
                para instalar la app y activar notificaciones.
              </p>
            )}

            <button
              type="button"
              disabled={pwa.isPushBusy}
              onClick={() =>
                void (pwa.isPushEnabled ? pwa.disablePush() : pwa.enablePush())
              }
              className="flex w-full items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-left text-sm font-medium text-[var(--ink-primary)] disabled:opacity-50"
            >
              <span>
                {pwa.isPushEnabled
                  ? 'Notificaciones activadas'
                  : 'Activar notificaciones de pareja'}
              </span>
              {pwa.isPushBusy ? (
                <Spinner />
              ) : (
                <span className="text-xs text-[var(--aura-accent)]">
                  {pwa.isPushEnabled ? 'Desactivar' : 'Activar'}
                </span>
              )}
            </button>

            {pwa.pushError && (
              <p className="text-xs text-rose-400">{pwa.pushError}</p>
            )}

            <button
              type="button"
              onClick={() => {
                if (pinEnabled) {
                  clearStoredPin();
                  setPinEnabled(false);
                  setShowPinForm(false);
                } else {
                  setShowPinForm((prev) => !prev);
                }
              }}
              className="flex w-full items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-left text-sm font-medium text-[var(--ink-primary)]"
            >
              <span>PIN de privacidad (4 dígitos)</span>
              <span className="text-xs text-[var(--aura-accent)]">
                {pinEnabled ? 'Desactivar' : 'Configurar'}
              </span>
            </button>

            {showPinForm && !pinEnabled && (
              <div className="flex items-center gap-2">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={pinInput}
                  onChange={(e) =>
                    setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))
                  }
                  placeholder="4 dígitos"
                  className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-center text-sm tracking-[0.35em] outline-none"
                />
                <button
                  type="button"
                  disabled={pinInput.length !== 4}
                  onClick={() => {
                    void saveStoredPin(pinInput).then(() => {
                      setPinEnabled(true);
                      setShowPinForm(false);
                      setPinInput('');
                    });
                  }}
                  className="rounded-full bg-[var(--cta-bg)] px-4 py-2 text-xs font-semibold text-[var(--cta-ink)] disabled:opacity-40"
                >
                  Guardar
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="flex w-full items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-left text-sm font-medium text-[var(--ink-primary)]"
            >
              <span>Buscar actualizaciones</span>
              <span className="text-xs text-[var(--ink-secondary)]">
                Recargar app
              </span>
            </button>
          </div>

          {/* Privacy & Session Actions */}
          <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
            <Link
              href="/privacidad"
              onClick={onClose}
              className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-sm font-medium text-[var(--ink-primary)]"
            >
              <span>Aviso de Privacidad</span>
              <span className="text-xs text-[var(--ink-muted)]">›</span>
            </Link>

            <PillButton
              fullWidth
              variant="glass"
              onClick={() => void actions.signOut()}
            >
              Cerrar sesión
            </PillButton>

            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              className="w-full rounded-full border border-rose-500/30 bg-rose-500/10 py-3 text-xs font-semibold text-rose-300 transition-colors hover:bg-rose-500/20"
            >
              Eliminar mi cuenta permanentemente
            </button>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}
