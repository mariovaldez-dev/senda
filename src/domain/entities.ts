/**
 * Pure domain entities for Nuestro Wrapped (Multi-Tenant Couple Spaces).
 * Zero external framework or SDK dependencies.
 */

export type AuraId =
  | 'obsidian_violet'
  | 'obsidian_peach'
  | 'midnight_rose'
  | 'emerald_night'
  | 'editorial_light';

export type MusicAppId =
  | 'spotify'
  | 'apple_music'
  | 'amazon_music'
  | 'youtube_music';

export type RelationshipStatus =
  | 'dating'
  | 'engaged'
  | 'married'
  | 'living_together';

export type MemoryTag = 'comienzo' | 'viaje' | 'cotidiano' | 'especial';

export type ImportantDateCategory =
  | 'anniversary'
  | 'birthday'
  | 'trip'
  | 'date'
  | 'special';

export interface UserProfile {
  readonly id: string;
  readonly email?: string;
  readonly displayName: string;
  readonly avatarUrl?: string;
  readonly birthday?: string;
  readonly interests: readonly string[];
  readonly preferredMusicApp: MusicAppId;
  readonly activeAura: AuraId;
  readonly currentMood?: string;
}

export interface CoupleSpace {
  readonly id: string;
  readonly inviteCode: string;
  readonly spaceName: string;
  readonly anniversaryDate: string;
  readonly relationshipStatus: RelationshipStatus;
  readonly coverPhotoUrl?: string;
  readonly sharedInterests: readonly string[];
  readonly plan: 'free' | 'pro';
  readonly streakDays: number;
  readonly partnerName?: string;
  readonly partnerMood?: string;
  readonly isPartnerConnected: boolean;
  readonly lastPulseBy?: string;
  readonly lastPulseAt?: string;
  readonly lastPulseNote?: string;
}

export interface CoupleSpacePreview {
  readonly spaceId: string;
  readonly spaceName: string;
  readonly anniversaryDate: string;
  readonly coverPhotoUrl?: string;
  readonly memberCount: number;
}

export interface Album3D {
  readonly id: string;
  readonly coupleSpaceId: string;
  readonly title: string;
  readonly subtitle: string;
  readonly coverPhotos: readonly string[];
  readonly itemCount: number;
}

export interface Memory {
  readonly id: string;
  readonly coupleSpaceId: string;
  readonly albumId?: string;
  readonly title: string;
  readonly story: string;
  readonly photoUrl: string;
  readonly beforePhotoUrl?: string;
  readonly tag: MemoryTag;
  readonly moodColor: string;
  readonly location?: string;
  readonly latitude?: number;
  readonly longitude?: number;
  readonly memoryDate: string;
  readonly isFavorite: boolean;
}

export interface Note {
  readonly id: string;
  readonly coupleSpaceId: string;
  readonly authorId: string;
  readonly authorName: string;
  readonly title?: string;
  readonly cardColor?: string;
  readonly content: string;
  readonly isPinned: boolean;
  readonly unlockAt?: string;
  readonly audioUrl?: string;
  readonly doodleUrl?: string;
  readonly reaction?: string;
  readonly createdAt: string;
}

export interface DailyPrompt {
  readonly id: string;
  readonly question: string;
  readonly category: string;
  readonly isUnlocked: boolean;
  readonly myAnswer?: string;
  readonly partnerAnswer?: string;
  readonly partnerName: string;
}

export interface ImportantDate {
  readonly id: string;
  readonly coupleSpaceId: string;
  readonly title: string;
  readonly targetDate: string;
  readonly category: ImportantDateCategory;
  readonly photoUrl?: string;
}

export interface GiftIdea {
  readonly id: string;
  readonly coupleSpaceId: string;
  readonly importantDateId?: string;
  readonly title: string;
  readonly notes?: string;
  readonly imageUrl?: string;
  readonly isSecret: boolean;
  readonly createdBy: string;
}

