'use client';

import { AnimatePresence, motion } from 'motion/react';
import type { CSSProperties } from 'react';
import { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type {
  CoupleWorkspaceSnapshot,
  MemoryTag,
  SharedTrack,
} from '@/domain/entities';
import type { MusicSearchResult } from '@/domain/repositories';
import { ITunesMusicGateway } from '@/infrastructure/music/itunes-music-gateway';
import {
  uploadCoupleDoodle,
  uploadCoupleImage,
  uploadCoupleVoiceNote,
} from '@/infrastructure/supabase/storage-uploader';
import type { CoupleWorkspaceActions } from '@/presentation/hooks/useCoupleWorkspace';
import { BottomSheet } from '@/presentation/components/atoms/BottomSheet';
import {
  CustomSelect,
  type CustomSelectOption,
} from '@/presentation/components/atoms/CustomSelect';
import { GlassCard } from '@/presentation/components/atoms/GlassCard';
import { MediaImage } from '@/presentation/components/atoms/MediaImage';
import { PillButton } from '@/presentation/components/atoms/PillButton';
import { Spinner } from '@/presentation/components/atoms/Spinner';
import { DoodleCanvas } from '@/presentation/components/molecules/DoodleCanvas';
import { NotePreviewModal } from '@/presentation/components/molecules/NotePreviewModal';
import { NoteReactionCard } from '@/presentation/components/molecules/NoteReactionCard';
import { PlaceAutocompleteInput } from '@/presentation/components/molecules/PlaceAutocompleteInput';
import { PlacesPassportMap } from '@/presentation/components/molecules/PlacesPassportMap';
import {
  VoiceNotePlayer,
  VoiceNoteRecorder,
} from '@/presentation/components/molecules/VoiceNoteRecorder';
import { shareMemoryStoryCard } from '@/presentation/lib/share-memory-card';
import { Folder3DCard } from '@/presentation/components/molecules/Folder3DCard';
import { TrackPreviewPlayer } from '@/presentation/components/molecules/TrackPreviewPlayer';

export type MemoriesSubView = 'hub' | 'memories' | 'notes' | 'music' | 'places';
type NoteFilter = 'all' | 'pinned' | 'doodle' | 'audio';

const NOTE_FILTER_OPTIONS: ReadonlyArray<{
  readonly id: NoteFilter;
  readonly label: string;
}> = [
  { id: 'all', label: 'Todas' },
  { id: 'pinned', label: 'Fijadas' },
  { id: 'doodle', label: 'Con dibujo' },
  { id: 'audio', label: 'Con audio' },
];

const TAG_FILTERS: ReadonlyArray<{
  readonly id: 'all' | MemoryTag;
  readonly label: string;
}> = [
    { id: 'all', label: 'Todos' },
    { id: 'comienzo', label: 'Comienzo' },
    { id: 'viaje', label: 'Viajes' },
    { id: 'cotidiano', label: 'Cotidiano' },
    { id: 'especial', label: 'Especial' },
  ];

const MEMORY_TAG_OPTIONS: readonly CustomSelectOption[] = [
  { value: 'especial', label: 'Especial' },
  { value: 'viaje', label: 'Viaje' },
  { value: 'cotidiano', label: 'Cotidiano' },
  { value: 'comienzo', label: 'Comienzo' },
];

const MOOD_COLORS: ReadonlyArray<{
  readonly hex: string;
  readonly label: string;
}> = [
    { hex: '#F2A388', label: 'Durazno' },
    { hex: '#7C6EF6', label: 'Violeta' },
    { hex: '#E8B168', label: 'Dorado' },
    { hex: '#64B5F6', label: 'Cielo' },
    { hex: '#F48FB1', label: 'Rosa' },
  ];

const NOTE_CARD_COLORS: ReadonlyArray<{
  readonly hex: string;
  readonly label: string;
}> = [
    { hex: '#211D2E', label: 'Violeta' },
    { hex: '#2A1E1B', label: 'Durazno' },
    { hex: '#1B2620', label: 'Salvia' },
    { hex: '#282218', label: 'Ámbar' },
    { hex: '#291C24', label: 'Rosa' },
  ];

interface MemoriesModuleProps {
  readonly workspace: CoupleWorkspaceSnapshot;
  readonly actions: CoupleWorkspaceActions;
  readonly initialSubView?: MemoriesSubView;
}

/**
 * M4.0–M4.3 Shared Memories Hub & focused submodules.
 */
export function MemoriesModule({
  workspace,
  actions,
  initialSubView = 'hub',
}: MemoriesModuleProps) {
  const [todayIso] = useState(() => new Date().toISOString().slice(0, 10));
  const [subView, setSubView] = useState<MemoriesSubView>(initialSubView);
  const [showSearchBar, setShowSearchBar] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [noteFilter, setNoteFilter] = useState<NoteFilter>('all');
  const [tagFilter, setTagFilter] = useState<'all' | MemoryTag>('all');
  const [placeFilter, setPlaceFilter] = useState<string | null>(null);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(null);
  const [selectedMemoryId, setSelectedMemoryId] = useState<string | null>(null);
  const [isEditingMemory, setIsEditingMemory] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editStory, setEditStory] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editLatitude, setEditLatitude] = useState<number | null>(null);
  const [editLongitude, setEditLongitude] = useState<number | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editAlbumId, setEditAlbumId] = useState('');
  const [showEditAlbumSheet, setShowEditAlbumSheet] = useState(false);
  const [editAlbumTitle, setEditAlbumTitle] = useState('');
  const [editAlbumSubtitle, setEditAlbumSubtitle] = useState('');
  const [isUpdatingAlbum, setIsUpdatingAlbum] = useState(false);
  const [isUpdatingMemory, setIsUpdatingMemory] = useState(false);
  const [isSharingCard, setIsSharingCard] = useState(false);
  const [showHeartBurst, setShowHeartBurst] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [previewNoteId, setPreviewNoteId] = useState<string | null>(null);
  const lastTapRef = useRef<number>(0);
  const swipeStartXRef = useRef<number | null>(null);

  const selectedMemory = useMemo(
    () => workspace.memories.find((m) => m.id === selectedMemoryId) ?? null,
    [selectedMemoryId, workspace.memories],
  );
  const previewNote = useMemo(
    () => workspace.notes.find((n) => n.id === previewNoteId) ?? null,
    [previewNoteId, workspace.notes],
  );

  // BottomSheets
  const [showActionSheet, setShowActionSheet] = useState(false);
  const [showFilterSheet, setShowFilterSheet] = useState(false);
  const [showAlbumSheet, setShowAlbumSheet] = useState(false);
  const [showMemorySheet, setShowMemorySheet] = useState(false);
  const [showNoteSheet, setShowNoteSheet] = useState(false);

  // Loaders & feedback
  const [isSavingAlbum, setIsSavingAlbum] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isSavingMemory, setIsSavingMemory] = useState(false);
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [dedicatingId, setDedicatingId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Create Album form
  const [albumTitle, setAlbumTitle] = useState('');
  const [albumSubtitle, setAlbumSubtitle] = useState('');

  // Add Memory form (1 photo per memory)
  const [memTitle, setMemTitle] = useState('');
  const [memStory, setMemStory] = useState('');
  const [memLocation, setMemLocation] = useState('');
  const [memLatitude, setMemLatitude] = useState<number | undefined>(undefined);
  const [memLongitude, setMemLongitude] = useState<number | undefined>(
    undefined,
  );
  const [memDate, setMemDate] = useState(todayIso);
  const [memTag, setMemTag] = useState<MemoryTag>('especial');
  const [memAlbumId, setMemAlbumId] = useState<string>(
    workspace.albums[0]?.id ?? '',
  );
  const [memMoodColor, setMemMoodColor] = useState('#F2A388');
  const [memPhotoUrl, setMemPhotoUrl] = useState<string | null>(null);

  // Notes form (M4.2)
  const [noteTitle, setNoteTitle] = useState('');
  const [noteColor, setNoteColor] = useState(NOTE_CARD_COLORS[0].hex);
  const [noteContent, setNoteContent] = useState('');
  const [pinNote, setPinNote] = useState(true);
  const [unlockDate, setUnlockDate] = useState('');
  const [voiceBlob, setVoiceBlob] = useState<Blob | null>(null);
  const [doodleBlob, setDoodleBlob] = useState<Blob | null>(null);

  // Music search (M4.3)
  const musicGateway = useMemo(() => new ITunesMusicGateway(), []);
  const [musicQuery, setMusicQuery] = useState('');
  const [musicResults, setMusicResults] = useState<readonly MusicSearchResult[]>(
    [],
  );
  const [isSearchingMusic, setIsSearchingMusic] = useState(false);
  const [musicError, setMusicError] = useState<string | null>(null);
  const [dedicationNote, setDedicationNote] = useState('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2400);
  };

  const albumSelectOptions = useMemo<readonly CustomSelectOption[]>(
    () => [
      { value: '', label: 'Sin álbum específico' },
      ...workspace.albums.map((alb) => ({
        value: alb.id,
        label: alb.title,
        hint: `${alb.itemCount} fotos`,
      })),
    ],
    [workspace.albums],
  );

  const placeDetails = useMemo(() => {
    const map = new Map<
      string,
      {
        readonly place: string;
        count: number;
        coverUrl: string;
        latestDate: string;
      }
    >();
    for (const item of workspace.memories) {
      const loc = item.location?.trim();
      if (!loc) {
        continue;
      }
      const existing = map.get(loc);
      if (existing) {
        existing.count += 1;
        if (item.memoryDate > existing.latestDate) {
          existing.latestDate = item.memoryDate;
          existing.coverUrl = item.photoUrl;
        }
      } else {
        map.set(loc, {
          place: loc,
          count: 1,
          coverUrl: item.photoUrl,
          latestDate: item.memoryDate,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [workspace.memories]);

  const placeCounts = useMemo(
    () => placeDetails.map((p) => ({ place: p.place, count: p.count })),
    [placeDetails],
  );

  const activeFilterCount =
    (tagFilter !== 'all' ? 1 : 0) + (placeFilter ? 1 : 0);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredMemories = useMemo(() => {
    return workspace.memories.filter((item) => {
      const matchesTag = tagFilter === 'all' || item.tag === tagFilter;
      const matchesAlbum = !selectedAlbumId || item.albumId === selectedAlbumId;
      const matchesPlace =
        !placeFilter || item.location?.trim() === placeFilter;
      const matchesFav = !onlyFavorites || item.isFavorite;
      const matchesSearch =
        !normalizedQuery ||
        item.title.toLowerCase().includes(normalizedQuery) ||
        item.story.toLowerCase().includes(normalizedQuery) ||
        (item.location ?? '').toLowerCase().includes(normalizedQuery);
      return (
        matchesTag &&
        matchesAlbum &&
        matchesPlace &&
        matchesFav &&
        matchesSearch
      );
    });
  }, [
    normalizedQuery,
    onlyFavorites,
    placeFilter,
    selectedAlbumId,
    tagFilter,
    workspace.memories,
  ]);

  const filteredNotes = useMemo(() => {
    return workspace.notes.filter((n) => {
      if (noteFilter === 'pinned' && !n.isPinned) {
        return false;
      }
      if (noteFilter === 'doodle' && !n.doodleUrl) {
        return false;
      }
      if (noteFilter === 'audio' && !n.audioUrl) {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }
      return (
        n.content.toLowerCase().includes(normalizedQuery) ||
        (n.title ?? '').toLowerCase().includes(normalizedQuery) ||
        n.authorName.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [normalizedQuery, noteFilter, workspace.notes]);

  const stepSelectedMemory = (delta: -1 | 1) => {
    if (!selectedMemory || filteredMemories.length <= 1) {
      return;
    }
    const idx = filteredMemories.findIndex((m) => m.id === selectedMemory.id);
    if (idx === -1) {
      return;
    }
    const nextIdx =
      (idx + delta + filteredMemories.length) % filteredMemories.length;
    const next = filteredMemories[nextIdx];
    if (next) {
      setIsEditingMemory(false);
      setConfirmDeleteId(null);
      setSelectedMemoryId(next.id);
    }
  };

  const triggerFavoriteBurst = (memoryId: string) => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(12);
    }
    setShowHeartBurst(true);
    window.setTimeout(() => setShowHeartBurst(false), 650);
    void actions.toggleMemoryFavorite(memoryId);
  };

  const selectedAlbum = useMemo(
    () => workspace.albums.find((a) => a.id === selectedAlbumId) ?? null,
    [selectedAlbumId, workspace.albums],
  );

  const handleSinglePhotoUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    setIsUploadingPhoto(true);
    setUploadError(null);
    try {
      const uploadedUrl = await uploadCoupleImage({
        file,
        coupleSpaceId: workspace.space.id,
        folder: 'memories',
      });
      setMemPhotoUrl(uploadedUrl);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'No se pudo subir la foto.',
      );
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleCreateAlbum = async () => {
    if (!albumTitle.trim() || isSavingAlbum) {
      return;
    }
    setIsSavingAlbum(true);
    try {
      await actions.createAlbum({
        title: albumTitle,
        subtitle: albumSubtitle || undefined,
      });
      setAlbumTitle('');
      setAlbumSubtitle('');
      setShowAlbumSheet(false);
      showToast('✓ Álbum creado');
    } finally {
      setIsSavingAlbum(false);
    }
  };

  const handleCreateMemory = async () => {
    if (!memTitle.trim() || !memPhotoUrl || isSavingMemory) {
      return;
    }
    setIsSavingMemory(true);
    try {
      await actions.addMemory({
        albumId: memAlbumId || undefined,
        title: memTitle.trim(),
        story: memStory.trim() || 'Un momento guardado para su historia.',
        photoUrl: memPhotoUrl,
        tag: memTag,
        moodColor: memMoodColor,
        location: memLocation.trim() || undefined,
        latitude: memLatitude,
        longitude: memLongitude,
        memoryDate: memDate || todayIso,
        isFavorite: true,
      });
      setMemTitle('');
      setMemStory('');
      setMemLocation('');
      setMemLatitude(undefined);
      setMemLongitude(undefined);
      setMemPhotoUrl(null);
      setShowMemorySheet(false);
      showToast('✓ Recuerdo guardado');
    } finally {
      setIsSavingMemory(false);
    }
  };

  const handleCreateNote = async () => {
    if ((!noteContent.trim() && !voiceBlob && !doodleBlob) || isSavingNote) {
      return;
    }
    setIsSavingNote(true);
    try {
      const [audioUrl, doodleUrl] = await Promise.all([
        voiceBlob
          ? uploadCoupleVoiceNote({
              blob: voiceBlob,
              coupleSpaceId: workspace.space.id,
            })
          : Promise.resolve(undefined),
        doodleBlob
          ? uploadCoupleDoodle({
              blob: doodleBlob,
              coupleSpaceId: workspace.space.id,
            })
          : Promise.resolve(undefined),
      ]);
      await actions.addNote({
        title: noteTitle.trim() || undefined,
        cardColor: noteColor,
        content:
          noteContent.trim() ||
          (doodleUrl ? 'Dibujo rápido' : 'Nota de voz'),
        isPinned: pinNote,
        unlockAt: unlockDate ? new Date(unlockDate).toISOString() : undefined,
        audioUrl,
        doodleUrl,
      });
      setNoteTitle('');
      setNoteContent('');
      setUnlockDate('');
      setVoiceBlob(null);
      setDoodleBlob(null);
      setShowNoteSheet(false);
      showToast('✓ Nota guardada');
    } finally {
      setIsSavingNote(false);
    }
  };

  const handleSearchMusic = async () => {
    if (!musicQuery.trim()) {
      return;
    }
    setIsSearchingMusic(true);
    setMusicError(null);
    try {
      const results = await musicGateway.searchTracks(musicQuery);
      setMusicResults(results);
      if (results.length === 0) {
        setMusicError('No encontramos canciones con ese nombre.');
      }
    } catch {
      setMusicError('Error al buscar en iTunes. Verifica tu conexión.');
    } finally {
      setIsSearchingMusic(false);
    }
  };

  const handleDedicateTrack = async (track: MusicSearchResult) => {
    setDedicatingId(track.externalId);
    try {
      const payload: Omit<
        SharedTrack,
        'id' | 'coupleSpaceId' | 'createdAt' | 'dedicatedByName'
      > = {
        trackName: track.trackName,
        artistName: track.artistName,
        artworkUrl: track.artworkUrl,
        previewUrl: track.previewUrl,
        appleMusicUrl: track.appleMusicUrl,
        spotifyUrl: `https://open.spotify.com/search/${encodeURIComponent(
          `${track.trackName} ${track.artistName}`,
        )}`,
        dedicationNote: dedicationNote.trim() || undefined,
      };
      await actions.addSharedTrack(payload);
      setMusicResults([]);
      setMusicQuery('');
      setDedicationNote('');
      showToast('✓ Canción enviada a su espacio');
    } finally {
      setDedicatingId(null);
    }
  };

  return (
    <section className="animate-chapter-enter space-y-5">
      {/* Header: Hub title or Submodule back + optional search + "+" Action Sheet */}
      {subView === 'hub' ? (
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Recuerdos</h2>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Su archivo compartido de fotos, notas y música
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowActionSheet(true)}
            aria-label="Crear nuevo elemento"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--cta-bg)] text-lg font-semibold text-[var(--cta-ink)] shadow-lg transition-transform active:scale-95"
          >
            +
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSubView('hub');
                setShowSearchBar(false);
                setSearchQuery('');
              }}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-sm text-[var(--ink-primary)]"
              aria-label="Volver a Recuerdos"
            >
              ‹
            </button>
            <h2 className="truncate text-2xl font-bold tracking-tight">
              {subView === 'memories'
                ? 'Galería y Álbumes'
                : subView === 'notes'
                  ? 'Notas y Dibujos'
                  : subView === 'places'
                    ? 'Pasaporte de lugares'
                    : 'Su soundtrack'}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {(subView === 'memories' || subView === 'notes') && (
              <button
                type="button"
                onClick={() =>
                  setShowSearchBar((prev) => {
                    if (prev) {
                      setSearchQuery('');
                    }
                    return !prev;
                  })
                }
                aria-label="Buscar"
                className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                  showSearchBar || searchQuery.trim().length > 0
                    ? 'border-[var(--aura-accent)]/60 bg-[var(--aura-accent)]/15 text-[var(--ink-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowActionSheet(true)}
              aria-label="Crear nuevo elemento"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--cta-bg)] text-lg font-semibold text-[var(--cta-ink)] shadow-lg transition-transform active:scale-95"
            >
              +
            </button>
          </div>
        </div>
      )}

      {toastMessage && (
        <div className="animate-chapter-enter rounded-full border border-emerald-500/30 bg-emerald-500/15 px-4 py-2 text-center text-xs font-medium text-emerald-300">
          {toastMessage}
        </div>
      )}

      {/* HUB VIEW */}
      {subView === 'hub' && (
        <div className="space-y-3">
          {/* Featured Card: Galería y Álbumes */}
          <button
            type="button"
            onClick={() => setSubView('memories')}
            className="flex w-full items-center justify-between gap-4 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left transition-transform active:scale-[0.99]"
          >
            <div className="min-w-0 space-y-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F2A388]/15 text-[#F2A388]">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="3" y="4" width="18" height="16" rx="3" />
                  <circle cx="8.5" cy="9.5" r="1.5" />
                  <path d="M21 15l-4.5-4.5a2 2 0 0 0-2.8 0L6 18" />
                </svg>
              </span>
              <div>
                <p className="text-base font-semibold text-[var(--ink-primary)]">
                  Galería y Álbumes
                </p>
                <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                  {workspace.memories.length} recuerdos ·{' '}
                  {workspace.albums.length} álbumes
                </p>
              </div>
            </div>

            {workspace.memories.length > 0 ? (
              <div className="flex shrink-0 -space-x-2">
                {workspace.memories.slice(0, 3).map((mem) => (
                  <div
                    key={mem.id}
                    className="relative h-12 w-12 overflow-hidden rounded-2xl border-2 border-[var(--bg-surface)] bg-[var(--bg-elevated)]"
                  >
                    <MediaImage src={mem.photoUrl} alt={mem.title} />
                  </div>
                ))}
              </div>
            ) : (
              <span className="text-sm text-[var(--ink-muted)]">›</span>
            )}
          </button>

          {/* 2-Column Submodules */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setSubView('notes')}
              className="flex flex-col justify-between rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left transition-transform active:scale-[0.98]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#C4B5FD]/15 text-[#C4B5FD]">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="8" y1="13" x2="16" y2="13" />
                  <line x1="8" y1="17" x2="13" y2="17" />
                </svg>
              </span>
              <div className="mt-4">
                <p className="text-sm font-semibold text-[var(--ink-primary)]">
                  Notas y Dibujos
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
                  {workspace.notes.length} notas compartidas
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSubView('music')}
              className="flex flex-col justify-between rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left transition-transform active:scale-[0.98]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#93C5FD]/15 text-[#93C5FD]">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M9 18V5l12-2v13" />
                  <circle cx="6" cy="18" r="3" />
                  <circle cx="18" cy="16" r="3" />
                </svg>
              </span>
              <div className="mt-4">
                <p className="text-sm font-semibold text-[var(--ink-primary)]">
                  Su soundtrack
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
                  {workspace.sharedTracks.length === 0
                    ? 'Dedícale una canción'
                    : `${workspace.sharedTracks.length} ${workspace.sharedTracks.length === 1 ? 'canción dedicada' : 'canciones dedicadas'}`}
                </p>
              </div>
            </button>
          </div>

          {/* Pasaporte de lugares */}
          <button
            type="button"
            onClick={() => setSubView('places')}
            className="flex w-full items-center justify-between gap-3 rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left transition-transform active:scale-[0.98]"
          >
            <div className="flex items-center gap-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-300">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 21s-7-6.2-7-11.5a7 7 0 1 1 14 0C19 14.8 12 21 12 21z" />
                  <circle cx="12" cy="9.5" r="2.5" />
                </svg>
              </span>
              <div>
                <p className="text-sm font-semibold text-[var(--ink-primary)]">
                  Pasaporte de lugares
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
                  {placeDetails.length === 0
                    ? 'Guarda ubicaciones en sus recuerdos'
                    : `${placeDetails.length} ${placeDetails.length === 1 ? 'lugar visitado' : 'lugares visitados'}`}
                </p>
              </div>
            </div>
            <span className="text-sm text-[var(--ink-muted)]">›</span>
          </button>
        </div>
      )}

      {/* Expandable Search Bar (only when toggled via header magnifying glass) */}
      {(subView === 'memories' || subView === 'notes') &&
        (showSearchBar || searchQuery.trim().length > 0) && (
          <div className="animate-chapter-enter relative">
            <input
              type="search"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                subView === 'memories'
                  ? 'Buscar recuerdos por título, historia o lugar...'
                  : 'Buscar notas o cartas...'
              }
              className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs text-[var(--ink-primary)] outline-none placeholder:text-[var(--ink-muted)] focus:border-[var(--aura-accent)]/60"
            />
          </div>
        )}

      {subView === 'places' && (
        <div key="tab-places" className="animate-chapter-enter space-y-4">
          <PlacesPassportMap
            memories={workspace.memories}
            onSelectMemory={(id) => setSelectedMemoryId(id)}
            heightClass="h-64"
            showEmptyMap
          />

          {placeDetails.length > 0 ? (
            <div className="grid grid-cols-2 gap-3">
              {placeDetails.map((item) => (
                <button
                  key={item.place}
                  type="button"
                  onClick={() => {
                    setPlaceFilter(item.place);
                    setSubView('memories');
                  }}
                  className="group relative h-44 overflow-hidden rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-left transition-transform active:scale-[0.98]"
                >
                  <MediaImage src={item.coverUrl} alt={item.place} />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
                  <span className="absolute right-2.5 top-2.5 rounded-full border border-white/15 bg-black/55 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-md">
                    {item.count} {item.count === 1 ? 'foto' : 'fotos'}
                  </span>
                  <div className="absolute inset-x-3 bottom-3">
                    <p className="truncate text-sm font-semibold text-white">
                      {item.place}
                    </p>
                    <p className="text-[10px] text-white/65">
                      Última visita · {item.latestDate}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <GlassCard className="space-y-3 p-6 text-center">
              <p className="text-sm font-semibold">Pasaporte vacío aún</p>
              <p className="text-xs text-[var(--ink-secondary)]">
                Agrega una ubicación o usa tu GPS al subir recuerdos para coleccionar sellos de sus lugares.
              </p>
              <PillButton onClick={() => setShowMemorySheet(true)}>
                + Subir recuerdo con ubicación
              </PillButton>
            </GlassCard>
          )}
        </div>
      )}

      {subView === 'memories' && (
        <div key="tab-memories" className="animate-chapter-enter space-y-5">
          {/* Álbumes */}
          <div className="space-y-2.5">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--ink-secondary)]">
              ÁLBUMES
            </p>
            {workspace.albums.length > 0 ? (
              <div className="flex gap-3 overflow-x-auto pb-2">
                {workspace.albums.map((album) => (
                  <Folder3DCard
                    key={album.id}
                    album={album}
                    isSelected={selectedAlbumId === album.id}
                    onSelect={(clicked) =>
                      setSelectedAlbumId((prev) =>
                        prev === clicked.id ? null : clicked.id,
                      )
                    }
                  />
                ))}
              </div>
            ) : (
              <GlassCard className="flex items-center justify-between p-4">
                <div>
                  <p className="text-sm font-semibold">Crea su primer álbum</p>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    Agrupa viajes, citas o momentos especiales.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAlbumSheet(true)}
                  className="rounded-full bg-[var(--cta-bg)] px-3.5 py-1.5 text-xs font-semibold text-[var(--cta-ink)]"
                >
                  Crear
                </button>
              </GlassCard>
            )}
          </div>

          {selectedAlbum && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--aura-accent)]/40 bg-[var(--bg-surface)] px-3.5 py-2 text-xs">
              <span className="truncate">
                Álbum: <strong>{selectedAlbum.title}</strong>
              </span>
              <div className="flex shrink-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setEditAlbumTitle(selectedAlbum.title);
                    setEditAlbumSubtitle(selectedAlbum.subtitle);
                    setShowEditAlbumSheet(true);
                  }}
                  className="font-medium text-white/75 hover:text-white"
                >
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedAlbumId(null)}
                  className="text-[var(--aura-accent)]"
                >
                  Ver todos ✕
                </button>
              </div>
            </div>
          )}

          {/* Compact Filter Bar: Single Filtros button + Favoritos toggle */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowFilterSheet(true)}
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${activeFilterCount > 0
                  ? 'border-[var(--aura-accent)]/60 bg-[var(--aura-accent)]/15 text-[var(--ink-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
            >
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <line x1="4" y1="6" x2="20" y2="6" />
                <line x1="7" y1="12" x2="17" y2="12" />
                <line x1="10" y1="18" x2="14" y2="18" />
              </svg>
              <span>
                Filtros{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setOnlyFavorites((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${onlyFavorites
                  ? 'bg-[var(--cta-bg)] font-semibold text-[var(--cta-ink)]'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]'
                }`}
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill={onlyFavorites ? 'currentColor' : 'none'}
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M12 20.5s-7.5-4.7-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 3.1c0 5.5-7.5 10.2-7.5 10.2Z" />
              </svg>
              <span>Favoritos</span>
            </button>
          </div>

          {filteredMemories.length > 0 ? (
            <div className="grid grid-cols-2 gap-3">
              {filteredMemories.map((memory, idx) => (
                <motion.button
                  key={memory.id}
                  type="button"
                  layoutId={`memory-card-${memory.id}`}
                  onClick={() => {
                    setIsEditingMemory(false);
                    setSelectedMemoryId(memory.id);
                  }}
                  style={{ '--stagger': idx } as CSSProperties}
                  whileTap={{ scale: 0.97 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                  className="animate-stagger-item group relative h-44 overflow-hidden rounded-[20px] border border-[var(--border-subtle)] text-left"
                >
                  <motion.div
                    layoutId={`memory-photo-${memory.id}`}
                    className="relative h-full w-full"
                  >
                    <MediaImage
                      src={memory.photoUrl}
                      alt={memory.title}
                      className="transition-transform duration-500 group-hover:scale-105"
                    />
                  </motion.div>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-3">
                    <p className="truncate text-xs font-semibold text-white">
                      {memory.title}
                    </p>
                    <p className="truncate font-mono text-[10px] text-white/70">
                      {memory.location ?? memory.memoryDate}
                    </p>
                  </div>
                </motion.button>
              ))}
            </div>
          ) : (
            <GlassCard className="space-y-3 p-6 text-center">
              <p className="text-sm font-semibold">Aún no hay recuerdos aquí</p>
              <p className="text-xs text-[var(--ink-secondary)]">
                Sube su primera foto para empezar a llenar su Wrapped anual.
              </p>
              <PillButton onClick={() => setShowMemorySheet(true)}>
                + Subir primer recuerdo
              </PillButton>
            </GlassCard>
          )}
        </div>
      )}

      {subView === 'notes' && (
        <div key="tab-notes" className="animate-chapter-enter space-y-4">
          {workspace.notes.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-0.5">
              {NOTE_FILTER_OPTIONS.map((opt) => {
                const active = noteFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setNoteFilter(opt.id)}
                    className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[var(--ink-primary)] bg-[var(--cta-bg)] font-semibold text-[var(--cta-ink)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          )}

          {filteredNotes.length > 0 ? (
            <div className="space-y-3">
              {filteredNotes.map((note, idx) => {
                const isFutureLocked =
                  Boolean(note.unlockAt) &&
                  (note.unlockAt ?? '').slice(0, 10) > todayIso;
                const bgTint =
                  note.cardColor ??
                  NOTE_CARD_COLORS[idx % NOTE_CARD_COLORS.length].hex;

                return (
                  <NoteReactionCard
                    key={note.id}
                    reaction={note.reaction}
                    disabled={isFutureLocked}
                    backgroundColor={bgTint}
                    staggerIndex={idx}
                    onReact={(next) => actions.reactToNote(note.id, next)}
                    onOpenPreview={
                      isFutureLocked
                        ? undefined
                        : () => setPreviewNoteId(note.id)
                    }
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[11px] font-medium text-[var(--aura-accent)]">
                        {note.authorName}
                      </span>
                      {(note.isPinned || isFutureLocked) && (
                        <span className="shrink-0 rounded-full border border-white/15 bg-black/30 px-2.5 py-0.5 text-[10px] font-medium text-white/80">
                          {isFutureLocked ? 'Programada' : 'Fijada'}
                        </span>
                      )}
                    </div>

                    {note.title && !isFutureLocked && (
                      <h3 className="text-base font-bold leading-snug text-white">
                        {note.title}
                      </h3>
                    )}

                    <p className="line-clamp-4 whitespace-pre-line text-sm leading-relaxed text-white/85">
                      {isFutureLocked
                        ? `Se desbloquea el ${note.unlockAt?.slice(0, 10)}`
                        : note.content}
                    </p>
                    {note.doodleUrl && !isFutureLocked && (
                      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0C0C0F] p-2">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={note.doodleUrl}
                          alt="Dibujo compartido"
                          className="h-36 w-full object-contain"
                        />
                      </div>
                    )}
                    {note.audioUrl && !isFutureLocked && (
                      <VoiceNotePlayer src={note.audioUrl} />
                    )}
                  </NoteReactionCard>
                );
              })}
            </div>
          ) : (
            <GlassCard className="space-y-3 p-6 text-center">
              <p className="text-sm font-semibold">Sin notas todavía</p>
              <p className="text-xs text-[var(--ink-secondary)]">
                Deja una nota fijada en Inicio o una carta para el futuro.
              </p>
              <PillButton onClick={() => setShowNoteSheet(true)}>
                + Escribir primera nota
              </PillButton>
            </GlassCard>
          )}
        </div>
      )}

      {subView === 'music' && (
        <div key="tab-music" className="animate-chapter-enter space-y-4">
          <GlassCard className="space-y-3 p-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--ink-secondary)]">
              DEDICAR UNA CANCIÓN
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={musicQuery}
                onChange={(e) => setMusicQuery(e.target.value)}
                placeholder="Ej. Golden Hour JVKE..."
                className="flex-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5 text-sm outline-none"
              />
              <PillButton
                disabled={isSearchingMusic}
                onClick={() => void handleSearchMusic()}
              >
                {isSearchingMusic ? <Spinner /> : 'Buscar'}
              </PillButton>
            </div>
            <input
              type="text"
              value={dedicationNote}
              onChange={(e) => setDedicationNote(e.target.value)}
              placeholder="¿Por qué se la dedicas? (opcional)"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs outline-none"
            />
            {musicError && (
              <p className="text-xs text-rose-400">{musicError}</p>
            )}

            {musicResults.length > 0 && (
              <div className="space-y-2 pt-1">
                {musicResults.map((item) => {
                  const isBusy = dedicatingId === item.externalId;
                  return (
                    <div
                      key={item.externalId}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5"
                    >
                      <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl">
                        <MediaImage src={item.artworkUrl} alt={item.trackName} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold">
                          {item.trackName}
                        </p>
                        <p className="truncate text-[11px] text-[var(--ink-secondary)]">
                          {item.artistName}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDedicateTrack(item)}
                        className="inline-flex items-center gap-1 rounded-full bg-[var(--cta-bg)] px-3 py-1 text-[11px] font-semibold text-[var(--cta-ink)] disabled:opacity-50"
                      >
                        {isBusy ? <Spinner className="h-3 w-3" /> : 'Dedicar'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </GlassCard>

          {workspace.sharedTracks.length > 0 ? (
            <div className="space-y-3">
              {workspace.sharedTracks.map((track) => (
                <TrackPreviewPlayer
                  key={track.id}
                  track={track}
                  preferredApp={workspace.profile.preferredMusicApp}
                  currentUserName={workspace.profile.displayName}
                />
              ))}
            </div>
          ) : (
            <GlassCard className="p-5 text-center">
              <p className="text-sm font-semibold">
                Aún no se dedican canciones
              </p>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                Busca una canción arriba y envíasela con una dedicatoria.
              </p>
            </GlassCard>
          )}
        </div>
      )}

      {/* BottomSheet: Action Sheet Menu (+) */}
      <BottomSheet
        isOpen={showActionSheet}
        title="Agregar a su espacio"
        onClose={() => setShowActionSheet(false)}
      >
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => {
              setShowActionSheet(false);
              setSubView('memories');
              setShowMemorySheet(true);
            }}
            className="flex w-full items-center justify-between rounded-2xl bg-[var(--bg-elevated)] px-4 py-3.5 text-left text-sm font-medium transition-transform active:scale-[0.98]"
          >
            <span>Nuevo recuerdo (1 foto)</span>
            <span className="text-xs text-[var(--ink-muted)]">›</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowActionSheet(false);
              setSubView('memories');
              setShowAlbumSheet(true);
            }}
            className="flex w-full items-center justify-between rounded-2xl bg-[var(--bg-elevated)] px-4 py-3.5 text-left text-sm font-medium transition-transform active:scale-[0.98]"
          >
            <span>Crear álbum</span>
            <span className="text-xs text-[var(--ink-muted)]">›</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowActionSheet(false);
              setSubView('notes');
              setShowNoteSheet(true);
            }}
            className="flex w-full items-center justify-between rounded-2xl bg-[var(--bg-elevated)] px-4 py-3.5 text-left text-sm font-medium transition-transform active:scale-[0.98]"
          >
            <span>Escribir nota o carta</span>
            <span className="text-xs text-[var(--ink-muted)]">›</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowActionSheet(false);
              setSubView('music');
            }}
            className="flex w-full items-center justify-between rounded-2xl bg-[var(--bg-elevated)] px-4 py-3.5 text-left text-sm font-medium transition-transform active:scale-[0.98]"
          >
            <span>Dedicar canción</span>
            <span className="text-xs text-[var(--ink-muted)]">›</span>
          </button>
        </div>
      </BottomSheet>

      {/* BottomSheet: Create Album */}
      <BottomSheet
        isOpen={showAlbumSheet}
        title="Nuevo álbum"
        size="form"
        onClose={() => setShowAlbumSheet(false)}
      >
        <div className="space-y-3.5">
          <input
            type="text"
            value={albumTitle}
            onChange={(e) => setAlbumTitle(e.target.value)}
            placeholder="Nombre del álbum (ej. Verano 2026) *"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-3 text-sm outline-none"
          />
          <input
            type="text"
            value={albumSubtitle}
            onChange={(e) => setAlbumSubtitle(e.target.value)}
            placeholder="Descripción corta (opcional)"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-3 text-sm outline-none"
          />
          <PillButton
            fullWidth
            disabled={!albumTitle.trim() || isSavingAlbum}
            onClick={() => void handleCreateAlbum()}
          >
            {isSavingAlbum ? (
              <>
                <Spinner /> Guardando álbum...
              </>
            ) : (
              'Crear álbum'
            )}
          </PillButton>
        </div>
      </BottomSheet>

      {/* BottomSheet: New Memory (1 photo) */}
      <BottomSheet
        isOpen={showMemorySheet}
        title="Nuevo recuerdo (1 foto)"
        size="form"
        onClose={() => setShowMemorySheet(false)}
      >
        <div className="space-y-3.5">
          <label className="relative flex h-36 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)] transition-colors hover:border-[var(--aura-accent)]/60">
            {isUploadingPhoto ? (
              <div className="flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
                <Spinner /> Optimizando y subiendo...
              </div>
            ) : memPhotoUrl ? (
              <MediaImage src={memPhotoUrl} alt="Foto del recuerdo" />
            ) : (
              <div className="space-y-1 text-center">
                <p className="text-xs font-semibold text-[var(--ink-primary)]">
                  + Subir foto del recuerdo *
                </p>
                <p className="text-[10px] text-[var(--ink-muted)]">
                  JPG, PNG o WebP (máx. 5 MB)
                </p>
              </div>
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => void handleSinglePhotoUpload(e)}
              className="sr-only"
            />
          </label>

          {uploadError && (
            <p className="text-xs text-rose-400">{uploadError}</p>
          )}

          <input
            type="text"
            value={memTitle}
            onChange={(e) => setMemTitle(e.target.value)}
            placeholder="Título del recuerdo *"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm outline-none"
          />

          <div className="space-y-2">
            <PlaceAutocompleteInput
              value={memLocation}
              onChangeText={(text) => {
                setMemLocation(text);
                setMemLatitude(undefined);
                setMemLongitude(undefined);
              }}
              onSelectPlace={(place) => {
                setMemLocation(place.location);
                setMemLatitude(place.latitude);
                setMemLongitude(place.longitude);
              }}
              placeholder="Lugar exacto (ej. Parque México, Oaxaca)"
            />
            <input
              type="date"
              value={memDate}
              onChange={(e) => setMemDate(e.target.value)}
              aria-label="Fecha del recuerdo"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <CustomSelect
              label="Categoría"
              value={memTag}
              options={MEMORY_TAG_OPTIONS}
              onChange={(val) => setMemTag(val as MemoryTag)}
            />
            <CustomSelect
              label="Álbum"
              value={memAlbumId}
              options={albumSelectOptions}
              onChange={setMemAlbumId}
            />
          </div>

          <div className="space-y-1.5">
            <span className="block text-[11px] font-medium text-[var(--ink-secondary)]">
              Mood / Color para tu Anillo del Año
            </span>
            <div className="flex gap-2">
              {MOOD_COLORS.map((mood) => {
                const active = memMoodColor === mood.hex;
                return (
                  <button
                    key={mood.hex}
                    type="button"
                    onClick={() => setMemMoodColor(mood.hex)}
                    title={mood.label}
                    className={`h-7 w-7 rounded-full border-2 transition-transform ${active
                        ? 'scale-110 border-white'
                        : 'border-transparent opacity-70'
                      }`}
                    style={{ backgroundColor: mood.hex }}
                  />
                );
              })}
            </div>
          </div>

          <textarea
            rows={2}
            value={memStory}
            onChange={(e) => setMemStory(e.target.value)}
            placeholder="Historia detrás de este momento..."
            className="w-full resize-none rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-sm outline-none"
          />

          <PillButton
            fullWidth
            disabled={
              !memTitle.trim() ||
              !memPhotoUrl ||
              isSavingMemory ||
              isUploadingPhoto
            }
            onClick={() => void handleCreateMemory()}
          >
            {isSavingMemory ? (
              <>
                <Spinner /> Guardando recuerdo...
              </>
            ) : (
              'Guardar recuerdo'
            )}
          </PillButton>
        </div>
      </BottomSheet>

      {/* Gallery: Objects Shared-Element Detail View */}
      {/* Memory Detail Modal via Portal so it sits above Bottom Dock & respects iOS Safe Areas */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {selectedMemory && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4">
                <motion.button
                  type="button"
                  aria-label="Cerrar detalle"
                  onClick={() => setSelectedMemoryId(null)}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-black/90 backdrop-blur-md"
                />

                <motion.div
                  layoutId={`memory-card-${selectedMemory.id}`}
                  transition={{ type: 'spring', stiffness: 340, damping: 32 }}
                  className="relative z-10 flex h-dvh w-full max-w-[430px] flex-col overflow-y-auto bg-[var(--bg-canvas)] pt-[env(safe-area-inset-top)] pb-[max(2rem,env(safe-area-inset-bottom))] sm:h-[844px] sm:max-h-[92dvh] sm:rounded-[34px] sm:border sm:border-white/15 sm:pt-0"
                >
                  {/* Top Bar */}
                  <div className="flex shrink-0 items-center justify-between gap-2 px-5 py-3">
                    <button
                      type="button"
                      onClick={() => setSelectedMemoryId(null)}
                      aria-label="Volver a recuerdos"
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-[var(--bg-surface)] text-base text-white transition-transform active:scale-95"
                    >
                      ‹
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          void actions.toggleMemoryFavorite(selectedMemory.id)
                        }
                        aria-label="Marcar como favorito"
                        className={`flex h-9 w-9 items-center justify-center rounded-full border border-white/15 transition-transform active:scale-95 ${selectedMemory.isFavorite
                            ? 'bg-[#F2A388]/20 text-[#F2A388]'
                            : 'bg-[var(--bg-surface)] text-white/75'
                          }`}
                      >
                        <svg
                          width="15"
                          height="15"
                          viewBox="0 0 24 24"
                          fill={selectedMemory.isFavorite ? 'currentColor' : 'none'}
                          stroke="currentColor"
                          strokeWidth="2"
                          aria-hidden="true"
                        >
                          <path d="M12 20.5s-7.5-4.7-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 3.1c0 5.5-7.5 10.2-7.5 10.2Z" />
                        </svg>
                      </button>

                      <button
                        type="button"
                        disabled={isSharingCard}
                        onClick={() => {
                          setIsSharingCard(true);
                          void shareMemoryStoryCard(selectedMemory).finally(() =>
                            setIsSharingCard(false),
                          );
                        }}
                        className="rounded-full border border-white/15 bg-[var(--bg-surface)] px-3 py-1.5 text-[11px] font-medium text-white transition-transform active:scale-95 disabled:opacity-50"
                      >
                        {isSharingCard ? 'Creando...' : 'Compartir'}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (!isEditingMemory) {
                            setEditTitle(selectedMemory.title);
                            setEditStory(selectedMemory.story);
                            setEditLocation(selectedMemory.location ?? '');
                            setEditLatitude(selectedMemory.latitude ?? null);
                            setEditLongitude(selectedMemory.longitude ?? null);
                            setEditDate(selectedMemory.memoryDate);
                            setEditAlbumId(selectedMemory.albumId ?? '');
                          }
                          setIsEditingMemory((prev) => !prev);
                        }}
                        className="rounded-full border border-white/15 bg-[var(--bg-surface)] px-3 py-1.5 text-[11px] font-medium text-white"
                      >
                        {isEditingMemory ? 'Cancelar' : 'Editar'}
                      </button>
                    </div>
                  </div>

                  {/* Full Photo with Double-Tap Favorite + Horizontal Swipe Navigation */}
                  <motion.div
                    layoutId={`memory-photo-${selectedMemory.id}`}
                    onPointerDown={(e) => {
                      swipeStartXRef.current = e.clientX;
                    }}
                    onPointerUp={(e) => {
                      if (swipeStartXRef.current !== null) {
                        const dx = e.clientX - swipeStartXRef.current;
                        if (dx < -48) {
                          stepSelectedMemory(1);
                        } else if (dx > 48) {
                          stepSelectedMemory(-1);
                        }
                      }
                      swipeStartXRef.current = null;
                    }}
                    onDoubleClick={() => triggerFavoriteBurst(selectedMemory.id)}
                    onTouchEnd={() => {
                      const now = Date.now();
                      if (now - lastTapRef.current < 280) {
                        triggerFavoriteBurst(selectedMemory.id);
                      }
                      lastTapRef.current = now;
                    }}
                    className="relative mx-4 flex max-h-[54dvh] shrink-0 touch-pan-y select-none items-center justify-center overflow-hidden rounded-[24px] bg-black"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={selectedMemory.photoUrl}
                      alt={selectedMemory.title}
                      className="max-h-[54dvh] w-full object-contain"
                    />
                    <AnimatePresence>
                      {showHeartBurst && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.4 }}
                          animate={{ opacity: 1, scale: 1.15 }}
                          exit={{ opacity: 0, scale: 1.4 }}
                          transition={{ duration: 0.35 }}
                          className="pointer-events-none absolute inset-0 flex items-center justify-center"
                        >
                          <svg
                            width="72"
                            height="72"
                            viewBox="0 0 24 24"
                            fill="#F2A388"
                            className="drop-shadow-[0_8px_24px_rgba(0,0,0,0.6)]"
                            aria-hidden="true"
                          >
                            <path d="M12 20.5s-7.5-4.7-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 3.1c0 5.5-7.5 10.2-7.5 10.2Z" />
                          </svg>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ delay: 0.08, duration: 0.25 }}
                    className="space-y-4 px-6 pt-5"
                  >
                    {!isEditingMemory ? (
                      <>
                        <div>
                          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                            {selectedMemory.memoryDate}
                            {selectedMemory.location
                              ? ` · ${selectedMemory.location}`
                              : ''}
                            {` · ${selectedMemory.tag}`}
                          </p>
                          <h2 className="mt-1 text-3xl font-bold tracking-tight">
                            {selectedMemory.title}
                          </h2>
                        </div>

                        <div className="space-y-1.5">
                          <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--ink-secondary)]">
                            HISTORIA GUARDADA
                          </p>
                          <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                            {selectedMemory.story}
                          </p>
                        </div>

                        {typeof selectedMemory.latitude === 'number' &&
                          typeof selectedMemory.longitude === 'number' && (
                            <PlacesPassportMap
                              memories={[selectedMemory]}
                              heightClass="h-32"
                              interactive={false}
                            />
                          )}
                      </>
                    ) : (
                      <div className="space-y-3">
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          placeholder="Título del recuerdo"
                          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm font-semibold outline-none"
                        />
                        <div className="space-y-2">
                          <input
                            type="date"
                            value={editDate}
                            onChange={(e) => setEditDate(e.target.value)}
                            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs outline-none"
                          />
                          <PlaceAutocompleteInput
                            compact
                            value={editLocation}
                            onChangeText={(text) => {
                              setEditLocation(text);
                              setEditLatitude(null);
                              setEditLongitude(null);
                            }}
                            onSelectPlace={(place) => {
                              setEditLocation(place.location);
                              setEditLatitude(place.latitude);
                              setEditLongitude(place.longitude);
                            }}
                            placeholder="Lugar exacto (opcional)"
                          />
                        </div>
                        <textarea
                          rows={3}
                          value={editStory}
                          onChange={(e) => setEditStory(e.target.value)}
                          placeholder="Historia del recuerdo..."
                          className="w-full resize-none rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-sm outline-none"
                        />
                        {workspace.albums.length > 0 && (
                          <CustomSelect
                            label="Álbum"
                            value={editAlbumId}
                            options={albumSelectOptions}
                            onChange={setEditAlbumId}
                          />
                        )}
                        <div className="flex gap-2">
                          <PillButton
                            fullWidth
                            disabled={!editTitle.trim() || isUpdatingMemory}
                            onClick={() => {
                              setIsUpdatingMemory(true);
                              void actions
                                .updateMemory(selectedMemory.id, {
                                  title: editTitle,
                                  story: editStory,
                                  location: editLocation || undefined,
                                  latitude: editLatitude,
                                  longitude: editLongitude,
                                  memoryDate: editDate,
                                  albumId: editAlbumId || null,
                                })
                                .then(() => setIsEditingMemory(false))
                                .finally(() => setIsUpdatingMemory(false));
                            }}
                          >
                            {isUpdatingMemory ? 'Guardando...' : 'Guardar cambios'}
                          </PillButton>
                          <button
                            type="button"
                            onClick={() => {
                              if (confirmDeleteId === selectedMemory.id) {
                                const id = selectedMemory.id;
                                setConfirmDeleteId(null);
                                setSelectedMemoryId(null);
                                void actions.deleteMemory(id);
                              } else {
                                setConfirmDeleteId(selectedMemory.id);
                              }
                            }}
                            className={`shrink-0 rounded-full border px-4 py-2.5 text-xs font-semibold transition-colors ${confirmDeleteId === selectedMemory.id
                                ? 'border-rose-400 bg-rose-500 text-white'
                                : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                              }`}
                          >
                            {confirmDeleteId === selectedMemory.id
                              ? '¿Confirmar?'
                              : 'Eliminar'}
                          </button>
                        </div>
                      </div>
                    )}
                  </motion.div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body,
        )}
      <NotePreviewModal
        note={previewNote}
        onClose={() => setPreviewNoteId(null)}
        onReact={(id, next) => actions.reactToNote(id, next)}
        onTogglePin={(id) => actions.togglePinNote(id)}
        onDelete={(id) => actions.deleteNote(id)}
      />

      {/* BottomSheet: Rich Note Editor */}
      <BottomSheet
        isOpen={showNoteSheet}
        title="Nueva nota"
        size="form"
        onClose={() => setShowNoteSheet(false)}
      >
        <div className="space-y-3.5">
          <input
            type="text"
            value={noteTitle}
            onChange={(e) => setNoteTitle(e.target.value)}
            placeholder="Título (ej. Ideas de citas, Cosas que amo...) "
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm font-semibold outline-none"
          />

          <div className="space-y-1.5">
            <span className="block text-[11px] font-medium text-[var(--ink-secondary)]">
              Color de tarjeta
            </span>
            <div className="flex gap-2">
              {NOTE_CARD_COLORS.map((swatch) => {
                const active = noteColor === swatch.hex;
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    onClick={() => setNoteColor(swatch.hex)}
                    title={swatch.label}
                    className={`h-7 w-7 rounded-full border-2 transition-transform ${active
                        ? 'scale-110 border-white'
                        : 'border-white/15 opacity-75'
                      }`}
                    style={{ backgroundColor: swatch.hex }}
                  />
                );
              })}
            </div>
          </div>

          <textarea
            rows={4}
            value={noteContent}
            onChange={(e) => setNoteContent(e.target.value)}
            placeholder="Escribe tu nota, lista o carta..."
            className="w-full resize-none rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 text-sm leading-relaxed outline-none"
          />

          <VoiceNoteRecorder onRecorded={setVoiceBlob} />

          <DoodleCanvas onChange={setDoodleBlob} />

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <label className="inline-flex items-center gap-2 text-[var(--ink-secondary)]">
              <input
                type="checkbox"
                checked={pinNote}
                onChange={(e) => setPinNote(e.target.checked)}
              />
              Fijar mi nota en Inicio
            </label>
            <input
              type="date"
              value={unlockDate}
              onChange={(e) => setUnlockDate(e.target.value)}
              aria-label="Fecha de apertura opcional"
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs"
            />
          </div>

          <PillButton
            fullWidth
            disabled={
              (!noteContent.trim() && !voiceBlob && !doodleBlob) || isSavingNote
            }
            onClick={() => void handleCreateNote()}
          >
            {isSavingNote ? (
              <>
                <Spinner /> Guardando nota...
              </>
            ) : (
              'Guardar nota'
            )}
          </PillButton>
        </div>
      </BottomSheet>

      {/* BottomSheet: Filters (Category + Pasaporte de Lugares) */}
      <BottomSheet
        isOpen={showFilterSheet}
        title="Filtrar recuerdos"
        onClose={() => setShowFilterSheet(false)}
      >
        <div className="space-y-5">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[var(--ink-secondary)]">
              Categoría
            </p>
            <div className="flex flex-wrap gap-2">
              {TAG_FILTERS.map((tag) => (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => setTagFilter(tag.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${tagFilter === tag.id
                      ? 'bg-[var(--cta-bg)] font-semibold text-[var(--cta-ink)]'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)]'
                    }`}
                >
                  {tag.label}
                </button>
              ))}
            </div>
          </div>

          {placeCounts.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[var(--ink-secondary)]">
                Pasaporte de lugares ({placeCounts.length})
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setPlaceFilter(null)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${placeFilter === null
                      ? 'bg-white/20 text-white'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)]'
                    }`}
                >
                  Todos los lugares
                </button>
                {placeCounts.map((entry) => (
                  <button
                    key={entry.place}
                    type="button"
                    onClick={() =>
                      setPlaceFilter((prev) =>
                        prev === entry.place ? null : entry.place,
                      )
                    }
                    className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${placeFilter === entry.place
                        ? 'bg-[#F2A388] font-semibold text-black'
                        : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)]'
                      }`}
                  >
                    {entry.place} · {entry.count}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-2 pt-1">
            {activeFilterCount > 0 && (
              <PillButton
                variant="glass"
                onClick={() => {
                  setTagFilter('all');
                  setPlaceFilter(null);
                  setOnlyFavorites(false);
                }}
              >
                Limpiar
              </PillButton>
            )}
            <PillButton fullWidth onClick={() => setShowFilterSheet(false)}>
              Ver resultados ({filteredMemories.length})
            </PillButton>
          </div>
        </div>
      </BottomSheet>
      {/* BottomSheet: Edit / Delete Album */}
      <BottomSheet
        isOpen={showEditAlbumSheet && Boolean(selectedAlbum)}
        title="Editar álbum"
        size="form"
        onClose={() => setShowEditAlbumSheet(false)}
      >
        {selectedAlbum && (
          <div className="space-y-4">
            <input
              type="text"
              value={editAlbumTitle}
              onChange={(e) => setEditAlbumTitle(e.target.value)}
              placeholder="Nombre del álbum"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm outline-none"
            />
            <input
              type="text"
              value={editAlbumSubtitle}
              onChange={(e) => setEditAlbumSubtitle(e.target.value)}
              placeholder="Subtítulo (opcional)"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm outline-none"
            />
            <div className="flex gap-2">
              <PillButton
                fullWidth
                disabled={!editAlbumTitle.trim() || isUpdatingAlbum}
                onClick={() => {
                  setIsUpdatingAlbum(true);
                  void actions
                    .updateAlbum(selectedAlbum.id, {
                      title: editAlbumTitle,
                      subtitle: editAlbumSubtitle || undefined,
                    })
                    .then(() => setShowEditAlbumSheet(false))
                    .finally(() => setIsUpdatingAlbum(false));
                }}
              >
                {isUpdatingAlbum ? 'Guardando...' : 'Guardar álbum'}
              </PillButton>
              <button
                type="button"
                onClick={() => {
                  const id = selectedAlbum.id;
                  setShowEditAlbumSheet(false);
                  setSelectedAlbumId(null);
                  void actions.deleteAlbum(id);
                }}
                className="shrink-0 rounded-full border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-300"
              >
                Eliminar
              </button>
            </div>
          </div>
        )}
      </BottomSheet>
    </section>
  );
}
