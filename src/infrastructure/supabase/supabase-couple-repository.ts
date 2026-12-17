import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  Album3D,
  AuraId,
  CoupleGameAnswer,
  CouplePlan,
  CoupleSpace,
  CoupleSpacePreview,
  CoupleWorkspaceSnapshot,
  DailyPrompt,
  GiftIdea,
  ImportantDate,
  Memory,
  MusicAppId,
  Note,
  PlanCategory,
  SharedTrack,
  UserProfile,
  WishCapsule,
} from '@/domain/entities';
import type {
  CreateCoupleSpaceInput,
  ICoupleWorkspaceRepository,
  JoinCoupleSpaceInput,
} from '@/domain/repositories';
import { createSupabaseBrowserClient } from './browser-client';

interface SpaceRow {
  readonly id: string;
  readonly invite_code: string;
  readonly space_name: string;
  readonly anniversary_date: string;
  readonly relationship_status: CoupleSpace['relationshipStatus'];
  readonly cover_photo_url: string | null;
  readonly shared_interests: string[];
  readonly plan: 'free' | 'pro';
  readonly streak_days: number;
  readonly last_pulse_by: string | null;
  readonly last_pulse_at: string | null;
}

interface ProfileRow {
  readonly id: string;
  readonly email: string | null;
  readonly display_name: string;
  readonly avatar_url: string | null;
  readonly birthday: string | null;
  readonly interests: string[];
  readonly preferred_music_app: MusicAppId;
  readonly active_aura: AuraId;
  readonly current_mood: string | null;
}

/**
 * Multi-Tenant Supabase Postgres & RPC repository implementing ICoupleWorkspaceRepository.
 */