export interface SharedTrack {
  readonly id: string;
  readonly coupleSpaceId: string;
  readonly memoryId?: string;
  readonly trackName: string;
  readonly artistName: string;
  readonly artworkUrl?: string;
  readonly previewUrl?: string;
  readonly spotifyUrl?: string;
  readonly appleMusicUrl?: string;
  readonly amazonMusicUrl?: string;
  readonly dedicationNote?: string;
  readonly dedicatedByName: string;
  readonly createdAt: string;
}

export interface WishCapsule {
  readonly id: string;
  readonly coupleSpaceId: string;
  readonly authorName: string;
  readonly wishText: string;
  readonly unlockDate: string;
  readonly isUnlocked: boolean;
}

export interface MonthColorSummary {
  readonly monthIndex: number;
  readonly monthShort: string;
  readonly monthName: string;
  readonly color: string;
  readonly memoryCount: number;
  readonly highlight: string;
}

export type PlanCategory = 'date' | 'trip' | 'food' | 'home' | 'adventure';

export interface CouplePlan {
  readonly id: string;
  readonly coupleSpaceId: string;
  readonly title: string;
  readonly category: PlanCategory;
  readonly isCompleted: boolean;
  readonly completedAt?: string;
  readonly createdAt: string;
}

export interface WrappedRecapData {
  readonly daysTogether: number;
  readonly totalMemories: number;
  readonly totalNotes: number;
  readonly totalDates: number;
  readonly totalTracks: number;
  readonly estimatedKm: number;
  readonly topPlaces: readonly string[];
  readonly monthlyColors: readonly MonthColorSummary[];
  readonly peakMonth: MonthColorSummary;
  readonly favoriteMemories: readonly Memory[];
  readonly topTrack?: SharedTrack;
  readonly featuredPrompt?: DailyPrompt;
}

export interface CoupleGameAnswer {
  readonly gameId: string;
  readonly myOption?: string;
  readonly partnerOption?: string;
  readonly partnerName: string;
  readonly isUnlocked: boolean;
  readonly isMatched: boolean;
}

export interface CoupleQuizQuestion {
  readonly id: string;
  readonly coupleSpaceId: string;
  readonly authorId: string;
  readonly authorName: string;
  readonly isMine: boolean;
  readonly question: string;
  readonly options: readonly string[];
  readonly correctIndex: number;
  readonly partnerGuessIndex?: number;
  readonly isCorrect?: boolean;
}

export interface CoupleTracker {
  readonly id: string;
  readonly coupleSpaceId: string;
  readonly title: string;
  readonly lastEventAt: string;
}

export interface PastPromptEntry {
  readonly id: string;
  readonly question: string;
  readonly category: string;
  readonly promptDate: string;
  readonly myAnswer?: string;
  readonly partnerAnswer?: string;
  readonly partnerName: string;
}

export interface CoupleCoupon {
  readonly id: string;
  readonly coupleSpaceId: string;
  readonly title: string;
  readonly description?: string;
  readonly createdBy: string;
  readonly createdByName: string;
  readonly redeemedBy?: string;
  readonly redeemedByName?: string;
  readonly redeemedAt?: string;
  readonly createdAt: string;
}

export interface CoupleWorkspaceSnapshot {
  readonly profile: UserProfile;
  readonly space: CoupleSpace;
  readonly albums: readonly Album3D[];
  readonly memories: readonly Memory[];
  readonly notes: readonly Note[];
  readonly prompts: readonly DailyPrompt[];
  readonly importantDates: readonly ImportantDate[];
  readonly giftIdeas: readonly GiftIdea[];
  readonly plans?: readonly CouplePlan[];
  readonly sharedTracks: readonly SharedTrack[];
  readonly wishCapsules: readonly WishCapsule[];
  readonly gameAnswers?: readonly CoupleGameAnswer[];
  readonly quizzes?: readonly CoupleQuizQuestion[];
  readonly trackers?: readonly CoupleTracker[];
  readonly pastPrompts?: readonly PastPromptEntry[];
  readonly coupons?: readonly CoupleCoupon[];
}
