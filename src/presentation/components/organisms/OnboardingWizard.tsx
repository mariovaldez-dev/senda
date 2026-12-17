'use client';

import { useState } from 'react';
import { calculateDaysTogether } from '@/application/couple-use-cases';
import type { AuthUserSummary } from '@/presentation/hooks/useCoupleWorkspace';
import type {
  CoupleSpacePreview,
  RelationshipStatus,
} from '@/domain/entities';
import type {
  CreateCoupleSpaceInput,
  JoinCoupleSpaceInput,
} from '@/domain/repositories';
import { AuraMeshBackdrop } from '@/presentation/components/atoms/AuraMeshBackdrop';
import { GlassCard } from '@/presentation/components/atoms/GlassCard';
import { MediaImage } from '@/presentation/components/atoms/MediaImage';
import { PillButton } from '@/presentation/components/atoms/PillButton';
import { WizardProgressBar } from '@/presentation/components/atoms/WizardProgressBar';
import { SendaLandingPage } from '@/presentation/components/organisms/SendaLandingPage';

type WizardStage = 'entry' | 'step1' | 'step2' | 'step3' | 'step4' | 'join';

const INTEREST_OPTIONS: readonly string[] = [
  'Viajes',
  'Cafés',
  'Cine',
  'Música',
  'Fotografía',
  'Cocina',
  'Mascotas',
  'Deporte',
  'Lectura',
  'Gaming',
];

const RELATIONSHIP_STAGES: ReadonlyArray<{
  readonly id: RelationshipStatus;
  readonly label: string;
}> = [
    { id: 'dating', label: 'Novios' },
    { id: 'engaged', label: 'Prometidos' },
    { id: 'married', label: 'Casados' },
    { id: 'living_together', label: 'Viviendo juntos' },
  ];

interface OnboardingWizardProps {
  readonly authUser: AuthUserSummary | null;
  readonly onSignInWithGoogle: () => Promise<void>;
  readonly onCreateSpace: (input: CreateCoupleSpaceInput) => Promise<void>;
  readonly onJoinSpace: (input: JoinCoupleSpaceInput) => Promise<void>;
  readonly onPreviewCode: (code: string) => Promise<CoupleSpacePreview | null>;
}

/**
 * Onboarding & Multi-Tenant Couple Space Creation Wizard (100% Supabase MVP).
 */
