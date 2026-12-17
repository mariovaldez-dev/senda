'use client';

import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import {
  calculateDaysTogether,
  getMonthlyRecapSchedule,
  type WrappedScope,
} from '@/application/couple-use-cases';
import type { CoupleWorkspaceSnapshot } from '@/domain/entities';
import type { CoupleWorkspaceActions } from '@/presentation/hooks/useCoupleWorkspace';
import {
  AppPinLock,
  hasStoredPin,
} from '@/presentation/components/atoms/AppPinLock';
import { AuraMeshBackdrop } from '@/presentation/components/atoms/AuraMeshBackdrop';
import { BottomSheet } from '@/presentation/components/atoms/BottomSheet';
import { GlassCard } from '@/presentation/components/atoms/GlassCard';
import { MediaImage } from '@/presentation/components/atoms/MediaImage';
import { PullToRefresh } from '@/presentation/components/atoms/PullToRefresh';
import { SendaLogo } from '@/presentation/components/atoms/SendaLogo';
import { CoupleTimelineCard } from '@/presentation/components/molecules/CoupleTimelineCard';
import { Folder3DCard } from '@/presentation/components/molecules/Folder3DCard';
import {
  HeroCarousel,
  type HeroSlide,
} from '@/presentation/components/molecules/HeroCarousel';
import { NotePreviewModal } from '@/presentation/components/molecules/NotePreviewModal';
import { TrackPreviewPlayer } from '@/presentation/components/molecules/TrackPreviewPlayer';
import { VoiceNotePlayer } from '@/presentation/components/molecules/VoiceNoteRecorder';
import { AccountProfileSheet } from '@/presentation/components/organisms/AccountProfileSheet';
import {
  DatesCapsuleModule,
  type DatesSectionTab,
} from '@/presentation/components/organisms/DatesCapsuleModule';
import {
  MemoriesModule,
  type MemoriesSubView,
} from '@/presentation/components/organisms/MemoriesModule';
import { PromptsModule } from '@/presentation/components/organisms/PromptsModule';
import { SpaceConfigModule } from '@/presentation/components/organisms/SpaceConfigModule';
import { WrappedStoryEngine } from '@/presentation/components/organisms/WrappedStoryEngine';

type DockTab = 'home' | 'prompts' | 'memories' | 'dates' | 'space';

const MOOD_PRESETS: readonly string[] = [
  'Feliz',
  'En calma',
  'Romántico',
  'Pensando en ti',
  'Cansado',
];

interface CoupleWorkspaceShellProps {
  readonly workspace: CoupleWorkspaceSnapshot;
  readonly actions: CoupleWorkspaceActions;
}

function readInitialDeepLink(): {
  readonly tab: DockTab;
  readonly memoriesSub: MemoriesSubView;
  readonly promptsSub: 'daily' | 'games';
  readonly datesSub: DatesSectionTab;
} {
  if (typeof window === 'undefined') {
    return {
      tab: 'home',
      memoriesSub: 'hub',
      promptsSub: 'daily',
      datesSub: 'hub',
    };
  }
  const params = new URLSearchParams(window.location.search);
  const rawTab = params.get('tab');
  const rawSub = params.get('sub');
  const tab: DockTab =
    rawTab === 'prompts' ||
      rawTab === 'memories' ||
      rawTab === 'dates' ||
      rawTab === 'space'
      ? rawTab
      : 'home';
  const memoriesSub: MemoriesSubView =
    rawSub === 'notes' || rawSub === 'music' || rawSub === 'memories'
      ? rawSub
      : 'hub';
  const promptsSub = rawSub === 'games' ? 'games' : 'daily';
  const datesSub: DatesSectionTab =
    rawSub === 'plans' ||
      rawSub === 'capsules' ||
      rawSub === 'dates' ||
      rawSub === 'calendar' ||
      rawSub === 'trackers' ||
      rawSub === 'coupons'
      ? rawSub
      : 'hub';

  return { tab, memoriesSub, promptsSub, datesSub };
}

/**
 * Main App Hub Shell (M2.0 Home + Glass Dock + M3–M7 modules).
 */
