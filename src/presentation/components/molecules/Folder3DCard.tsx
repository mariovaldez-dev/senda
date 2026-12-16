import type { Album3D } from '@/domain/entities';
import { MediaImage } from '@/presentation/components/atoms/MediaImage';

interface Folder3DCardProps {
  readonly album: Album3D;
  readonly isSelected?: boolean;
  readonly onSelect: (album: Album3D) => void;
}

/**
 * Stacked Obsidian Aura Album Card matching Stitch Recuerdos design.
 */
export function Folder3DCard({
  album,
  isSelected = false,
  onSelect,
}: Folder3DCardProps) {
  const coverPhoto = album.coverPhotos[0];

  return (
    <button
      type="button"
      onClick={() => onSelect(album)}
      className="group flex w-44 shrink-0 flex-col text-left transition-transform duration-200 active:scale-[0.98]"
    >
      {/* Peeking back card depth */}
      <div className="relative mx-3 -mb-2.5 h-4 overflow-hidden rounded-t-[14px] border border-b-0 border-white/[0.08] bg-[var(--bg-elevated)]">
        {coverPhoto && (
          <MediaImage
            src={coverPhoto}
            alt=""
            className="opacity-55 blur-[1px]"
          />
        )}
      </div>

      {/* Front album card */}
      <div
        className={`relative flex h-28 w-full flex-col justify-between overflow-hidden rounded-[22px] border p-4 backdrop-blur-xl transition-colors ${
          isSelected
            ? 'border-[var(--aura-accent)] ring-1 ring-[var(--aura-accent)]/40'
            : 'border-[var(--border-subtle)] group-hover:border-white/20'
        } bg-[var(--bg-surface)]`}
      >
        {coverPhoto && (
          <>
            <MediaImage
              src={coverPhoto}
              alt={album.title}
              className="opacity-30 transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/55 to-black/35" />
          </>
        )}

        <span
          aria-hidden="true"
          className="relative z-10 mx-auto h-1 w-8 rounded-full bg-white/20"
        />

        <div className="relative z-10 space-y-0.5">
          <p className="truncate text-sm font-semibold text-white">
            {album.title}
          </p>
          <p className="truncate text-[11px] text-white/65 tabular-nums">
            {album.itemCount} {album.itemCount === 1 ? 'recuerdo' : 'recuerdos'}
          </p>
        </div>
      </div>
    </button>
  );
}
