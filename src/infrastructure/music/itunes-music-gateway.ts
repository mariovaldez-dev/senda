import type { IMusicGateway, MusicSearchResult } from '@/domain/repositories';

interface ITunesSearchItem {
  readonly trackId?: number;
  readonly trackName?: string;
  readonly artistName?: string;
  readonly artworkUrl100?: string;
  readonly previewUrl?: string;
  readonly trackViewUrl?: string;
}

interface ITunesSearchResponse {
  readonly results?: readonly ITunesSearchItem[];
}

/**
 * Public iTunes Search API adapter for 30s official audio previews & artwork.
 */
export class ITunesMusicGateway implements IMusicGateway {
  async searchTracks(query: string): Promise<readonly MusicSearchResult[]> {
    const trimmed = query.trim();
    if (!trimmed) {
      return [];
    }

    const endpoint = `https://itunes.apple.com/search?term=${encodeURIComponent(
      trimmed,
    )}&entity=song&limit=6`;

    const response = await fetch(endpoint);
    if (!response.ok) {
      throw new Error('No se pudo consultar el catálogo musical.');
    }

    const data = (await response.json()) as ITunesSearchResponse;
    const items = data.results ?? [];

    return items
      .filter(
        (item): item is Required<
          Pick<ITunesSearchItem, 'trackId' | 'trackName' | 'artistName' | 'artworkUrl100'>
        > &
          ITunesSearchItem =>
          Boolean(item.trackId && item.trackName && item.artistName && item.artworkUrl100),
      )
      .map((item) => ({
        externalId: String(item.trackId),
        trackName: item.trackName,
        artistName: item.artistName,
        artworkUrl: item.artworkUrl100.replace('100x100bb', '300x300bb'),
        previewUrl: item.previewUrl,
        appleMusicUrl:
          item.trackViewUrl ??
          `https://music.apple.com/search?term=${encodeURIComponent(
            `${item.trackName} ${item.artistName}`,
          )}`,
      }));
  }
}
