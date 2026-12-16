import type {
  CoupleWorkspaceSnapshot,
  MonthColorSummary,
  MusicAppId,
  SharedTrack,
  WrappedRecapData,
} from '@/domain/entities';

export type WrappedScope =
  | { readonly kind: 'annual'; readonly year: number }
  | { readonly kind: 'monthly'; readonly year: number; readonly month: number };

export interface MonthlyRecapSchedule {
  readonly currentMonthName: string;
  readonly daysUntilMonthEnd: number;
  readonly isCurrentMonthReady: boolean;
  readonly previousMonth: {
    readonly year: number;
    readonly month: number;
    readonly name: string;
  };
}

/**
 * Computes whether the current month's Wrapped is unlocked (last 2 days of month)
 * and identifies the most recently closed month.
 */
export function getMonthlyRecapSchedule(
  now: Date = new Date(),
): MonthlyRecapSchedule {
  const year = now.getFullYear();
  const month = now.getMonth();
  const lastDayOfMonth = new Date(year, month + 1, 0).getDate();
  const daysUntilMonthEnd = Math.max(0, lastDayOfMonth - now.getDate());
  const isCurrentMonthReady = daysUntilMonthEnd <= 2;

  const prevDate = new Date(year, month - 1, 1);
  return {
    currentMonthName: MONTH_PALETTE[month]?.name ?? 'Mes',
    daysUntilMonthEnd,
    isCurrentMonthReady,
    previousMonth: {
      year: prevDate.getFullYear(),
      month: prevDate.getMonth(),
      name: MONTH_PALETTE[prevDate.getMonth()]?.name ?? 'Mes anterior',
    },
  };
}

/**
 * Checks whether a memory's date belongs to a closed month (or month-end unlocked).
 */
export function isMemoryInUnlockedRecap(
  memoryDate: string,
  now: Date = new Date(),
): boolean {
  const schedule = getMonthlyRecapSchedule(now);
  if (schedule.isCurrentMonthReady) {
    return true;
  }
  const d = new Date(memoryDate);
  if (Number.isNaN(d.getTime())) {
    return false;
  }
  return !(
    d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
  );
}

const MONTH_PALETTE: ReadonlyArray<{
  readonly short: string;
  readonly name: string;
  readonly color: string;
}> = [
  { short: 'ENE', name: 'Enero', color: '#7C6EF6' },
  { short: 'FEB', name: 'Febrero', color: '#F2A388' },
  { short: 'MAR', name: 'Marzo', color: '#E8B168' },
  { short: 'ABR', name: 'Abril', color: '#64B5F6' },
  { short: 'MAY', name: 'Mayo', color: '#81C784' },
  { short: 'JUN', name: 'Junio', color: '#F48FB1' },
  { short: 'JUL', name: 'Julio', color: '#FFB74D' },
  { short: 'AGO', name: 'Agosto', color: '#9575CD' },
  { short: 'SEP', name: 'Septiembre', color: '#4DB6AC' },
  { short: 'OCT', name: 'Octubre', color: '#F2A388' },
  { short: 'NOV', name: 'Noviembre', color: '#E57373' },
  { short: 'DIC', name: 'Diciembre', color: '#BA68C8' },
];

/**
 * Computes full elapsed days between a start ISO date and today.
 */
