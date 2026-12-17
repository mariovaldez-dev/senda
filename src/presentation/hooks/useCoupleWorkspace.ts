'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  AuraId,
  CoupleSpace,
  CoupleSpacePreview,
  CoupleWorkspaceSnapshot,
  GiftIdea,
  ImportantDate,
  Memory,
  MusicAppId,
  PlanCategory,
  SharedTrack,
} from '@/domain/entities';
import type {
  CreateCoupleSpaceInput,
  JoinCoupleSpaceInput,
} from '@/domain/repositories';
import { createSupabaseBrowserClient } from '@/infrastructure/supabase/browser-client';
import { isSupabaseConfigured } from '@/infrastructure/supabase/env';
import { SupabaseCoupleWorkspaceRepository } from '@/infrastructure/supabase/supabase-couple-repository';

export interface AuthUserSummary {
  readonly email: string;
  readonly fullName?: string;
  readonly avatarUrl?: string;
}

export interface CoupleWorkspaceActions {
  readonly signInWithGoogle: () => Promise<void>;
  readonly signOut: () => Promise<void>;
  readonly refreshWorkspace: () => Promise<void>;
  readonly deleteAccount: () => Promise<void>;
  readonly previewSpaceByCode: (
    code: string,
  ) => Promise<CoupleSpacePreview | null>;
  readonly createSpace: (input: CreateCoupleSpaceInput) => Promise<void>;
  readonly joinSpace: (input: JoinCoupleSpaceInput) => Promise<void>;
  readonly updateAura: (aura: AuraId) => Promise<void>;
  readonly updateMood: (mood: string) => Promise<void>;
  readonly updatePreferredMusicApp: (app: MusicAppId) => Promise<void>;
  readonly updateSpaceDetails: (
    patch: Partial<Pick<CoupleSpace, 'spaceName' | 'anniversaryDate'>>,
  ) => Promise<void>;
  readonly rotateInviteCode: () => Promise<string>;
  readonly addNote: (input: {
    readonly title?: string;
    readonly cardColor?: string;
    readonly content: string;
    readonly isPinned: boolean;
    readonly unlockAt?: string;
    readonly audioUrl?: string;
    readonly doodleUrl?: string;
  }) => Promise<void>;
  readonly sendThinkingPulse: (note?: string) => Promise<void>;
  readonly togglePinNote: (noteId: string) => Promise<void>;
  readonly answerPrompt: (promptId: string, answer: string) => Promise<void>;
  readonly addMemory: (
    input: Omit<Memory, 'id' | 'coupleSpaceId'>,
  ) => Promise<void>;
  readonly createAlbum: (input: {
    readonly title: string;
    readonly subtitle?: string;
  }) => Promise<void>;
  readonly addImportantDate: (
    input: Omit<ImportantDate, 'id' | 'coupleSpaceId'>,
  ) => Promise<void>;
  readonly addGiftIdea: (
    input: Omit<GiftIdea, 'id' | 'coupleSpaceId' | 'createdBy'>,
  ) => Promise<void>;
  readonly addSharedTrack: (
    input: Omit<
      SharedTrack,
      'id' | 'coupleSpaceId' | 'createdAt' | 'dedicatedByName'
    >,
  ) => Promise<void>;
  readonly addWishCapsule: (input: {
    readonly wishText: string;
    readonly unlockDate: string;
  }) => Promise<void>;
  readonly addPlan: (input: {
    readonly title: string;
    readonly category: PlanCategory;
  }) => Promise<void>;
  readonly togglePlanCompleted: (planId: string) => Promise<void>;
  readonly deletePlan: (planId: string) => Promise<void>;
  readonly updateMemory: (
    memoryId: string,
    patch: {
      readonly title: string;
      readonly story: string;
      readonly location?: string;
      readonly latitude?: number | null;
      readonly longitude?: number | null;
      readonly memoryDate: string;
      readonly albumId?: string | null;
    },
  ) => Promise<void>;
  readonly deleteMemory: (memoryId: string) => Promise<void>;
  readonly toggleMemoryFavorite: (memoryId: string) => Promise<void>;
  readonly deleteNote: (noteId: string) => Promise<void>;
  readonly reactToNote: (noteId: string, reaction: string | null) => Promise<void>;
  readonly deleteImportantDate: (dateId: string) => Promise<void>;
  readonly deleteGiftIdea: (giftId: string) => Promise<void>;
  readonly deleteWishCapsule: (wishId: string) => Promise<void>;
  readonly updateAlbum: (
    albumId: string,
    patch: { readonly title: string; readonly subtitle?: string },
  ) => Promise<void>;
  readonly deleteAlbum: (albumId: string) => Promise<void>;
  readonly answerMiniGame: (
    gameId: string,
    selectedOption: string,
  ) => Promise<void>;
  readonly addQuizQuestion: (input: {
    readonly question: string;
    readonly options: readonly string[];
    readonly correctIndex: number;
  }) => Promise<void>;
  readonly answerQuizQuestion: (
    quizId: string,
    guessIndex: number,
  ) => Promise<void>;
  readonly deleteQuizQuestion: (quizId: string) => Promise<void>;
  readonly addTracker: (title: string, lastEventAt?: string) => Promise<void>;
  readonly resetTracker: (trackerId: string) => Promise<void>;
  readonly deleteTracker: (trackerId: string) => Promise<void>;
  readonly addCoupon: (input: {
    readonly title: string;
    readonly description?: string;
  }) => Promise<void>;
  readonly redeemCoupon: (couponId: string, title: string) => Promise<void>;
  readonly deleteCoupon: (couponId: string) => Promise<void>;
}

