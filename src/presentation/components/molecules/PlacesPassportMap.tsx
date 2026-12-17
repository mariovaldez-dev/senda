'use client';

import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useEffect, useMemo, useRef } from 'react';
import type { Memory } from '@/domain/entities';
import {
  ensureMapLibreWorker,
  OPENFREEMAP_DARK_STYLE,
} from '@/presentation/lib/maplibre-config';

interface PlacesPassportMapProps {
  readonly memories: readonly Memory[];
  readonly onSelectMemory?: (memoryId: string) => void;
  readonly heightClass?: string;
  readonly interactive?: boolean;
  readonly showEmptyMap?: boolean;
}

/**
 * Dark MapLibre GL map displaying couple memory pins with photo thumbnails.
 */
export function PlacesPassportMap({
  memories,
  onSelectMemory,
  heightClass = 'h-64',
  interactive = true,
  showEmptyMap = false,
}: PlacesPassportMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const geoMemories = useMemo(
    () =>
      memories.filter(
        (m): m is Memory & { readonly latitude: number; readonly longitude: number } =>
          typeof m.latitude === 'number' && typeof m.longitude === 'number',
      ),
    [memories],
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container || (geoMemories.length === 0 && !showEmptyMap)) {
      return undefined;
    }

    ensureMapLibreWorker();
    const first = geoMemories[0];
    const map = new maplibregl.Map({
      container,
      style: OPENFREEMAP_DARK_STYLE,
      center: first ? [first.longitude, first.latitude] : [-99.1332, 19.4326],
      zoom: first ? (geoMemories.length === 1 ? 13 : 4) : 4,
      interactive,
      attributionControl: false,
    });

    const markers: maplibregl.Marker[] = [];

    for (const mem of geoMemories) {
      const el = document.createElement('button');
      el.type = 'button';
      el.ariaLabel = mem.title;
      el.className =
        'h-10 w-10 overflow-hidden rounded-full border-2 border-white bg-[#18181D] shadow-xl transition-transform hover:scale-110 active:scale-95';

      const img = document.createElement('img');
      img.src = mem.photoUrl;
      img.alt = mem.title;
      img.className = 'h-full w-full object-cover';
      el.appendChild(img);

      if (onSelectMemory) {
        el.addEventListener('click', () => onSelectMemory(mem.id));
      }

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([mem.longitude, mem.latitude])
        .addTo(map);
      markers.push(marker);
    }

    if (geoMemories.length > 1) {
      const bounds = new maplibregl.LngLatBounds();
      for (const mem of geoMemories) {
        bounds.extend([mem.longitude, mem.latitude]);
      }
      map.fitBounds(bounds, { padding: 48, maxZoom: 13, duration: 0 });
    }

    return () => {
      for (const marker of markers) {
        marker.remove();
      }
      map.remove();
    };
  }, [geoMemories, interactive, onSelectMemory, showEmptyMap]);

  if (geoMemories.length === 0 && !showEmptyMap) {
    return null;
  }

  return (
    <div
      data-no-pull-refresh="true"
      className={`relative w-full overflow-hidden rounded-[22px] border border-[var(--border-subtle)] bg-[#0B0B0F] ${heightClass}`}
    >
      <div ref={containerRef} className="h-full w-full" />
      {geoMemories.length === 0 && (
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex justify-center">
          <span className="rounded-full border border-white/15 bg-black/70 px-3 py-1 text-[11px] text-white/80 backdrop-blur-md">
            Elige un punto en el mapa al subir recuerdos para ver sus pins aquí
          </span>
        </div>
      )}
    </div>
  );
}