export function calculateDaysTogether(anniversaryDate: string): number {
  const start = new Date(anniversaryDate);
  if (Number.isNaN(start.getTime())) {
    return 1;
  }
  const diffMs = Date.now() - start.getTime();
  return Math.max(1, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

/**
 * Computes days remaining until the next occurrence of a target date.
 */
export function calculateCountdownDays(targetDate: string): number {
  const parsed = new Date(targetDate);
  if (Number.isNaN(parsed.getTime())) {
    return 0;
  }
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let next = new Date(today.getFullYear(), parsed.getMonth(), parsed.getDate());
  if (next < today) {
    next = new Date(today.getFullYear() + 1, parsed.getMonth(), parsed.getDate());
  }
  return Math.round((next.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

/**
 * Builds the appropriate deep link for the user's preferred music platform.
 */
export function buildMusicDeepLink(
  track: Pick<
    SharedTrack,
    'trackName' | 'artistName' | 'spotifyUrl' | 'appleMusicUrl' | 'amazonMusicUrl'
  >,
  preferredApp: MusicAppId,
): { readonly label: string; readonly url: string } {
  const query = encodeURIComponent(`${track.trackName} ${track.artistName}`);

  switch (preferredApp) {
    case 'spotify':
      return {
        label: 'Abrir en Spotify',
        url: track.spotifyUrl ?? `https://open.spotify.com/search/${query}`,
      };
    case 'apple_music':
      return {
        label: 'Abrir en Apple Music',
        url: track.appleMusicUrl ?? `https://music.apple.com/search?term=${query}`,
      };
    case 'amazon_music':
      return {
        label: 'Abrir en Amazon Music',
        url: track.amazonMusicUrl ?? `https://music.amazon.com/search/${query}`,
      };
    case 'youtube_music':
      return {
        label: 'Abrir en YouTube Music',
        url: `https://music.youtube.com/search?q=${query}`,
      };
  }
}

/**
 * Aggregates live couple workspace data into either a Monthly or Annual Wrapped recap.
 * Annual mode curates highlights across all active months of the year.
 */
export function buildWrappedRecap(
  workspace: CoupleWorkspaceSnapshot,
  scope: WrappedScope = { kind: 'annual', year: new Date().getFullYear() },
): WrappedRecapData & { readonly scopeTitle: string } {
  const daysTogether = calculateDaysTogether(workspace.space.anniversaryDate);
  const monthlyBuckets = new Array<number>(12).fill(0);
  const monthlyHighlight = new Array<string>(12).fill('');

  const scopedMemories =
    scope.kind === 'monthly'
      ? workspace.memories.filter((m) => {
          const d = new Date(m.memoryDate);
          return (
            !Number.isNaN(d.getTime()) &&
            d.getFullYear() === scope.year &&
            d.getMonth() === scope.month
          );
        })
      : workspace.memories;

  const scopedNotes =
    scope.kind === 'monthly'
      ? workspace.notes.filter((n) => {
          const d = new Date(n.createdAt);
          return (
            !Number.isNaN(d.getTime()) &&
            d.getFullYear() === scope.year &&
            d.getMonth() === scope.month
          );
        })
      : workspace.notes;

  const scopedTracks =
    scope.kind === 'monthly'
      ? workspace.sharedTracks.filter((t) => {
          const d = new Date(t.createdAt);
          return (
            !Number.isNaN(d.getTime()) &&
            d.getFullYear() === scope.year &&
            d.getMonth() === scope.month
          );
        })
      : workspace.sharedTracks;

  for (const memory of workspace.memories) {
    const d = new Date(memory.memoryDate);
    const month = Number.isNaN(d.getTime()) ? 0 : d.getMonth();
    monthlyBuckets[month] += 1;
    if (!monthlyHighlight[month]) {
      monthlyHighlight[month] = memory.title;
    }
  }

  const monthlyColors: MonthColorSummary[] = MONTH_PALETTE.map((item, idx) => ({
    monthIndex: idx,
    monthShort: item.short,
    monthName: item.name,
    color: item.color,
    memoryCount: monthlyBuckets[idx] || 1,
    highlight: monthlyHighlight[idx] || 'Momentos cotidianos',
  }));

  const peakMonth =
    scope.kind === 'monthly'
      ? (monthlyColors[scope.month] ?? monthlyColors[0])
      : monthlyColors.reduce((best, current) =>
          current.memoryCount >= best.memoryCount ? current : best,
        );

  const uniquePlaces = Array.from(
    new Set(
      scopedMemories
        .map((m) => m.location?.trim())
        .filter((loc): loc is string => Boolean(loc)),
    ),
  );

  // Annual mode curates up to 1 highlight per month first so all months are represented
  let curatedFavorites = scopedMemories.filter((m) => m.isFavorite);
  if (scope.kind === 'annual') {
    const byMonth = new Map<number, (typeof workspace.memories)[number]>();
    for (const mem of workspace.memories) {
      const d = new Date(mem.memoryDate);
      const month = Number.isNaN(d.getTime()) ? 0 : d.getMonth();
      if (!byMonth.has(month) || mem.isFavorite) {
        byMonth.set(month, mem);
      }
    }
    const crossMonth = Array.from(byMonth.values());
    if (crossMonth.length > 0) {
      curatedFavorites = crossMonth;
    }
  }

  const favoriteMemories = (
    curatedFavorites.length > 0 ? curatedFavorites : scopedMemories
  ).slice(0, 4);

  const featuredPrompt =
    workspace.prompts.find((p) => p.isUnlocked) ?? workspace.prompts[0];

  const scopeTitle =
    scope.kind === 'monthly'
      ? `${MONTH_PALETTE[scope.month]?.name ?? 'Mes'} ${scope.year}`
      : `Año ${scope.year}`;

  return {
    scopeTitle,
    daysTogether,
    totalMemories: scopedMemories.length,
    totalNotes: scopedNotes.length,
    totalDates: workspace.importantDates.length,
    totalTracks: scopedTracks.length,
    estimatedKm: Math.max(
      60,
      uniquePlaces.length * 380 + scopedMemories.length * 24,
    ),
    topPlaces:
      uniquePlaces.length > 0 ? uniquePlaces.slice(0, 4) : ['Tu ciudad'],
    monthlyColors,
    peakMonth,
    favoriteMemories,
    topTrack: scopedTracks[0] ?? workspace.sharedTracks[0],
    featuredPrompt,
  };
}