/**
 * Manages the active multi-tenant couple workspace backed by Supabase & Realtime.
 */
export function useCoupleWorkspace(): {
  readonly workspace: CoupleWorkspaceSnapshot | null;
  readonly isLoading: boolean;
  readonly authUser: AuthUserSummary | null;
  readonly actions: CoupleWorkspaceActions;
} {
  const supabaseReady = isSupabaseConfigured();
  const repository = useMemo(
    () => (supabaseReady ? new SupabaseCoupleWorkspaceRepository() : null),
    [supabaseReady],
  );

  const [authUser, setAuthUser] = useState<AuthUserSummary | null>(null);
  const [workspace, setWorkspace] = useState<CoupleWorkspaceSnapshot | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);

  const syncWorkspace = useCallback(async () => {
    if (!repository) {
      return;
    }
    const active = await repository.getActiveWorkspace();
    setWorkspace(active);
  }, [repository]);

  useEffect(() => {
    let cancelled = false;

    const bootstrap = async () => {
      if (!supabaseReady || !repository) {
        if (!cancelled) {
          setIsLoading(false);
        }
        return;
      }

      const client = createSupabaseBrowserClient();
      const urlParams = new URLSearchParams(window.location.search);
      const oauthCode = urlParams.get('code');

      if (oauthCode) {
        await client.auth.exchangeCodeForSession(oauthCode);
        window.history.replaceState({}, '', window.location.pathname);
      }

      const { data: sessionData } = await client.auth.getSession();
      let user = sessionData.session?.user ?? null;
      if (!user) {
        const { data: userData } = await client.auth.getUser();
        user = userData.user ?? null;
      }

      const nextAuthUser: AuthUserSummary | null = user?.email
        ? {
            email: user.email,
            fullName:
              (user.user_metadata?.full_name as string | undefined) ??
              (user.user_metadata?.name as string | undefined),
            avatarUrl: user.user_metadata?.avatar_url as string | undefined,
          }
        : null;

      if (!cancelled) {
        setAuthUser(nextAuthUser);
        const active = nextAuthUser ? await repository.getActiveWorkspace() : null;
        if (!cancelled) {
          setWorkspace(active);
          setIsLoading(false);
        }
      }
    };

    void bootstrap();

    if (!supabaseReady || !repository) {
      return () => {
        cancelled = true;
      };
    }

    const client = createSupabaseBrowserClient();
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, session) => {
      const user = session?.user ?? null;
      const nextAuthUser: AuthUserSummary | null = user?.email
        ? {
            email: user.email,
            fullName:
              (user.user_metadata?.full_name as string | undefined) ??
              (user.user_metadata?.name as string | undefined),
            avatarUrl: user.user_metadata?.avatar_url as string | undefined,
          }
        : null;
      setAuthUser(nextAuthUser);
      if (!nextAuthUser) {
        setWorkspace(null);
        return;
      }
      void repository.getActiveWorkspace().then((active) => {
        if (!cancelled) {
          setWorkspace(active);
        }
      });
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [repository, supabaseReady]);

  useEffect(() => {
    const aura = workspace?.profile.activeAura ?? 'obsidian_violet';
    document.documentElement.dataset.aura = aura;
  }, [workspace?.profile.activeAura]);

  useEffect(() => {
    const spaceId = workspace?.space.id;
    if (!supabaseReady || !authUser || !spaceId) {
      return undefined;
    }

    const client = createSupabaseBrowserClient();
    let syncTimer: number | null = null;
    const scheduleSync = () => {
      if (syncTimer !== null) {
        window.clearTimeout(syncTimer);
      }
      syncTimer = window.setTimeout(() => {
        syncTimer = null;
        void syncWorkspace();
      }, 250);
    };

    const channel = client
      .channel(`space-sync-${spaceId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          filter: `couple_space_id=eq.${spaceId}`,
        },
        scheduleSync,
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'couple_spaces',
          filter: `id=eq.${spaceId}`,
        },
        scheduleSync,
      )
      .subscribe();

    return () => {
      if (syncTimer !== null) {
        window.clearTimeout(syncTimer);
      }
      void client.removeChannel(channel);
    };
  }, [authUser, supabaseReady, syncWorkspace, workspace?.space.id]);

  const notifyPartner = useCallback(
    (title: string, body: string, url = '/') => {
      if (!supabaseReady || !authUser) {
        return;
      }
      void fetch('/api/push/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, body, url }),
      }).catch(() => undefined);
    },
    [authUser, supabaseReady],
  );

  const senderName = workspace?.profile.displayName ?? 'Tu pareja';

  const actions = useMemo<CoupleWorkspaceActions>(
    () => ({
      signInWithGoogle: async () => {
        if (!supabaseReady) {
          return;
        }
        const client = createSupabaseBrowserClient();
        await client.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: `${window.location.origin}/auth/callback`,
          },
        });
      },
      refreshWorkspace: async () => {
        await syncWorkspace();
      },
      signOut: async () => {
        if (supabaseReady) {
          const client = createSupabaseBrowserClient();
          await client.auth.signOut();
        }
        setAuthUser(null);
        setWorkspace(null);
      },
      deleteAccount: async () => {
        const response = await fetch('/api/account/delete', {
          method: 'POST',
        });
        if (!response.ok) {
          const payload = (await response.json().catch(() => ({}))) as {
            readonly error?: string;
          };
          throw new Error(payload.error ?? 'No se pudo eliminar la cuenta.');
        }
        if (supabaseReady) {
          const client = createSupabaseBrowserClient();
          await client.auth.signOut();
        }
        setAuthUser(null);
        setWorkspace(null);
      },
      previewSpaceByCode: async (code) => {
        if (!repository) {
          return null;
        }
        return repository.previewSpaceByCode(code);
      },
      createSpace: async (input) => {
        if (!repository) {
          throw new Error('Supabase no está configurado.');
        }
        const created = await repository.createSpace(input);
        setWorkspace(created);
      },
      joinSpace: async (input) => {
        if (!repository) {
          throw new Error('Supabase no está configurado.');
        }
        const joined = await repository.joinSpace(input);
        setWorkspace(joined);
      },
      updateAura: async (aura) => {
        if (!repository) {
          return;
        }
        await repository.updateAura(aura);
        await syncWorkspace();
      },
      updateMood: async (mood) => {
        if (!repository) {
          return;
        }
        await repository.updateMood(mood);
        await syncWorkspace();
        notifyPartner(
          `${senderName} actualizó su estado`,
          `Hoy se siente: ${mood}`,
        );
      },
      updatePreferredMusicApp: async (app) => {
        if (!repository) {
          return;
        }
        await repository.updatePreferredMusicApp(app);
        await syncWorkspace();
      },
      updateSpaceDetails: async (patch) => {
        if (!repository) {
          return;
        }
        await repository.updateSpaceDetails(patch);
        await syncWorkspace();
      },
      rotateInviteCode: async () => {
        if (!repository) {
          throw new Error('Supabase no está configurado.');
        }
        const nextCode = await repository.rotateInviteCode();
        await syncWorkspace();
        return nextCode;
      },
      addNote: async (input) => {
        if (!repository) {
          return;
        }
        await repository.addNote(input);
        await syncWorkspace();
        notifyPartner(
          input.doodleUrl
            ? `${senderName} te envió un dibujo`
            : input.audioUrl
              ? `${senderName} te envió una nota de voz`
              : input.isPinned
                ? `${senderName} fijó una nota en Inicio`
                : `Nueva nota de ${senderName}`,
          input.audioUrl
            ? 'Escúchala cuando tengas un momento.'
            : 'Abre Senda para verlo.',
          '/?tab=memories&sub=notes',
        );
      },
      sendThinkingPulse: async (note) => {
        if (!repository) {
          return;
        }
        await repository.sendThinkingPulse(note);
        await syncWorkspace();
        notifyPartner(
          `${senderName} está pensando en ti`,
          note?.trim() ? note.trim() : 'Te mandó un toque desde Senda.',
          '/?tab=home',
        );
      },
      togglePinNote: async (noteId) => {
        if (!repository) {
          return;
        }
        await repository.togglePinNote(noteId);
        await syncWorkspace();
      },
      answerPrompt: async (promptId, answer) => {
        if (!repository) {
          return;
        }
        await repository.answerPrompt(promptId, answer);
        await syncWorkspace();
        notifyPartner(
          `${senderName} ya respondió hoy`,
          'Contesta para revelar su respuesta.',
          '/?tab=prompts',
        );
      },
      addMemory: async (input) => {
        if (!repository) {
          return;
        }
        await repository.addMemory(input);
        await syncWorkspace();
        notifyPartner(
          `Nuevo recuerdo con ${senderName}`,
          `Agregó "${input.title}" a su espacio.`,
          '/?tab=memories',
        );
      },
      createAlbum: async (input) => {
        if (!repository) {
          return;
        }
        await repository.createAlbum(input);
        await syncWorkspace();
      },
      addImportantDate: async (input) => {
        if (!repository) {
          return;
        }
        await repository.addImportantDate(input);
        await syncWorkspace();
        notifyPartner(
          'Nueva fecha especial',
          `${senderName} agregó "${input.title}".`,
          '/?tab=dates',
        );
      },
      addGiftIdea: async (input) => {
        if (!repository) {
          return;
        }
        await repository.addGiftIdea(input);
        await syncWorkspace();
      },
      addSharedTrack: async (input) => {
        if (!repository) {
          return;
        }
        await repository.addSharedTrack(input);
        await syncWorkspace();
        notifyPartner(
          `${senderName} te dedicó ${input.trackName}`,
          input.dedicationNote
            ? `"${input.dedicationNote}" — ${input.artistName}`
            : `${input.artistName} · Escúchala en Senda`,
          '/?tab=memories&sub=music',
        );
      },
      addWishCapsule: async (input) => {
        if (!repository) {
          return;
        }
        await repository.addWishCapsule(input);
        await syncWorkspace();
      },
      addPlan: async (input) => {
        if (!repository) {
          return;
        }
        await repository.addPlan(input);
        await syncWorkspace();
        notifyPartner(
          'Nuevo plan por hacer',
          `${senderName} propuso: "${input.title.trim()}"`,
          '/?tab=dates&sub=plans',
        );
      },
      togglePlanCompleted: async (planId) => {
        if (!repository) {
          return;
        }
        await repository.togglePlanCompleted(planId);
        await syncWorkspace();
      },
      deletePlan: async (planId) => {
        if (!repository) {
          return;
        }
        await repository.deletePlan(planId);
        await syncWorkspace();
      },
      updateMemory: async (memoryId, patch) => {
        if (!repository) {
          return;
        }
        await repository.updateMemory(memoryId, patch);
        await syncWorkspace();
      },
      deleteMemory: async (memoryId) => {
        if (!repository) {
          return;
        }
        await repository.deleteMemory(memoryId);
        await syncWorkspace();
      },
      toggleMemoryFavorite: async (memoryId) => {
        if (!repository) {
          return;
        }
        const isFav = await repository.toggleMemoryFavorite(memoryId);
        await syncWorkspace();
        if (isFav) {
          notifyPartner(
            'Recuerdo favorito',
            `A ${senderName} le encantó un recuerdo.`,
            '/?tab=memories',
          );
        }
      },
      deleteNote: async (noteId) => {
        if (!repository) {
          return;
        }
        await repository.deleteNote(noteId);
        await syncWorkspace();
      },
      reactToNote: async (noteId, reaction) => {
        if (!repository) {
          return;
        }
        await repository.reactToNote(noteId, reaction);
        await syncWorkspace();
        if (reaction) {
          notifyPartner(
            `${senderName} reaccionó a tu nota`,
            `Dejó ${reaction} en tu nota.`,
            '/?tab=memories&sub=notes',
          );
        }
      },
      deleteImportantDate: async (dateId) => {
        if (!repository) {
          return;
        }
        await repository.deleteImportantDate(dateId);
        await syncWorkspace();
      },
      deleteGiftIdea: async (giftId) => {
        if (!repository) {
          return;
        }
        await repository.deleteGiftIdea(giftId);
        await syncWorkspace();
      },
      deleteWishCapsule: async (wishId) => {
        if (!repository) {
          return;
        }
        await repository.deleteWishCapsule(wishId);
        await syncWorkspace();
      },
      updateAlbum: async (albumId, patch) => {
        if (!repository) {
          return;
        }
        await repository.updateAlbum(albumId, patch);
        await syncWorkspace();
      },
      deleteAlbum: async (albumId) => {
        if (!repository) {
          return;
        }
        await repository.deleteAlbum(albumId);
        await syncWorkspace();
      },
      answerMiniGame: async (gameId, selectedOption) => {
        if (!repository) {
          return;
        }
        await repository.answerMiniGame(gameId, selectedOption);
        await syncWorkspace();
        notifyPartner(
          `${senderName} jugó una ronda`,
          'Elige tu opción para ver si coincidieron.',
          '/?tab=prompts&sub=games',
        );
      },
      addQuizQuestion: async (input) => {
        if (!repository) {
          return;
        }
        await repository.addQuizQuestion(input);
        await syncWorkspace();
        notifyPartner(
          `${senderName} creó una pregunta de quiz`,
          '¿Qué tanto conoces a tu pareja?',
          '/?tab=prompts&sub=games',
        );
      },
      answerQuizQuestion: async (quizId, guessIndex) => {
        if (!repository) {
          return;
        }
        await repository.answerQuizQuestion(quizId, guessIndex);
        await syncWorkspace();
      },
      deleteQuizQuestion: async (quizId) => {
        if (!repository) {
          return;
        }
        await repository.deleteQuizQuestion(quizId);
        await syncWorkspace();
      },
      addTracker: async (title, lastEventAt) => {
        if (!repository) {
          return;
        }
        await repository.addTracker(title, lastEventAt);
        await syncWorkspace();
      },
      resetTracker: async (trackerId) => {
        if (!repository) {
          return;
        }
        await repository.resetTracker(trackerId);
        await syncWorkspace();
      },
      deleteTracker: async (trackerId) => {
        if (!repository) {
          return;
        }
        await repository.deleteTracker(trackerId);
        await syncWorkspace();
      },
      addCoupon: async (input) => {
        if (!repository) {
          return;
        }
        await repository.addCoupon(input);
        await syncWorkspace();
        notifyPartner(
          `${senderName} te regaló un vale`,
          input.title,
          '/?tab=dates&sub=coupons',
        );
      },
      redeemCoupon: async (couponId, title) => {
        if (!repository) {
          return;
        }
        await repository.redeemCoupon(couponId);
        await syncWorkspace();
        notifyPartner(
          `${senderName} canjeó tu vale`,
          title,
          '/?tab=dates&sub=coupons',
        );
      },
      deleteCoupon: async (couponId) => {
        if (!repository) {
          return;
        }
        await repository.deleteCoupon(couponId);
        await syncWorkspace();
      },
    }),
    [notifyPartner, repository, senderName, supabaseReady, syncWorkspace],
  );

  return {
    workspace,
    isLoading,
    authUser,
    actions,
  };
}
