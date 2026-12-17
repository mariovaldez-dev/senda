import type {
  Album3D,
  AuraId,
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
  RelationshipStatus,
  SharedTrack,
  WishCapsule,
} from './entities';

export interface CreateCoupleSpaceInput {
  readonly displayName: string;
  readonly birthday?: string;
  readonly spaceName?: string;
  readonly anniversaryDate: string;
  readonly relationshipStatus: RelationshipStatus;
  readonly interests: readonly string[];
  readonly coverPhotoUrl?: string;
  readonly welcomeNote?: string;
}

export interface JoinCoupleSpaceInput {
  readonly inviteCode: string;
  readonly displayName: string;
  readonly birthday?: string;
  readonly interests: readonly string[];
}

export interface MusicSearchResult {
  readonly externalId: string;
  readonly trackName: string;
  readonly artistName: string;
  readonly artworkUrl: string;
  readonly previewUrl?: string;
  readonly appleMusicUrl: string;
}

/**
 * Dependency-inversion contracts for couple-space persistence and music lookup.
 */
export interface ICoupleWorkspaceRepository {
  getActiveWorkspace(): Promise<CoupleWorkspaceSnapshot | null>;
  previewSpaceByCode(inviteCode: string): Promise<CoupleSpacePreview | null>;
  createSpace(input: CreateCoupleSpaceInput): Promise<CoupleWorkspaceSnapshot>;
  joinSpace(input: JoinCoupleSpaceInput): Promise<CoupleWorkspaceSnapshot>;
  updateAura(aura: AuraId): Promise<void>;
  updateMood(mood: string): Promise<void>;
  updatePreferredMusicApp(app: MusicAppId): Promise<void>;
  updateSpaceDetails(
    patch: Partial<Pick<CoupleSpace, 'spaceName' | 'anniversaryDate'>>,
  ): Promise<void>;
  rotateInviteCode(): Promise<string>;
  addNote(input: {
    readonly title?: string;
    readonly cardColor?: string;
    readonly content: string;
    readonly isPinned: boolean;
    readonly unlockAt?: string;
    readonly audioUrl?: string;
  }): Promise<Note>;
  sendThinkingPulse(): Promise<void>;
  togglePinNote(noteId: string): Promise<void>;
  answerPrompt(promptId: string, answer: string): Promise<DailyPrompt>;
  addMemory(
    input: Omit<Memory, 'id' | 'coupleSpaceId'>,
  ): Promise<Memory>;
  createAlbum(input: {
    readonly title: string;
    readonly subtitle?: string;
  }): Promise<Album3D>;
  addImportantDate(
    input: Omit<ImportantDate, 'id' | 'coupleSpaceId'>,
  ): Promise<ImportantDate>;
  addGiftIdea(
    input: Omit<GiftIdea, 'id' | 'coupleSpaceId' | 'createdBy'>,
  ): Promise<GiftIdea>;
  addSharedTrack(
    input: Omit<SharedTrack, 'id' | 'coupleSpaceId' | 'createdAt' | 'dedicatedByName'>,
  ): Promise<SharedTrack>;
  addWishCapsule(input: {
    readonly wishText: string;
    readonly unlockDate: string;
  }): Promise<WishCapsule>;
  addPlan(input: {
    readonly title: string;
    readonly category: PlanCategory;
  }): Promise<CouplePlan>;
  togglePlanCompleted(planId: string): Promise<void>;
  deletePlan(planId: string): Promise<void>;
  updateMemory(
    memoryId: string,
    patch: {
      readonly title: string;
      readonly story: string;
      readonly location?: string;
      readonly memoryDate: string;
      readonly albumId?: string | null;
    },
  ): Promise<void>;
  deleteMemory(memoryId: string): Promise<void>;
  toggleMemoryFavorite(memoryId: string): Promise<boolean>;
  deleteNote(noteId: string): Promise<void>;
  reactToNote(noteId: string, reaction: string | null): Promise<void>;
  deleteImportantDate(dateId: string): Promise<void>;
  deleteGiftIdea(giftId: string): Promise<void>;
  deleteWishCapsule(wishId: string): Promise<void>;
  updateAlbum(
    albumId: string,
    patch: { readonly title: string; readonly subtitle?: string },
  ): Promise<void>;
  deleteAlbum(albumId: string): Promise<void>;
  answerMiniGame(gameId: string, selectedOption: string): Promise<void>;
}

export interface IMusicGateway {
  searchTracks(query: string): Promise<readonly MusicSearchResult[]>;
}