export function OnboardingWizard({
  authUser,
  onSignInWithGoogle,
  onCreateSpace,
  onJoinSpace,
  onPreviewCode,
}: OnboardingWizardProps) {
  const [stage, setStage] = useState<WizardStage>(authUser ? 'step1' : 'entry');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Profile (pre-filled from Google Auth)
  const [displayName, setDisplayName] = useState(authUser?.fullName ?? '');
  const [birthday, setBirthday] = useState('');

  // History
  const [spaceName, setSpaceName] = useState('');
  const [anniversaryDate, setAnniversaryDate] = useState('2024-02-14');
  const [relationshipStatus, setRelationshipStatus] =
    useState<RelationshipStatus>('dating');
  const [customCoverUrl, setCustomCoverUrl] = useState<string | null>(null);

  // M1.3 Interests
  const [interests, setInterests] = useState<string[]>([
    'Viajes',
    'Cafés',
    'Música',
  ]);

  // M1.4 Welcome note & generated invite code
  const [welcomeNote, setWelcomeNote] = useState(
    '¡Por fin creamos nuestro espacio juntos!',
  );
  const [createdCode, setCreatedCode] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // M1.5 Join with code
  const [joinCode, setJoinCode] = useState('');
  const [joinPreview, setJoinPreview] = useState<CoupleSpacePreview | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);

  const handleCustomCoverChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const maxWidth = 1080;
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.82);
        setCustomCoverUrl(compressed);
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleInterest = (chip: string) => {
    setInterests((prev) =>
      prev.includes(chip) ? prev.filter((item) => item !== chip) : [...prev, chip],
    );
  };

  const handleFinishCreation = async () => {
    if (!displayName.trim()) {
      return;
    }
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await onCreateSpace({
        displayName,
        birthday: birthday || undefined,
        spaceName: spaceName.trim() || undefined,
        anniversaryDate,
        relationshipStatus,
        interests,
        coverPhotoUrl: customCoverUrl ?? undefined,
        welcomeNote,
      });
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'No se pudo crear el espacio.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLookupCode = async (value: string) => {
    const normalized = value.toUpperCase();
    setJoinCode(normalized);
    setJoinError(null);
    if (normalized.trim().length < 6) {
      setJoinPreview(null);
      return;
    }
    const found = await onPreviewCode(normalized);
    setJoinPreview(found);
    if (!found && normalized.trim().length >= 8) {
      setJoinError('No encontramos un espacio con ese código.');
    }
  };

  const handleJoinSubmit = async () => {
    if (!joinCode.trim() || !displayName.trim()) {
      return;
    }
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await onJoinSpace({
        inviteCode: joinCode,
        displayName,
        birthday: birthday || undefined,
        interests,
      });
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'No se pudo unir al espacio.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyCode = async (code: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  if (stage === 'entry') {
    return (
      <SendaLandingPage
        authUser={authUser}
        onSignInWithGoogle={onSignInWithGoogle}
        onStartCreate={() => setStage('step1')}
        onStartJoin={() => setStage('join')}
      />
    );
  }

  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col justify-between bg-[var(--bg-canvas)] px-6 pt-10 pb-8">
      <AuraMeshBackdrop variant="bottom" />

      <div className="relative z-10 space-y-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (stage === 'step1' || stage === 'join') {
                setStage('entry');
              } else if (stage === 'step2') {
                setStage('step1');
              } else if (stage === 'step3') {
                setStage('step2');
              } else if (stage === 'step4') {
                setStage('step3');
              }
            }}
            aria-label="Volver"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-sm text-[var(--ink-primary)]"
          >
            ←
          </button>

          {stage !== 'join' && (
            <div className="flex-1">
              <WizardProgressBar
                currentStep={
                  stage === 'step1'
                    ? 1
                    : stage === 'step2'
                      ? 2
                      : stage === 'step3'
                        ? 3
                        : 4
                }
                totalSteps={4}
              />
            </div>
          )}

          {stage !== 'join' && (
            <span className="font-mono text-xs text-[var(--ink-secondary)] tabular-nums">
              {stage === 'step1'
                ? '1/4'
                : stage === 'step2'
                  ? '2/4'
                  : stage === 'step3'
                    ? '3/4'
                    : '4/4'}
            </span>
          )}
        </div>

        {(stage === 'step1' || stage === 'join') && (
          <div className="grid grid-cols-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 text-xs">
            <button
              type="button"
              onClick={() => setStage('step1')}
              className={`rounded-full py-2 font-medium transition-colors ${
                stage === 'step1'
                  ? 'bg-[var(--cta-bg)] font-semibold text-[var(--cta-ink)]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              Crear espacio
            </button>
            <button
              type="button"
              onClick={() => setStage('join')}
              className={`rounded-full py-2 font-medium transition-colors ${
                stage === 'join'
                  ? 'bg-[var(--cta-bg)] font-semibold text-[var(--cta-ink)]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              Unirme con código
            </button>
          </div>
        )}

        {stage === 'step1' && (
          <section className="animate-chapter-enter space-y-5">
            <div className="space-y-1.5">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                TU PERFIL
              </p>
              <h2 className="text-2xl font-bold tracking-tight">
                Cuéntanos sobre ti
              </h2>
            </div>

            <GlassCard className="space-y-4 p-5">
              <div className="flex items-center gap-3">
                <div className="relative flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-[var(--bg-elevated)] text-lg font-semibold text-[var(--aura-accent)]">
                  {authUser?.avatarUrl ? (
                    <MediaImage
                      src={authUser.avatarUrl}
                      alt={displayName || 'Avatar'}
                    />
                  ) : displayName ? (
                    displayName.slice(0, 1).toUpperCase()
                  ) : (
                    'S'
                  )}
                </div>
                <div>
                  <p className="text-sm font-semibold">Perfil personal</p>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    {authUser ? authUser.email : 'Listo para Google Auth'}
                  </p>
                </div>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[var(--ink-secondary)]">
                  Tu nombre o apodo <span className="text-[var(--aura-accent)]">*</span>
                </span>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Ej. Ana"
                  className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-sm text-[var(--ink-primary)] outline-none focus:border-[var(--aura-accent)]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[var(--ink-secondary)]">
                  Tu fecha de cumpleaños <span className="text-[var(--ink-muted)]">(opcional)</span>
                </span>
                <input
                  type="date"
                  value={birthday}
                  onChange={(e) => setBirthday(e.target.value)}
                  className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-sm text-[var(--ink-primary)] outline-none focus:border-[var(--aura-accent)]"
                />
                <span className="block text-[11px] text-[var(--ink-muted)]">
                  Se agregará automáticamente a Fechas Especiales.
                </span>
              </label>
            </GlassCard>
          </section>
        )}

        {stage === 'step2' && (
          <section className="animate-chapter-enter space-y-5">
            <div className="space-y-1.5">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                SU HISTORIA
              </p>
              <h2 className="text-2xl font-bold tracking-tight">
                Su historia juntos
              </h2>
            </div>

            <GlassCard className="space-y-4 p-5">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[var(--ink-secondary)]">
                  Nombre del espacio <span className="text-[var(--ink-muted)]">(opcional)</span>
                </span>
                <input
                  type="text"
                  value={spaceName}
                  onChange={(e) => setSpaceName(e.target.value)}
                  placeholder={`Ej. Espacio de ${displayName || 'nosotros'}`}
                  className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-sm text-[var(--ink-primary)] outline-none focus:border-[var(--aura-accent)]"
                />
                <span className="block text-[11px] text-[var(--ink-muted)]">
                  Cuando tu pareja se una con el código, se actualizará con sus nombres reales.
                </span>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[var(--ink-secondary)]">
                  ¿Desde cuándo están juntos? <span className="text-[var(--aura-accent)]">*</span>
                </span>
                <input
                  type="date"
                  value={anniversaryDate}
                  onChange={(e) => setAnniversaryDate(e.target.value)}
                  className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-sm text-[var(--ink-primary)] outline-none focus:border-[var(--aura-accent)]"
                />
                <span className="block font-mono text-xs text-[var(--aura-accent)] tabular-nums">
                  {calculateDaysTogether(anniversaryDate)} días juntos hasta hoy
                </span>
              </label>

              <div className="space-y-2">
                <span className="text-xs font-medium text-[var(--ink-secondary)]">
                  Etapa
                </span>
                <div className="flex flex-wrap gap-2">
                  {RELATIONSHIP_STAGES.map((item) => {
                    const active = relationshipStatus === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setRelationshipStatus(item.id)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${active
                          ? 'bg-[var(--cta-bg)] text-[var(--cta-ink)]'
                          : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)]'
                          }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-medium text-[var(--ink-secondary)]">
                  Foto de portada <span className="text-[var(--ink-muted)]">(opcional)</span>
                </span>
                <label className="relative flex h-24 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-center transition-colors hover:border-[var(--aura-accent)]/60">
                  {customCoverUrl ? (
                    <MediaImage src={customCoverUrl} alt="Portada personalizada" />
                  ) : (
                    <span className="px-4 text-xs font-medium text-[var(--ink-secondary)]">
                      + Subir foto de portada de pareja
                    </span>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleCustomCoverChange}
                    className="sr-only"
                  />
                </label>
              </div>
            </GlassCard>
          </section>
        )}

        {stage === 'step3' && (
          <section className="animate-chapter-enter space-y-5">
            <div className="space-y-1.5">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                INTERESES
              </p>
              <h2 className="text-2xl font-bold tracking-tight">
                ¿Qué disfrutan juntos?
              </h2>
              <p className="text-sm text-[var(--ink-secondary)]">
                Personalizamos sus preguntas diarias e ideas de citas.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {INTEREST_OPTIONS.map((chip) => {
                const selected = interests.includes(chip);
                return (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => toggleInterest(chip)}
                    className={`rounded-full px-4 py-2.5 text-sm font-medium transition-all ${selected
                      ? 'bg-[var(--cta-bg)] text-[var(--cta-ink)]'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]'
                      }`}
                  >
                    {chip}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {stage === 'step4' && (
          <section className="animate-chapter-enter space-y-5">
            <div className="space-y-1.5">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                INVITAR A TU PAREJA
              </p>
              <h2 className="text-2xl font-bold tracking-tight">
                ¡Casi listo, {displayName || 'listo'}!
              </h2>
            </div>

            <GlassCard className="space-y-4 p-5">
              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-wider text-[var(--ink-secondary)]">
                  Tu código se generará al crear el espacio
                </p>
                <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3">
                  <span className="font-mono text-lg font-semibold tracking-widest text-[var(--aura-accent)]">
                    {createdCode ?? 'AMOR-XXXX'}
                  </span>
                  {createdCode && (
                    <button
                      type="button"
                      onClick={() => void handleCopyCode(createdCode)}
                      className="rounded-full bg-[var(--cta-bg)] px-3 py-1 text-xs font-semibold text-[var(--cta-ink)]"
                    >
                      {copiedCode ? 'Copiado ✓' : 'Copiar'}
                    </button>
                  )}
                </div>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[var(--ink-secondary)]">
                  Primera nota fijada para recibir a tu pareja <span className="text-[var(--ink-muted)]">(opcional)</span>
                </span>
                <textarea
                  rows={3}
                  value={welcomeNote}
                  onChange={(e) => setWelcomeNote(e.target.value)}
                  className="w-full resize-none rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 text-sm text-[var(--ink-primary)] outline-none focus:border-[var(--aura-accent)]"
                />
              </label>
            </GlassCard>
          </section>
        )}

        {stage === 'join' && (
          <section className="animate-chapter-enter space-y-5">
            <div className="space-y-1.5">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                UNIRSE CON CÓDIGO
              </p>
              <h2 className="text-2xl font-bold tracking-tight">
                Unirse a un espacio
              </h2>
              <p className="text-sm text-[var(--ink-secondary)]">
                Ingresa el código que compartió tu pareja (ej. AMOR-4829).
              </p>
            </div>

            <GlassCard className="space-y-4 p-5">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[var(--ink-secondary)]">
                  Código de invitación
                </span>
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => void handleLookupCode(e.target.value)}
                  placeholder="AMOR-4829"
                  className="w-full rounded-2xl border border-[var(--aura-accent)]/60 bg-[var(--bg-elevated)] px-4 py-3.5 text-center font-mono text-lg font-semibold uppercase tracking-widest text-[var(--ink-primary)] outline-none"
                />
              </label>

              {joinPreview && (
                <div className="flex items-center justify-between rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {joinPreview.spaceName}
                    </p>
                    <p className="text-xs text-white/70">
                      Desde {joinPreview.anniversaryDate}
                    </p>
                  </div>
                  <span className="rounded-full bg-emerald-400/20 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
                    Encontrado ✓
                  </span>
                </div>
              )}

              {joinError && (
                <p className="text-xs text-rose-400">{joinError}</p>
              )}

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[var(--ink-secondary)]">
                  Tu nombre o apodo <span className="text-[var(--aura-accent)]">*</span>
                </span>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Ej. Alex"
                  className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-sm text-[var(--ink-primary)] outline-none focus:border-[var(--aura-accent)]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[var(--ink-secondary)]">
                  Tu fecha de cumpleaños (opcional)
                </span>
                <input
                  type="date"
                  value={birthday}
                  onChange={(e) => setBirthday(e.target.value)}
                  className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-sm text-[var(--ink-primary)] outline-none focus:border-[var(--aura-accent)]"
                />
              </label>
            </GlassCard>
          </section>
        )}
      </div>

      <footer className="relative z-10 space-y-2.5 pt-6">
        {submitError && (
          <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-center text-xs text-rose-300">
            {submitError}
          </p>
        )}
        {stage === 'step1' && (
          <PillButton
            fullWidth
            disabled={!displayName.trim()}
            onClick={() => setStage('step2')}
          >
            Continuar
          </PillButton>
        )}

        {stage === 'step2' && (
          <PillButton
            fullWidth
            disabled={!anniversaryDate}
            onClick={() => setStage('step3')}
          >
            Continuar
          </PillButton>
        )}

        {stage === 'step3' && (
          <PillButton fullWidth onClick={() => setStage('step4')}>
            Continuar
          </PillButton>
        )}

        {stage === 'step4' && (
          <PillButton
            fullWidth
            disabled={isSubmitting}
            onClick={() => {
              setCreatedCode('AMOR-4829');
              void handleFinishCreation();
            }}
          >
            {isSubmitting ? 'Creando espacio...' : 'Crear e ir al Inicio'}
          </PillButton>
        )}

        {stage === 'join' && (
          <PillButton
            fullWidth
            disabled={!joinPreview || !displayName.trim() || isSubmitting}
            onClick={() => void handleJoinSubmit()}
          >
            {isSubmitting ? 'Vinculando...' : 'Unirme al espacio'}
          </PillButton>
        )}
      </footer>
    </main>
  );
}