export function CoupleWorkspaceShell({
  workspace,
  actions,
}: CoupleWorkspaceShellProps) {
  const [initialLink] = useState(() => readInitialDeepLink());
  const [activeTab, setActiveTab] = useState<DockTab>(initialLink.tab);
  const [memoriesSubView, setMemoriesSubView] = useState<MemoriesSubView>(
    initialLink.memoriesSub,
  );
  const [promptsInitialTab] = useState<'daily' | 'games'>(
    initialLink.promptsSub,
  );
  const [datesInitialTab, setDatesInitialTab] = useState<DatesSectionTab>(
    initialLink.datesSub,
  );
  const [wrappedChapter, setWrappedChapter] = useState<number | null>(null);
  const [wrappedScope, setWrappedScope] = useState<WrappedScope | undefined>(
    undefined,
  );
  const [isPinLocked, setIsPinLocked] = useState(() => hasStoredPin());
  const [showAccountSheet, setShowAccountSheet] = useState(false);
  const [showInviteSheet, setShowInviteSheet] = useState(false);
  const [copiedQuickCode, setCopiedQuickCode] = useState(false);
  const [previewNoteId, setPreviewNoteId] = useState<string | null>(null);
  const [isSendingPulse, setIsSendingPulse] = useState(false);
  const [pulseSent, setPulseSent] = useState(false);
  const [showPulseNoteInput, setShowPulseNoteInput] = useState(false);
  const [pulseNote, setPulseNote] = useState('');
  const [showCustomMoodInput, setShowCustomMoodInput] = useState(false);
  const [customMood, setCustomMood] = useState('');
  const [throwbackOffset, setThrowbackOffset] = useState(0);
  const [daySeed] = useState(() => Math.floor(Date.now() / 86_400_000));

  const handleSendPulse = async () => {
    if (isSendingPulse) {
      return;
    }
    setIsSendingPulse(true);
    try {
      await actions.sendThinkingPulse(pulseNote.trim() || undefined);
      setPulseNote('');
      setShowPulseNoteInput(false);
      setPulseSent(true);
      setTimeout(() => setPulseSent(false), 2600);
    } finally {
      setIsSendingPulse(false);
    }
  };

  const handleSaveCustomMood = async () => {
    const trimmed = customMood.trim();
    if (!trimmed) {
      return;
    }
    await actions.updateMood(trimmed);
    setCustomMood('');
    setShowCustomMoodInput(false);
  };

  const handleCopyQuickCode = async () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(workspace.space.inviteCode);
      setCopiedQuickCode(true);
      setTimeout(() => setCopiedQuickCode(false), 2000);
    }
  };

  const whatsappInviteUrl = `https://wa.me/?text=${encodeURIComponent(
    `¡Únete a nuestro espacio "${workspace.space.spaceName}" en Senda! Usa este código: ${workspace.space.inviteCode}`,
  )}`;

  const daysTogether = calculateDaysTogether(workspace.space.anniversaryDate);
  const pinnedNotes = useMemo(
    () => workspace.notes.filter((note) => note.isPinned).slice(0, 2),
    [workspace.notes],
  );
  const pinnedNote = pinnedNotes[0];
  const todayPrompt = workspace.prompts[0];
  const latestTrack = workspace.sharedTracks[0];

  const heroSlides = useMemo<readonly HeroSlide[]>(() => {
    const now = new Date();
    const schedule = getMonthlyRecapSchedule(now);

    const slides: HeroSlide[] = [];

    if (schedule.isCurrentMonthReady) {
      slides.push({
        id: 'monthly-recap',
        badge: `SORPRESA DE FIN DE MES · ${schedule.currentMonthName.toUpperCase()}`,
        title: 'Tu mes en',
        italicWord: schedule.currentMonthName,
        subtitle: `Revive sus notas, fotos y mood de ${schedule.currentMonthName}`,
        imageUrl:
          workspace.memories[0]?.photoUrl ??
          workspace.space.coverPhotoUrl ??
          '/images/recap-hero.jpg',
        ctaLabel: 'Ver resumen del mes →',
        onAction: () => {
          setWrappedScope({
            kind: 'monthly',
            year: now.getFullYear(),
            month: now.getMonth(),
          });
          setWrappedChapter(0);
        },
      });

      if (now.getMonth() === 11) {
        slides.push({
          id: 'wrapped-annual',
          badge: `RECAP ANUAL · ${now.getFullYear()}`,
          title: 'Nuestro año',
          italicWord: 'juntos',
          subtitle: `${daysTogether} días · recuerdos de todos los meses`,
          imageUrl:
            workspace.space.coverPhotoUrl ??
            workspace.memories[0]?.photoUrl ??
            '/images/recap-hero.jpg',
          ctaLabel: 'Abrir Recap Anual →',
          onAction: () => {
            setWrappedScope({ kind: 'annual', year: now.getFullYear() });
            setWrappedChapter(0);
          },
        });
      }
    } else {
      slides.push({
        id: 'couple-cover',
        badge: `${daysTogether} DÍAS JUNTOS`,
        title: 'Nuestro',
        italicWord: 'espacio',
        subtitle: `${workspace.memories.length} recuerdos · ${workspace.notes.length} notas compartidas`,
        imageUrl:
          workspace.space.coverPhotoUrl ??
          workspace.memories[0]?.photoUrl ??
          '/images/home-hero.jpg',
        ctaLabel: 'Ver recuerdos',
        onAction: () => {
          setMemoriesSubView('memories');
          setActiveTab('memories');
        },
      });
    }

    if (pinnedNote) {
      slides.push({
        id: 'pinned-note',
        badge: `NOTA FIJADA · DE ${pinnedNote.authorName.toUpperCase()}`,
        title: 'Mensaje en',
        italicWord: 'inicio',
        subtitle: pinnedNote.content,
        imageUrl: workspace.memories[1]?.photoUrl ?? workspace.space.coverPhotoUrl,
        ctaLabel: 'Ver notas',
        onAction: () => {
          setMemoriesSubView('notes');
          setActiveTab('memories');
        },
      });
    }

    if (latestTrack) {
      const isMine =
        latestTrack.dedicatedByName.trim().toLowerCase() ===
        workspace.profile.displayName.trim().toLowerCase();
      slides.push({
        id: 'shared-track',
        badge: isMine
          ? 'Dedicaste esta canción'
          : `${latestTrack.dedicatedByName} te dedicó`,
        title: latestTrack.trackName,
        italicWord: latestTrack.artistName,
        subtitle: latestTrack.dedicationNote ?? 'Escucha 30s o abre en tu app',
        imageUrl: latestTrack.artworkUrl,
        ctaLabel: 'Escuchar canción',
        onAction: () => {
          setMemoriesSubView('music');
          setActiveTab('memories');
        },
      });
    }

    return slides;
  }, [
    daysTogether,
    latestTrack,
    pinnedNote,
    workspace.memories,
    workspace.notes.length,
    workspace.profile.displayName,
    workspace.space.coverPhotoUrl,
  ]);