export class SupabaseCoupleWorkspaceRepository
  implements ICoupleWorkspaceRepository
{
  private readonly client: SupabaseClient;

  constructor(client?: SupabaseClient) {
    this.client = client ?? createSupabaseBrowserClient();
  }

  private async getAuthenticatedUserId(): Promise<string> {
    const { data, error } = await this.client.auth.getUser();
    if (error || !data.user) {
      throw new Error('Debes iniciar sesión con Google primero.');
    }
    return data.user.id;
  }

  private async getActiveSpaceId(userId: string): Promise<string | null> {
    const { data } = await this.client
      .from('couple_members')
      .select('couple_space_id')
      .eq('user_id', userId)
      .eq('status', 'active')
      .limit(1)
      .maybeSingle();

    return (data?.couple_space_id as string | undefined) ?? null;
  }

  async getActiveWorkspace(): Promise<CoupleWorkspaceSnapshot | null> {
    const { data: authData } = await this.client.auth.getUser();
    const user = authData.user;
    if (!user) {
      return null;
    }

    const spaceId = await this.getActiveSpaceId(user.id);
    if (!spaceId) {
      return null;
    }

    const [
      profileRes,
      spaceRes,
      membersRes,
      albumsRes,
      memoriesRes,
      notesRes,
      promptsRes,
      answersRes,
      datesRes,
      giftsRes,
      tracksRes,
      wishesRes,
      plansRes,
      gameAnswersRes,
    ] = await Promise.all([
      this.client.from('profiles').select('*').eq('id', user.id).single(),
      this.client.from('couple_spaces').select('*').eq('id', spaceId).single(),
      this.client
        .from('couple_members')
        .select('user_id, profiles(display_name, current_mood)')
        .eq('couple_space_id', spaceId)
        .eq('status', 'active'),
      this.client.from('albums_3d').select('*').eq('couple_space_id', spaceId),
      this.client
        .from('memories')
        .select('*')
        .eq('couple_space_id', spaceId)
        .order('memory_date', { ascending: false }),
      this.client
        .from('notes')
        .select('*, profiles(display_name)')
        .eq('couple_space_id', spaceId)
        .order('is_pinned', { ascending: false })
        .order('created_at', { ascending: false }),
      this.client.from('daily_prompts').select('*').eq('is_active', true).limit(10),
      this.client
        .from('prompt_answers')
        .select('*')
        .eq('couple_space_id', spaceId)
        .order('prompt_date', { ascending: false }),
      this.client
        .from('important_dates')
        .select('*')
        .eq('couple_space_id', spaceId)
        .order('target_date', { ascending: true }),
      this.client
        .from('gift_ideas')
        .select('*')
        .eq('couple_space_id', spaceId)
        .order('created_at', { ascending: false }),
      this.client
        .from('shared_tracks')
        .select('*, profiles(display_name)')
        .eq('couple_space_id', spaceId)
        .order('created_at', { ascending: false }),
      this.client
        .from('wish_capsules')
        .select('*, profiles(display_name)')
        .eq('couple_space_id', spaceId)
        .order('unlock_date', { ascending: true }),
      this.client
        .from('couple_plans')
        .select('*')
        .eq('couple_space_id', spaceId)
        .order('is_completed', { ascending: true })
        .order('created_at', { ascending: false }),
      this.client
        .from('couple_game_answers')
        .select('*')
        .eq('couple_space_id', spaceId),
    ]);

    if (profileRes.error || spaceRes.error || !profileRes.data || !spaceRes.data) {
      return null;
    }

    const p = profileRes.data as ProfileRow;
    const s = spaceRes.data as SpaceRow;
    const memberRows = (membersRes.data ?? []) as ReadonlyArray<{
      readonly user_id: string;
      readonly profiles?: {
        readonly display_name?: string;
        readonly current_mood?: string | null;
      } | null;
    }>;
    const partnerMember = memberRows.find((m) => m.user_id !== user.id);
    const partnerName = partnerMember?.profiles?.display_name ?? 'Tu pareja';
    const partnerMood = partnerMember?.profiles?.current_mood ?? undefined;

    const profile: UserProfile = {
      id: p.id,
      email: p.email ?? user.email,
      displayName: p.display_name,
      avatarUrl: p.avatar_url ?? undefined,
      birthday: p.birthday ?? undefined,
      interests: p.interests ?? [],
      preferredMusicApp: p.preferred_music_app,
      activeAura: p.active_aura,
      currentMood: p.current_mood ?? undefined,
    };

    const space: CoupleSpace = {
      id: s.id,
      inviteCode: s.invite_code,
      spaceName: s.space_name,
      anniversaryDate: s.anniversary_date,
      relationshipStatus: s.relationship_status,
      coverPhotoUrl: s.cover_photo_url ?? undefined,
      sharedInterests: s.shared_interests ?? [],
      plan: s.plan,
      streakDays: s.streak_days,
      partnerName,
      partnerMood,
      isPartnerConnected: memberRows.length >= 2,
      lastPulseBy: s.last_pulse_by ?? undefined,
      lastPulseAt: s.last_pulse_at ?? undefined,
    };

    const memories: Memory[] = (memoriesRes.data ?? []).map((row) => ({
      id: row.id as string,
      coupleSpaceId: row.couple_space_id as string,
      albumId: (row.album_id as string | null) ?? undefined,
      title: row.title as string,
      story: (row.story as string) ?? '',
      photoUrl: row.photo_url as string,
      beforePhotoUrl: (row.before_photo_url as string | null) ?? undefined,
      tag: row.tag as Memory['tag'],
      moodColor: (row.mood_color as string) ?? '#F2A388',
      location: (row.location as string | null) ?? undefined,
      memoryDate: row.memory_date as string,
      isFavorite: Boolean(row.is_favorite),
    }));

    const albums: Album3D[] = (albumsRes.data ?? []).map((row) => ({
      id: row.id as string,
      coupleSpaceId: row.couple_space_id as string,
      title: row.title as string,
      subtitle: (row.subtitle as string | null) ?? 'Álbum compartido',
      coverPhotos: (row.cover_photos as string[]) ?? [],
      itemCount: memories.filter((m) => m.albumId === row.id).length,
    }));

    const notes: Note[] = (notesRes.data ?? []).map((row) => ({
      id: row.id as string,
      coupleSpaceId: row.couple_space_id as string,
      authorId: row.author_id as string,
      authorName:
        (row.profiles as { readonly display_name?: string } | null)
          ?.display_name ?? 'Pareja',
      title: (row.title as string | null) ?? undefined,
      cardColor: (row.card_color as string | null) ?? undefined,
      content: row.content as string,
      isPinned: Boolean(row.is_pinned),
      unlockAt: (row.unlock_at as string | null) ?? undefined,
      audioUrl: (row.audio_url as string | null) ?? undefined,
      reaction: (row.reaction as string | null) ?? undefined,
      createdAt: row.created_at as string,
    }));

    const answers = (answersRes.data ?? []) as ReadonlyArray<{
      readonly prompt_id: string;
      readonly user_id: string;
      readonly answer: string;
    }>;

    const prompts: DailyPrompt[] = (promptsRes.data ?? []).map((row) => {
      const promptId = row.id as string;
      const myAns = answers.find(
        (a) => a.prompt_id === promptId && a.user_id === user.id,
      );
      const partnerAns = answers.find(
        (a) => a.prompt_id === promptId && a.user_id !== user.id,
      );
      return {
        id: promptId,
        question: row.question as string,
        category: (row.category as string) ?? 'general',
        isUnlocked: Boolean(myAns && partnerAns),
        myAnswer: myAns?.answer,
        partnerAnswer: partnerAns?.answer,
        partnerName,
      };
    });

    const importantDates: ImportantDate[] = (datesRes.data ?? []).map((row) => ({
      id: row.id as string,
      coupleSpaceId: row.couple_space_id as string,
      title: row.title as string,
      targetDate: row.target_date as string,
      category: row.category as ImportantDate['category'],
      photoUrl: (row.photo_url as string | null) ?? undefined,
    }));

    const giftIdeas: GiftIdea[] = (giftsRes.data ?? []).map((row) => ({
      id: row.id as string,
      coupleSpaceId: row.couple_space_id as string,
      importantDateId: (row.important_date_id as string | null) ?? undefined,
      title: row.title as string,
      notes: (row.notes as string | null) ?? undefined,
      imageUrl: (row.image_url as string | null) ?? undefined,
      isSecret: Boolean(row.is_secret),
      createdBy: row.created_by as string,
    }));

    const sharedTracks: SharedTrack[] = (tracksRes.data ?? []).map((row) => ({
      id: row.id as string,
      coupleSpaceId: row.couple_space_id as string,
      memoryId: (row.memory_id as string | null) ?? undefined,
      trackName: row.track_name as string,
      artistName: row.artist_name as string,
      artworkUrl: (row.artwork_url as string | null) ?? undefined,
      previewUrl: (row.preview_url as string | null) ?? undefined,
      spotifyUrl: (row.spotify_url as string | null) ?? undefined,
      appleMusicUrl: (row.apple_music_url as string | null) ?? undefined,
      amazonMusicUrl: (row.amazon_music_url as string | null) ?? undefined,
      dedicationNote: (row.dedication_note as string | null) ?? undefined,
      dedicatedByName:
        (row.profiles as { readonly display_name?: string } | null)
          ?.display_name ?? 'Pareja',
      createdAt: row.created_at as string,
    }));

    const wishCapsules: WishCapsule[] = (wishesRes.data ?? []).map((row) => ({
      id: row.id as string,
      coupleSpaceId: row.couple_space_id as string,
      authorName:
        (row.profiles as { readonly display_name?: string } | null)
          ?.display_name ?? space.spaceName,
      wishText: row.wish_text as string,
      unlockDate: row.unlock_date as string,
      isUnlocked: Boolean(row.is_unlocked),
    }));

    const plans: CouplePlan[] = (plansRes.data ?? []).map((row) => ({
      id: row.id as string,
      coupleSpaceId: row.couple_space_id as string,
      title: row.title as string,
      category: row.category as PlanCategory,
      isCompleted: Boolean(row.is_completed),
      completedAt: (row.completed_at as string | null) ?? undefined,
      createdAt: row.created_at as string,
    }));

    const rawGameRows = (gameAnswersRes.data ?? []) as ReadonlyArray<{
      readonly game_id: string;
      readonly user_id: string;
      readonly selected_option: string;
    }>;
    const gameIds = Array.from(new Set(rawGameRows.map((r) => r.game_id)));
    const gameAnswers: CoupleGameAnswer[] = gameIds.map((gameId) => {
      const mine = rawGameRows.find(
        (r) => r.game_id === gameId && r.user_id === user.id,
      );
      const partner = rawGameRows.find(
        (r) => r.game_id === gameId && r.user_id !== user.id,
      );
      const isUnlocked = Boolean(mine && partner);
      return {
        gameId,
        myOption: mine?.selected_option,
        partnerOption: isUnlocked ? partner?.selected_option : undefined,
        partnerName: partnerName ?? 'Tu pareja',
        isUnlocked,
        isMatched: Boolean(
          isUnlocked && mine?.selected_option === partner?.selected_option,
        ),
      };
    });

    return {
      profile,
      space,
      albums,
      memories,
      notes,
      prompts,
      importantDates,
      giftIdeas,
      sharedTracks,
      wishCapsules,
      plans,
      gameAnswers,
    };
  }

  async previewSpaceByCode(
    inviteCode: string,
  ): Promise<CoupleSpacePreview | null> {
    const { data, error } = await this.client.rpc(
      'get_couple_space_preview_by_code',
      { p_invite_code: inviteCode },
    );
    if (error || !Array.isArray(data) || data.length === 0) {
      return null;
    }
    const row = data[0] as {
      readonly space_id: string;
      readonly space_name: string;
      readonly anniversary_date: string;
      readonly cover_photo_url: string | null;
      readonly member_count: number;
    };
    return {
      spaceId: row.space_id,
      spaceName: row.space_name,
      anniversaryDate: row.anniversary_date,
      coverPhotoUrl: row.cover_photo_url ?? undefined,
      memberCount: Number(row.member_count ?? 1),
    };
  }

  async createSpace(
    input: CreateCoupleSpaceInput,
  ): Promise<CoupleWorkspaceSnapshot> {
    const { error } = await this.client.rpc('create_couple_space', {
      p_display_name: input.displayName,
      p_birthday: input.birthday ?? null,
      p_partner_name: input.spaceName ?? null,
      p_anniversary_date: input.anniversaryDate,
      p_relationship_status: input.relationshipStatus,
      p_interests: [...input.interests],
      p_cover_photo_url: input.coverPhotoUrl ?? null,
      p_welcome_note: input.welcomeNote ?? null,
    });
    if (error) {
      throw new Error(error.message);
    }
    const snapshot = await this.getActiveWorkspace();
    if (!snapshot) {
      throw new Error('No se pudo cargar el espacio recién creado.');
    }
    return snapshot;
  }

  async joinSpace(input: JoinCoupleSpaceInput): Promise<CoupleWorkspaceSnapshot> {
    const { error } = await this.client.rpc('join_couple_space', {
      p_invite_code: input.inviteCode,
      p_display_name: input.displayName,
      p_birthday: input.birthday ?? null,
      p_interests: [...input.interests],
    });
    if (error) {
      throw new Error(error.message);
    }
    const snapshot = await this.getActiveWorkspace();
    if (!snapshot) {
      throw new Error('No se pudo cargar el espacio vinculado.');
    }
    return snapshot;
  }

  async updateAura(aura: AuraId): Promise<void> {
    const userId = await this.getAuthenticatedUserId();
    await this.client
      .from('profiles')
      .update({ active_aura: aura, updated_at: new Date().toISOString() })
      .eq('id', userId);
  }

  async updateMood(mood: string): Promise<void> {
    const userId = await this.getAuthenticatedUserId();
    await this.client
      .from('profiles')
      .update({
        current_mood: mood,
        mood_updated_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId);
  }

  async updatePreferredMusicApp(app: MusicAppId): Promise<void> {
    const userId = await this.getAuthenticatedUserId();
    await this.client
      .from('profiles')
      .update({ preferred_music_app: app, updated_at: new Date().toISOString() })
      .eq('id', userId);
  }

  async updateSpaceDetails(
    patch: Partial<Pick<CoupleSpace, 'spaceName' | 'anniversaryDate'>>,
  ): Promise<void> {
    const userId = await this.getAuthenticatedUserId();
    const spaceId = await this.getActiveSpaceId(userId);
    if (!spaceId) {
      return;
    }
    await this.client
      .from('couple_spaces')
      .update({
        ...(patch.spaceName ? { space_name: patch.spaceName } : {}),
        ...(patch.anniversaryDate
          ? { anniversary_date: patch.anniversaryDate }
          : {}),
        updated_at: new Date().toISOString(),
      })
      .eq('id', spaceId);
  }

  async rotateInviteCode(): Promise<string> {
    const userId = await this.getAuthenticatedUserId();
    const spaceId = await this.getActiveSpaceId(userId);
    if (!spaceId) {
      throw new Error('Espacio de pareja no encontrado.');
    }
    const { data, error } = await this.client.rpc('rotate_couple_invite_code', {
      p_space_id: spaceId,
    });
    if (error || !data) {
      throw new Error(error?.message ?? 'No se pudo rotar el código.');
    }
    return data as string;
  }

  async sendThinkingPulse(): Promise<void> {
    const userId = await this.getAuthenticatedUserId();
    const spaceId = await this.getActiveSpaceId(userId);
    if (!spaceId) {
      throw new Error('Espacio de pareja no encontrado.');
    }
    const { error } = await this.client
      .from('couple_spaces')
      .update({
        last_pulse_by: userId,
        last_pulse_at: new Date().toISOString(),
      })
      .eq('id', spaceId);
    if (error) {
      throw new Error(error.message);
    }
  }

  async addNote(input: {
    readonly title?: string;
    readonly cardColor?: string;
    readonly content: string;
    readonly isPinned: boolean;
    readonly unlockAt?: string;
    readonly audioUrl?: string;
  }): Promise<Note> {
    const userId = await this.getAuthenticatedUserId();
    const spaceId = await this.getActiveSpaceId(userId);
    if (!spaceId) {
      throw new Error('Espacio de pareja no encontrado.');
    }
    if (input.isPinned) {
      await this.client
        .from('notes')
        .update({ is_pinned: false })
        .eq('couple_space_id', spaceId)
        .eq('author_id', userId);
    }
    const { data, error } = await this.client
      .from('notes')
      .insert({
        couple_space_id: spaceId,
        author_id: userId,
        title: input.title?.trim() || null,
        card_color: input.cardColor ?? null,
        content: input.content.trim(),
        is_pinned: input.isPinned,
        unlock_at: input.unlockAt ?? null,
        audio_url: input.audioUrl ?? null,
      })
      .select('*, profiles(display_name)')
      .single();

    if (error || !data) {
      throw new Error(error?.message ?? 'No se pudo guardar la nota.');
    }

    return {
      id: data.id as string,
      coupleSpaceId: data.couple_space_id as string,
      authorId: data.author_id as string,
      authorName:
        (data.profiles as { readonly display_name?: string } | null)
          ?.display_name ?? 'Tú',
      title: (data.title as string | null) ?? undefined,
      cardColor: (data.card_color as string | null) ?? undefined,
      content: data.content as string,
      isPinned: Boolean(data.is_pinned),
      unlockAt: (data.unlock_at as string | null) ?? undefined,
      audioUrl: (data.audio_url as string | null) ?? undefined,
      createdAt: data.created_at as string,
    };
  }

  async togglePinNote(noteId: string): Promise<void> {
    const userId = await this.getAuthenticatedUserId();
    const spaceId = await this.getActiveSpaceId(userId);
    if (!spaceId) {
      return;
    }
    const { data: target } = await this.client
      .from('notes')
      .select('author_id, is_pinned')
      .eq('id', noteId)
      .eq('couple_space_id', spaceId)
      .single();

    if (!target) {
      return;
    }

    const nextPinned = !Boolean(target.is_pinned);
    if (nextPinned && target.author_id) {
      await this.client
        .from('notes')
        .update({ is_pinned: false })
        .eq('couple_space_id', spaceId)
        .eq('author_id', target.author_id as string);
    }
    await this.client
      .from('notes')
      .update({ is_pinned: nextPinned })
      .eq('id', noteId)
      .eq('couple_space_id', spaceId);
  }

  async answerPrompt(promptId: string, answer: string): Promise<DailyPrompt> {
    const userId = await this.getAuthenticatedUserId();
    const spaceId = await this.getActiveSpaceId(userId);
    if (!spaceId) {
      throw new Error('Espacio de pareja no encontrado.');
    }

    const { error } = await this.client.from('prompt_answers').upsert({
      couple_space_id: spaceId,
      prompt_id: promptId,
      user_id: userId,
      answer: answer.trim(),
      prompt_date: new Date().toISOString().slice(0, 10),
    });
    if (error) {
      throw new Error(error.message);
    }

    const snapshot = await this.getActiveWorkspace();
    const updated = snapshot?.prompts.find((p) => p.id === promptId);
    if (!updated) {
      throw new Error('Pregunta no encontrada.');
    }
    return updated;
  }

  async addMemory(
    input: Omit<Memory, 'id' | 'coupleSpaceId'>,
  ): Promise<Memory> {
    const userId = await this.getAuthenticatedUserId();
    const spaceId = await this.getActiveSpaceId(userId);
    if (!spaceId) {
      throw new Error('Espacio de pareja no encontrado.');
    }
    const { data, error } = await this.client
      .from('memories')
      .insert({
        couple_space_id: spaceId,
        album_id: input.albumId ?? null,
        title: input.title,
        story: input.story,
        photo_url: input.photoUrl,
        before_photo_url: input.beforePhotoUrl ?? null,
        tag: input.tag,
        mood_color: input.moodColor,
        location: input.location ?? null,
        memory_date: input.memoryDate,
        is_favorite: input.isFavorite,
        created_by: userId,
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(error?.message ?? 'No se pudo guardar el recuerdo.');
    }

    return {
      ...input,
      id: data.id as string,
      coupleSpaceId: spaceId,
    };
  }

  async createAlbum(input: {
    readonly title: string;
    readonly subtitle?: string;
  }): Promise<Album3D> {
    const userId = await this.getAuthenticatedUserId();
    const spaceId = await this.getActiveSpaceId(userId);
    if (!spaceId) {
      throw new Error('Espacio de pareja no encontrado.');
    }
    const { data, error } = await this.client
      .from('albums_3d')
      .insert({
        couple_space_id: spaceId,
        title: input.title.trim(),
        subtitle: input.subtitle?.trim() || 'Álbum compartido',
        cover_photos: [],
        created_by: userId,
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(error?.message ?? 'No se pudo crear el álbum.');
    }

    return {
      id: data.id as string,
      coupleSpaceId: spaceId,
      title: data.title as string,
      subtitle: (data.subtitle as string | null) ?? 'Álbum compartido',
      coverPhotos: [],
      itemCount: 0,
    };
  }

  async addImportantDate(
    input: Omit<ImportantDate, 'id' | 'coupleSpaceId'>,
  ): Promise<ImportantDate> {
    const userId = await this.getAuthenticatedUserId();
    const spaceId = await this.getActiveSpaceId(userId);
    if (!spaceId) {
      throw new Error('Espacio de pareja no encontrado.');
    }
    const { data, error } = await this.client
      .from('important_dates')
      .insert({
        couple_space_id: spaceId,
        title: input.title,
        target_date: input.targetDate,
        category: input.category,
        photo_url: input.photoUrl ?? null,
        created_by: userId,
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(error?.message ?? 'No se pudo guardar la fecha.');
    }

    return {
      ...input,
      id: data.id as string,
      coupleSpaceId: spaceId,
    };
  }

  async addGiftIdea(
    input: Omit<GiftIdea, 'id' | 'coupleSpaceId' | 'createdBy'>,
  ): Promise<GiftIdea> {
    const userId = await this.getAuthenticatedUserId();
    const spaceId = await this.getActiveSpaceId(userId);
    if (!spaceId) {
      throw new Error('Espacio de pareja no encontrado.');
    }
    const { data, error } = await this.client
      .from('gift_ideas')
      .insert({
        couple_space_id: spaceId,
        important_date_id: input.importantDateId ?? null,
        title: input.title,
        notes: input.notes ?? null,
        image_url: input.imageUrl ?? null,
        is_secret: input.isSecret,
        created_by: userId,
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(error?.message ?? 'No se pudo guardar la idea.');
    }

    return {
      ...input,
      id: data.id as string,
      coupleSpaceId: spaceId,
      createdBy: userId,
    };
  }

  async addSharedTrack(
    input: Omit<
      SharedTrack,
      'id' | 'coupleSpaceId' | 'createdAt' | 'dedicatedByName'
    >,
  ): Promise<SharedTrack> {
    const userId = await this.getAuthenticatedUserId();
    const spaceId = await this.getActiveSpaceId(userId);
    if (!spaceId) {
      throw new Error('Espacio de pareja no encontrado.');
    }
    const { data, error } = await this.client
      .from('shared_tracks')
      .insert({
        couple_space_id: spaceId,
        memory_id: input.memoryId ?? null,
        track_name: input.trackName,
        artist_name: input.artistName,
        artwork_url: input.artworkUrl ?? null,
        preview_url: input.previewUrl ?? null,
        spotify_url: input.spotifyUrl ?? null,
        apple_music_url: input.appleMusicUrl ?? null,
        amazon_music_url: input.amazonMusicUrl ?? null,
        dedication_note: input.dedicationNote ?? null,
        dedicated_by: userId,
      })
      .select('*, profiles(display_name)')
      .single();

    if (error || !data) {
      throw new Error(error?.message ?? 'No se pudo dedicar la canción.');
    }

    return {
      ...input,
      id: data.id as string,
      coupleSpaceId: spaceId,
      dedicatedByName:
        (data.profiles as { readonly display_name?: string } | null)
          ?.display_name ?? 'Tú',
      createdAt: data.created_at as string,
    };
  }

  async addWishCapsule(input: {
    readonly wishText: string;
    readonly unlockDate: string;
  }): Promise<WishCapsule> {
    const userId = await this.getAuthenticatedUserId();
    const spaceId = await this.getActiveSpaceId(userId);
    if (!spaceId) {
      throw new Error('Espacio de pareja no encontrado.');
    }
    const { data, error } = await this.client
      .from('wish_capsules')
      .insert({
        couple_space_id: spaceId,
        author_id: userId,
        wish_text: input.wishText.trim(),
        unlock_date: input.unlockDate,
      })
      .select('*, profiles(display_name)')
      .single();

    if (error || !data) {
      throw new Error(error?.message ?? 'No se pudo sellar el deseo.');
    }

    return {
      id: data.id as string,
      coupleSpaceId: spaceId,
      authorName:
        (data.profiles as { readonly display_name?: string } | null)
          ?.display_name ?? 'Tú',
      wishText: data.wish_text as string,
      unlockDate: data.unlock_date as string,
      isUnlocked: false,
    };
  }

  async addPlan(input: {
    readonly title: string;
    readonly category: PlanCategory;
  }): Promise<CouplePlan> {
    const userId = await this.getAuthenticatedUserId();
    const spaceId = await this.getActiveSpaceId(userId);
    if (!spaceId) {
      throw new Error('Espacio de pareja no encontrado.');
    }
    const { data, error } = await this.client
      .from('couple_plans')
      .insert({
        couple_space_id: spaceId,
        created_by: userId,
        title: input.title.trim(),
        category: input.category,
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(error?.message ?? 'No se pudo guardar el plan.');
    }

    return {
      id: data.id as string,
      coupleSpaceId: spaceId,
      title: data.title as string,
      category: data.category as PlanCategory,
      isCompleted: Boolean(data.is_completed),
      completedAt: (data.completed_at as string | null) ?? undefined,
      createdAt: data.created_at as string,
    };
  }

  async togglePlanCompleted(planId: string): Promise<void> {
    const userId = await this.getAuthenticatedUserId();
    const spaceId = await this.getActiveSpaceId(userId);
    if (!spaceId) {
      return;
    }
    const { data: current } = await this.client
      .from('couple_plans')
      .select('is_completed')
      .eq('id', planId)
      .eq('couple_space_id', spaceId)
      .single();

    if (!current) {
      return;
    }
    const nextCompleted = !current.is_completed;
    await this.client
      .from('couple_plans')
      .update({
        is_completed: nextCompleted,
        completed_at: nextCompleted ? new Date().toISOString() : null,
      })
      .eq('id', planId)
      .eq('couple_space_id', spaceId);
  }

  async deletePlan(planId: string): Promise<void> {
    const userId = await this.getAuthenticatedUserId();
    const spaceId = await this.getActiveSpaceId(userId);
    if (!spaceId) {
      return;
    }
    await this.client
      .from('couple_plans')
      .delete()
      .eq('id', planId)
      .eq('couple_space_id', spaceId);
  }

  async updateMemory(
    memoryId: string,
    patch: {
      readonly title: string;
      readonly story: string;
      readonly location?: string;
      readonly memoryDate: string;
      readonly albumId?: string | null;
    },
  ): Promise<void> {
    const userId = await this.getAuthenticatedUserId();
    const spaceId = await this.getActiveSpaceId(userId);
    if (!spaceId) {
      return;
    }
    const updatePayload: Record<string, string | null> = {
      title: patch.title.trim(),
      story: patch.story.trim(),
      location: patch.location?.trim() || null,
      memory_date: patch.memoryDate,
    };
    if (patch.albumId !== undefined) {
      updatePayload.album_id = patch.albumId || null;
    }
    const { error } = await this.client
      .from('memories')
      .update(updatePayload)
      .eq('id', memoryId)
      .eq('couple_space_id', spaceId);
    if (error) {
      throw new Error(error.message);
    }
  }

  async deleteMemory(memoryId: string): Promise<void> {
    const userId = await this.getAuthenticatedUserId();
    const spaceId = await this.getActiveSpaceId(userId);
    if (!spaceId) {
      return;
    }
    await this.client
      .from('memories')
      .delete()
      .eq('id', memoryId)
      .eq('couple_space_id', spaceId);
  }

  async toggleMemoryFavorite(memoryId: string): Promise<boolean> {
    const userId = await this.getAuthenticatedUserId();
    const spaceId = await this.getActiveSpaceId(userId);
    if (!spaceId) {
      return false;
    }
    const { data: current } = await this.client
      .from('memories')
      .select('is_favorite')
      .eq('id', memoryId)
      .eq('couple_space_id', spaceId)
      .single();

    if (!current) {
      return false;
    }
    const nextFav = !current.is_favorite;
    await this.client
      .from('memories')
      .update({ is_favorite: nextFav })
      .eq('id', memoryId)
      .eq('couple_space_id', spaceId);
    return nextFav;
  }

  async deleteNote(noteId: string): Promise<void> {
    const userId = await this.getAuthenticatedUserId();
    const spaceId = await this.getActiveSpaceId(userId);
    if (!spaceId) {
      return;
    }
    await this.client
      .from('notes')
      .delete()
      .eq('id', noteId)
      .eq('couple_space_id', spaceId);
  }

  async reactToNote(noteId: string, reaction: string | null): Promise<void> {
    const userId = await this.getAuthenticatedUserId();
    const spaceId = await this.getActiveSpaceId(userId);
    if (!spaceId) {
      return;
    }
    await this.client
      .from('notes')
      .update({ reaction })
      .eq('id', noteId)
      .eq('couple_space_id', spaceId);
  }

  async deleteImportantDate(dateId: string): Promise<void> {
    const userId = await this.getAuthenticatedUserId();
    const spaceId = await this.getActiveSpaceId(userId);
    if (!spaceId) {
      return;
    }
    await this.client
      .from('important_dates')
      .delete()
      .eq('id', dateId)
      .eq('couple_space_id', spaceId);
  }

  async deleteGiftIdea(giftId: string): Promise<void> {
    const userId = await this.getAuthenticatedUserId();
    const spaceId = await this.getActiveSpaceId(userId);
    if (!spaceId) {
      return;
    }
    await this.client
      .from('gift_ideas')
      .delete()
      .eq('id', giftId)
      .eq('couple_space_id', spaceId);
  }

  async deleteWishCapsule(wishId: string): Promise<void> {
    const userId = await this.getAuthenticatedUserId();
    const spaceId = await this.getActiveSpaceId(userId);
    if (!spaceId) {
      return;
    }
    await this.client
      .from('wish_capsules')
      .delete()
      .eq('id', wishId)
      .eq('couple_space_id', spaceId);
  }

  async updateAlbum(
    albumId: string,
    patch: { readonly title: string; readonly subtitle?: string },
  ): Promise<void> {
    const userId = await this.getAuthenticatedUserId();
    const spaceId = await this.getActiveSpaceId(userId);
    if (!spaceId) {
      return;
    }
    const { error } = await this.client
      .from('albums_3d')
      .update({
        title: patch.title.trim(),
        subtitle: patch.subtitle?.trim() || null,
      })
      .eq('id', albumId)
      .eq('couple_space_id', spaceId);
    if (error) {
      throw new Error(error.message);
    }
  }

  async deleteAlbum(albumId: string): Promise<void> {
    const userId = await this.getAuthenticatedUserId();
    const spaceId = await this.getActiveSpaceId(userId);
    if (!spaceId) {
      return;
    }
    await this.client
      .from('albums_3d')
      .delete()
      .eq('id', albumId)
      .eq('couple_space_id', spaceId);
  }

  async answerMiniGame(gameId: string, selectedOption: string): Promise<void> {
    const userId = await this.getAuthenticatedUserId();
    const spaceId = await this.getActiveSpaceId(userId);
    if (!spaceId) {
      return;
    }
    const { error } = await this.client.from('couple_game_answers').upsert(
      {
        couple_space_id: spaceId,
        game_id: gameId,
        user_id: userId,
        selected_option: selectedOption,
      },
      { onConflict: 'couple_space_id,game_id,user_id' },
    );
    if (error) {
      throw new Error(error.message);
    }
  }
}
