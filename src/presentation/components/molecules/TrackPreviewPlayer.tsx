'use client';

import { useEffect, useRef, useState } from 'react';
import { buildMusicDeepLink } from '@/application/couple-use-cases';
import type { MusicAppId, SharedTrack } from '@/domain/entities';
import { GlassCard } from '@/presentation/components/atoms/GlassCard';
import { MediaImage } from '@/presentation/components/atoms/MediaImage';

interface TrackPreviewPlayerProps {
  readonly track: SharedTrack;
  readonly preferredApp: MusicAppId;
  readonly currentUserName?: string;
}

/**
 * Plays official 30s audio previews in-app and provides universal Deep Links.
 */
export function TrackPreviewPlayer({
  track,
  preferredApp,
  currentUserName,
}: TrackPreviewPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    return () => {
      if (audio) {
        audio.pause();
      }
    };
  }, []);

  const togglePlayback = async () => {
    const audio = audioRef.current;
    if (!audio || !track.previewUrl) {
      return;
    }
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    }
  };

  const primaryDeepLink = buildMusicDeepLink(track, preferredApp);
  const spotifyLink = buildMusicDeepLink(track, 'spotify');
  const appleLink = buildMusicDeepLink(track, 'apple_music');
  const amazonLink = buildMusicDeepLink(track, 'amazon_music');

  return (
    <GlassCard className="space-y-3.5 p-4">
      {track.previewUrl && (
        <audio
          ref={audioRef}
          src={track.previewUrl}
          onEnded={() => setIsPlaying(false)}
          preload="none"
        />
      )}

      <div className="flex items-center gap-3.5">
        <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-muted)]">
          {track.artworkUrl ? (
            <MediaImage src={track.artworkUrl} alt={track.trackName} />
          ) : (
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M9 18V5l12-2v13" />
              <circle cx="6" cy="18" r="3" />
              <circle cx="18" cy="16" r="3" />
            </svg>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-medium text-[var(--aura-accent)]">
            {currentUserName &&
            track.dedicatedByName.trim().toLowerCase() ===
              currentUserName.trim().toLowerCase()
              ? 'Dedicaste esta canción'
              : `${track.dedicatedByName} te dedicó`}
          </p>
          <p className="truncate text-sm font-semibold text-[var(--ink-primary)]">
            {track.trackName}
          </p>
          <p className="truncate text-xs text-[var(--ink-secondary)]">
            {track.artistName}
          </p>
        </div>

        {track.previewUrl ? (
          <button
            type="button"
            onClick={() => void togglePlayback()}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--cta-bg)] text-[var(--cta-ink)] transition-transform active:scale-95"
            aria-label={isPlaying ? 'Pausar preview' : 'Reproducir 30s'}
          >
            {isPlaying ? (
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <rect x="6" y="4" width="4" height="16" rx="1" />
                <rect x="14" y="4" width="4" height="16" rx="1" />
              </svg>
            ) : (
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="translate-x-[1px]"
                aria-hidden="true"
              >
                <path d="M7 4.5v15l12-7.5-12-7.5z" />
              </svg>
            )}
          </button>
        ) : (
          <span className="rounded-full border border-[var(--border-subtle)] px-2.5 py-1 text-[10px] text-[var(--ink-muted)]">
            Link
          </span>
        )}
      </div>

      {track.dedicationNote && (
        <p className="text-xs italic text-[var(--ink-secondary)]">
          “{track.dedicationNote}”
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        <a
          href={primaryDeepLink.url}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-full bg-[var(--cta-bg)] px-3 py-1.5 text-[11px] font-semibold text-[var(--cta-ink)]"
        >
          {primaryDeepLink.label} ↗
        </a>
        {preferredApp !== 'spotify' && (
          <a
            href={spotifyLink.url}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[11px] text-[var(--ink-secondary)]"
          >
            Spotify
          </a>
        )}
        {preferredApp !== 'apple_music' && (
          <a
            href={appleLink.url}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[11px] text-[var(--ink-secondary)]"
          >
            Apple Music
          </a>
        )}
        {preferredApp !== 'amazon_music' && (
          <a
            href={amazonLink.url}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[11px] text-[var(--ink-secondary)]"
          >
            Amazon
          </a>
        )}
      </div>
    </GlassCard>
  );
}