return (
  <main className="relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-[var(--bg-canvas)] pb-28">
    <AuraMeshBackdrop variant="bottom" />

    <PullToRefresh onRefresh={actions.refreshWorkspace}>
      <div className="relative z-10 flex-1 space-y-6 px-5 pt-10">
        {activeTab === 'home' && (
          <header className="space-y-4">
            <div className="flex items-center justify-between">
              <SendaLogo size={20} />

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMemoriesSubView('music');
                    setActiveTab('memories');
                  }}
                  aria-label="Música dedicada"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--bg-surface)] text-[var(--ink-primary)] ring-1 ring-white/[0.08] transition-transform active:scale-95"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <path d="M4 10v4" />
                    <path d="M8 7v10" />
                    <path d="M12 4v16" />
                    <path d="M16 7v10" />
                    <path d="M20 10v4" />
                  </svg>
                </button>
                <div className="flex items-center -space-x-2">
                  <button
                    type="button"
                    onClick={() => setShowAccountSheet(true)}
                    aria-label="Tu cuenta y preferencias"
                    className="relative z-10 flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border-2 border-[var(--bg-canvas)] bg-[var(--bg-elevated)] text-xs font-semibold text-white ring-1 ring-white/[0.1] transition-transform active:scale-95"
                  >
                    {workspace.profile.avatarUrl ? (
                      <MediaImage
                        src={workspace.profile.avatarUrl}
                        alt={workspace.profile.displayName}
                      />
                    ) : (
                      workspace.profile.displayName.slice(0, 1).toUpperCase()
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      workspace.space.isPartnerConnected
                        ? setActiveTab('space')
                        : setShowInviteSheet(true)
                    }
                    aria-label={
                      workspace.space.isPartnerConnected
                        ? `Ver espacio con ${workspace.space.partnerName ?? 'tu pareja'}`
                        : 'Invitar a tu pareja al espacio'
                    }
                    className={`flex h-9 w-9 items-center justify-center rounded-full border-2 border-[var(--bg-canvas)] text-xs font-semibold transition-transform active:scale-95 ${workspace.space.isPartnerConnected
                      ? 'bg-[#F2A388] text-black'
                      : 'border-dashed border-white/30 bg-[var(--bg-surface)] text-white/75'
                      }`}
                  >
                    {workspace.space.isPartnerConnected
                      ? (workspace.space.partnerName ?? 'P')
                        .slice(0, 1)
                        .toUpperCase()
                      : '+'}
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <h1 className="text-[26px] font-bold leading-tight tracking-tight text-[var(--ink-primary)]">
                Hola, {workspace.profile.displayName}
              </h1>
              {workspace.space.isPartnerConnected ? (
                <p className="text-xs text-[var(--ink-secondary)]">
                  {workspace.space.spaceName} · Tú y{' '}
                  {workspace.space.partnerName ?? 'tu pareja'}
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowInviteSheet(true)}
                  className="inline-flex items-center gap-1.5 text-left text-xs text-[var(--aura-accent)] transition-opacity hover:opacity-80"
                >
                  <span>
                    {workspace.space.spaceName} · Falta 1 persona por unirse
                  </span>
                  <span aria-hidden="true">→</span>
                </button>
              )}
            </div>
          </header>
        )}

        {activeTab === 'home' && (
          <section className="animate-chapter-enter space-y-6">
            {/* Hero Carousel */}
            <HeroCarousel slides={heroSlides} />

            {/* Couple Days Timeline */}
            <CoupleTimelineCard
              anniversaryDate={workspace.space.anniversaryDate}
              relationshipStatus={workspace.space.relationshipStatus}
            />

            {/* 1-Tap Thinking of You Pulse (with optional text) */}
            <GlassCard className="space-y-2.5 px-4 py-3.5">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[var(--ink-primary)]">
                    {workspace.space.lastPulseBy &&
                      workspace.space.lastPulseBy !== workspace.profile.id
                      ? `${workspace.space.partnerName ?? 'Tu pareja'} pensó en ti`
                      : `Toque rápido para ${workspace.space.partnerName ?? 'tu pareja'}`}
                  </p>
                  <p className="truncate text-[11px] text-[var(--ink-secondary)]">
                    {workspace.space.lastPulseNote
                      ? `"${workspace.space.lastPulseNote}"`
                      : workspace.space.lastPulseAt
                        ? `Último toque · ${new Intl.DateTimeFormat('es-MX', {
                          hour: '2-digit',
                          minute: '2-digit',
                        }).format(new Date(workspace.space.lastPulseAt))}`
                        : 'Envíale un aviso directo al instante'}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowPulseNoteInput((prev) => !prev)}
                    aria-label="Agregar mensaje al toque"
                    className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs transition-colors ${
                      showPulseNoteInput
                        ? 'border-[var(--aura-accent)]/60 bg-[var(--aura-accent)]/15 text-[var(--ink-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    +
                  </button>
                  <button
                    type="button"
                    disabled={isSendingPulse}
                    onClick={() => void handleSendPulse()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cta-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--cta-ink)] transition-transform active:scale-95 disabled:opacity-60"
                  >
                    <svg
                      width="13"
                      height="13"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M12 20.5s-7.5-4.7-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 3.1c0 5.5-7.5 10.2-7.5 10.2Z" />
                    </svg>
                    <span>
                      {isSendingPulse
                        ? 'Enviando...'
                        : pulseSent
                          ? 'Enviado'
                          : 'Pensando en ti'}
                    </span>
                  </button>
                </div>
              </div>

              {showPulseNoteInput && (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={pulseNote}
                    onChange={(e) => setPulseNote(e.target.value)}
                    placeholder="Mensaje corto opcional (ej. Te extraño)..."
                    className="min-w-0 flex-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-1.5 text-xs outline-none"
                  />
                  <button
                    type="button"
                    disabled={isSendingPulse}
                    onClick={() => void handleSendPulse()}
                    className="shrink-0 rounded-full bg-[var(--cta-bg)] px-3.5 py-1.5 text-xs font-semibold text-[var(--cta-ink)]"
                  >
                    Enviar
                  </button>
                </div>
              )}
            </GlassCard>

            {/* Guided Onboarding Checklist for new spaces */}
            {(!workspace.space.isPartnerConnected ||
              workspace.memories.length === 0) && (
                <GlassCard className="animate-chapter-enter space-y-2.5 p-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--aura-accent)]">
                    PRIMEROS PASOS EN SU ESPACIO
                  </p>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span
                        className={
                          workspace.space.isPartnerConnected
                            ? 'text-[var(--ink-muted)] line-through'
                            : 'text-[var(--ink-primary)]'
                        }
                      >
                        1. Invita a tu pareja ({workspace.space.inviteCode})
                      </span>
                      {!workspace.space.isPartnerConnected && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('space')}
                          className="font-semibold text-[var(--aura-accent)]"
                        >
                          Compartir →
                        </button>
                      )}
                    </div>
                    <div className="flex items-center justify-between">
                      <span
                        className={
                          workspace.memories.length > 0
                            ? 'text-[var(--ink-muted)] line-through'
                            : 'text-[var(--ink-primary)]'
                        }
                      >
                        2. Sube su primer recuerdo (1 foto)
                      </span>
                      {workspace.memories.length === 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setMemoriesSubView('memories');
                            setActiveTab('memories');
                          }}
                          className="font-semibold text-[var(--aura-accent)]"
                        >
                          Subir →
                        </button>
                      )}
                    </div>
                  </div>
                </GlassCard>
              )}

            {/* Mood del Día directo sobre el lienzo (estilo Stitch) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-[var(--ink-primary)]">
                  ¿Cómo te sientes hoy?
                </p>
                {workspace.space.partnerMood && (
                  <span className="rounded-full bg-[var(--bg-surface)] px-2.5 py-0.5 text-[11px] text-[var(--ink-secondary)]">
                    {workspace.space.partnerName ?? 'Pareja'}:{' '}
                    {workspace.space.partnerMood}
                  </span>
                )}
              </div>
              <div className="flex gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {(workspace.profile.currentMood &&
                !MOOD_PRESETS.includes(workspace.profile.currentMood)
                  ? [workspace.profile.currentMood, ...MOOD_PRESETS]
                  : MOOD_PRESETS
                ).map((mood) => {
                  const active = workspace.profile.currentMood === mood;
                  return (
                    <button
                      key={mood}
                      type="button"
                      onClick={() => void actions.updateMood(mood)}
                      className={`relative shrink-0 rounded-full px-4 py-2 text-xs font-medium transition-colors active:scale-95 ${active
                        ? 'font-semibold text-[var(--cta-ink)]'
                        : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                        }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="mood-active-pill"
                          transition={{
                            type: 'spring',
                            stiffness: 420,
                            damping: 32,
                          }}
                          className="absolute inset-0 rounded-full bg-[var(--cta-bg)]"
                        />
                      )}
                      <span className="relative z-10">{mood}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setShowCustomMoodInput((prev) => !prev)}
                  className="shrink-0 rounded-full border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                >
                  + Personalizar
                </button>
              </div>
              {showCustomMoodInput && (
                <div className="flex gap-2 pt-0.5">
                  <input
                    type="text"
                    value={customMood}
                    onChange={(e) => setCustomMood(e.target.value)}
                    placeholder="Ej. Con ganas de verte..."
                    className="min-w-0 flex-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs outline-none"
                  />
                  <button
                    type="button"
                    disabled={!customMood.trim()}
                    onClick={() => void handleSaveCustomMood()}
                    className="shrink-0 rounded-full bg-[var(--cta-bg)] px-4 py-2 text-xs font-semibold text-[var(--cta-ink)] disabled:opacity-50"
                  >
                    Guardar
                  </button>
                </div>
              )}
            </div>

            {/* Daily Prompt interactive card */}
            {todayPrompt && (
              <button
                type="button"
                onClick={() => setActiveTab('prompts')}
                className="block w-full text-left transition-transform active:scale-[0.99]"
              >
                <GlassCard className="space-y-4 p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                      PREGUNTA DEL DÍA
                    </span>
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      className="text-[#C4B5FD]"
                      aria-hidden="true"
                    >
                      <path d="M12 3l1.8 4.8L18.5 9.5l-4.7 1.7L12 16l-1.8-4.8L5.5 9.5l4.7-1.7Z" />
                      <path d="M19 16v3M17.5 17.5h3" strokeLinecap="round" />
                    </svg>
                  </div>
                  <p className="text-lg font-medium leading-snug tracking-tight text-[var(--ink-primary)]">
                    {todayPrompt.question}
                  </p>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-elevated)] px-4 py-2 text-xs font-medium text-[var(--ink-primary)]">
                    {todayPrompt.isUnlocked ? 'Ver respuestas' : 'Responder'} →
                  </span>
                </GlassCard>
              </button>
            )}

            {/* Dual Pinned Notes Bento */}
            {pinnedNotes.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-[var(--ink-primary)]">
                    Notas fijadas
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setMemoriesSubView('notes');
                      setActiveTab('memories');
                    }}
                    className="text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  >
                    Ver todas ›
                  </button>
                </div>

                <div
                  className={`grid gap-2.5 ${pinnedNotes.length > 1 ? 'grid-cols-2' : 'grid-cols-1'
                    }`}
                >
                  {pinnedNotes.map((note) => (
                    <div
                      key={note.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setPreviewNoteId(note.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setPreviewNoteId(note.id);
                        }
                      }}
                      style={
                        note.cardColor
                          ? { backgroundColor: note.cardColor }
                          : undefined
                      }
                      className="cursor-pointer space-y-1.5 rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left transition-transform active:scale-[0.98]"
                    >
                      <p className="truncate text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--aura-accent)]">
                        DE {note.authorName}
                      </p>
                      {note.title && (
                        <p className="truncate text-xs font-bold text-[var(--ink-primary)]">
                          {note.title}
                        </p>
                      )}
                      <p className="line-clamp-3 text-xs leading-relaxed text-[var(--ink-primary)]/90">
                        {note.content}
                      </p>
                      {note.doodleUrl && (
                        <div className="overflow-hidden rounded-xl bg-black/45 p-1">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={note.doodleUrl}
                            alt="Dibujo fijado"
                            className="h-20 w-full object-contain"
                          />
                        </div>
                      )}
                      {note.audioUrl && <VoiceNotePlayer src={note.audioUrl} />}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Dedicated Track Preview */}
            {latestTrack && (
              <TrackPreviewPlayer
                track={latestTrack}
                preferredApp={workspace.profile.preferredMusicApp}
                currentUserName={workspace.profile.displayName}
              />
            )}

            {/* Horizontal Recent Memories */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-[var(--ink-primary)]">
                  Recuerdos recientes
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setMemoriesSubView('memories');
                    setActiveTab('memories');
                  }}
                  className="text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                >
                  Ver todos
                </button>
              </div>
              {workspace.memories.length > 0 ? (
                <div className="grid grid-cols-2 gap-3">
                  {workspace.memories.slice(0, 4).map((memory) => (
                    <button
                      key={memory.id}
                      type="button"
                      onClick={() => {
                        setMemoriesSubView('memories');
                        setActiveTab('memories');
                      }}
                      className="group overflow-hidden rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-left transition-transform active:scale-[0.98]"
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--bg-elevated)]">
                        <MediaImage
                          src={memory.photoUrl}
                          alt={memory.title}
                          className="transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                      <div className="space-y-0.5 p-3">
                        <p className="truncate text-xs font-semibold text-[var(--ink-primary)]">
                          {memory.title}
                        </p>
                        <p className="truncate text-[11px] text-[var(--ink-secondary)]">
                          {memory.memoryDate}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <GlassCard className="flex items-center justify-between p-4">
                  <div>
                    <p className="text-sm font-semibold">Sube su primera foto</p>
                    <p className="text-xs text-[var(--ink-secondary)]">
                      Guarda un recuerdo para activar su galería.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMemoriesSubView('memories');
                      setActiveTab('memories');
                    }}
                    className="rounded-full bg-[var(--cta-bg)] px-3.5 py-1.5 text-xs font-semibold text-[var(--cta-ink)]"
                  >
                    + Subir
                  </button>
                </GlassCard>
              )}
            </div>

            {/* "Hace tiempo..." Throwback Memory */}
            {workspace.memories.length > 0 && (() => {
              const idx =
                (daySeed + throwbackOffset) % workspace.memories.length;
              const throwback = workspace.memories[idx];
              if (!throwback) {
                return null;
              }
              return (
                <GlassCard className="flex items-center justify-between gap-3 p-3.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMemoriesSubView('memories');
                      setActiveTab('memories');
                    }}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-white/10">
                      <MediaImage
                        src={throwback.photoUrl}
                        alt={throwback.title}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--aura-accent)]">
                        HACE TIEMPO...
                      </p>
                      <p className="truncate text-sm font-semibold text-[var(--ink-primary)]">
                        {throwback.title}
                      </p>
                      <p className="truncate text-[11px] text-[var(--ink-secondary)]">
                        {throwback.memoryDate}
                        {throwback.location ? ` · ${throwback.location}` : ''}
                      </p>
                    </div>
                  </button>
                  {workspace.memories.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setThrowbackOffset((prev) => prev + 1)
                      }
                      className="shrink-0 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1 text-[11px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                    >
                      Otro
                    </button>
                  )}
                </GlassCard>
              );
            })()}

            {/* Álbumes */}
            <div className="space-y-2.5">
              <p className="text-sm font-semibold text-[var(--ink-primary)]">
                Álbumes
              </p>
              {workspace.albums.length > 0 ? (
                <div className="flex gap-3 overflow-x-auto pb-2">
                  {workspace.albums.map((album) => (
                    <Folder3DCard
                      key={album.id}
                      album={album}
                      onSelect={() => {
                        setMemoriesSubView('memories');
                        setActiveTab('memories');
                      }}
                    />
                  ))}
                </div>
              ) : (
                <GlassCard className="flex items-center justify-between p-4">
                  <div>
                    <p className="text-sm font-semibold">Sin álbumes aún</p>
                    <p className="text-xs text-[var(--ink-secondary)]">
                      Crea un álbum para organizar sus viajes.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMemoriesSubView('memories');
                      setActiveTab('memories');
                    }}
                    className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-1.5 text-xs font-semibold"
                  >
                    Crear
                  </button>
                </GlassCard>
              )}
            </div>
          </section>
        )}

        {activeTab === 'prompts' && (
          <PromptsModule
            workspace={workspace}
            initialTab={promptsInitialTab}
            onAnswerPrompt={actions.answerPrompt}
            onAnswerGame={actions.answerMiniGame}
            onAddQuiz={actions.addQuizQuestion}
            onAnswerQuiz={actions.answerQuizQuestion}
            onDeleteQuiz={actions.deleteQuizQuestion}
            onSaveDoodleNote={(input) => actions.addNote(input)}
            onDoneToHome={() => setActiveTab('home')}
          />
        )}

        {activeTab === 'memories' && (
          <MemoriesModule
            key={memoriesSubView}
            workspace={workspace}
            actions={actions}
            initialSubView={memoriesSubView}
          />
        )}

        {activeTab === 'dates' && (
          <DatesCapsuleModule
            key={datesInitialTab}
            workspace={workspace}
            actions={actions}
            initialTab={datesInitialTab}
          />
        )}

        {activeTab === 'space' && (
          <SpaceConfigModule
            workspace={workspace}
            actions={actions}
            onOpenAccountSheet={() => setShowAccountSheet(true)}
          />
        )}
      </div>
    </PullToRefresh>

    {/* Glassmorphism Bottom Dock (estilo Stitch con iconos vectoriales) */}
    <nav
      aria-label="Navegación principal"
      className="fixed inset-x-0 bottom-4 z-30 mx-auto w-[calc(100%-2rem)] max-w-[398px] rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-glass)] px-2 py-2 shadow-[0_16px_40px_rgba(0,0,0,0.65)] backdrop-blur-2xl"
    >
      <div className="grid grid-cols-5 gap-1 text-center text-[10px] font-medium">
        {(
          [
            { id: 'home', label: 'Inicio' },
            { id: 'prompts', label: 'Explorar' },
            { id: 'memories', label: 'Recuerdos' },
            { id: 'dates', label: 'Fechas' },
            { id: 'space', label: 'Espacio' },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                if (tab.id === 'memories') {
                  setMemoriesSubView('hub');
                }
                if (tab.id === 'dates') {
                  setDatesInitialTab('hub');
                }
                setActiveTab(tab.id);
              }}
              className={`relative flex flex-col items-center gap-1 rounded-2xl py-1.5 transition-colors ${active
                ? 'font-semibold text-[var(--ink-primary)]'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink-secondary)]'
                }`}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={active ? 2.1 : 1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                {tab.id === 'home' && (
                  <path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />
                )}
                {tab.id === 'prompts' && (
                  <>
                    <circle cx="12" cy="12" r="9" />
                    <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
                  </>
                )}
                {tab.id === 'memories' && (
                  <>
                    <rect x="3" y="4" width="18" height="16" rx="3" />
                    <circle cx="8.5" cy="9.5" r="1.5" />
                    <path d="M21 15l-4.5-4.5a2 2 0 0 0-2.8 0L6 18" />
                  </>
                )}
                {tab.id === 'dates' && (
                  <>
                    <rect x="3" y="5" width="18" height="16" rx="3" />
                    <path d="M16 3v4M8 3v4M3 10h18" />
                  </>
                )}
                {tab.id === 'space' && (
                  <path d="M12 20.5s-7.5-4.7-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 3.1c0 5.5-7.5 10.2-7.5 10.2Z" />
                )}
              </svg>
              <span>{tab.label}</span>
              {active && (
                <motion.span
                  layoutId="dock-active-dot"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="h-1 w-1 rounded-full bg-[var(--ink-primary)]"
                />
              )}
            </button>
          );
        })}
      </div>
    </nav>

    {/* Immersive Wrapped Stories Engine */}
    {wrappedChapter !== null && (
      <WrappedStoryEngine
        workspace={workspace}
        initialChapter={wrappedChapter}
        initialScope={wrappedScope}
        onClose={() => setWrappedChapter(null)}
      />
    )}

    <NotePreviewModal
      note={workspace.notes.find((n) => n.id === previewNoteId) ?? null}
      onClose={() => setPreviewNoteId(null)}
      onReact={(id, next) => actions.reactToNote(id, next)}
      onTogglePin={(id) => actions.togglePinNote(id)}
      onDelete={(id) => actions.deleteNote(id)}
    />

    {/* Personal Account, Aura, Music App & Privacy Sheet */}
    <AccountProfileSheet
      isOpen={showAccountSheet}
      workspace={workspace}
      actions={actions}
      onClose={() => setShowAccountSheet(false)}
    />

    {/* Quick Partner Invite Sheet */}
    <BottomSheet
      isOpen={showInviteSheet}
      title={`Invitar a ${workspace.space.spaceName}`}
      onClose={() => setShowInviteSheet(false)}
    >
      <div className="space-y-4">
        <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
          Aún falta tu pareja por integrarse a este espacio. Comparte este código para que se una y active las notas duales y preguntas juntos.
        </p>
        <div className="flex items-center gap-2.5">
          <div className="flex-1 rounded-full bg-[var(--bg-elevated)] px-4 py-2.5 text-center text-sm font-bold tracking-wider text-[var(--ink-primary)]">
            {workspace.space.inviteCode}
          </div>
          <button
            type="button"
            onClick={() => void handleCopyQuickCode()}
            className="shrink-0 rounded-full bg-[var(--cta-bg)] px-5 py-2.5 text-xs font-semibold text-[var(--cta-ink)] transition-transform active:scale-95"
          >
            {copiedQuickCode ? 'Copiado' : 'Copiar'}
          </button>
        </div>
        <a
          href={whatsappInviteUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-3 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:border-white/25"
        >
          Enviar invitación por WhatsApp ↗
        </a>
      </div>
    </BottomSheet>

    {isPinLocked && <AppPinLock onUnlocked={() => setIsPinLocked(false)} />}
  </main>
);
}
