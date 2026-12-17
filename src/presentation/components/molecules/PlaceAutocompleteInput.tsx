'use client';

import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Spinner } from '@/presentation/components/atoms/Spinner';
import {
  ensureMapLibreWorker,
  OPENFREEMAP_DARK_STYLE,
} from '@/presentation/lib/maplibre-config';

interface NominatimSearchHit {
  readonly place_id: number;
  readonly display_name: string;
  readonly name?: string;
  readonly lat: string;
  readonly lon: string;
}

export interface PlaceSelection {
  readonly location: string;
  readonly latitude: number;
  readonly longitude: number;
}

interface PlaceAutocompleteInputProps {
  readonly value: string;
  readonly onChangeText: (value: string) => void;
  readonly onSelectPlace: (place: PlaceSelection) => void;
  readonly placeholder?: string;
  readonly compact?: boolean;
}

function formatPlaceLabel(displayName: string, shortName?: string): string {
  const parts = displayName
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (shortName && parts.length >= 2) {
    return `${shortName}, ${parts[1]}`;
  }
  return parts.slice(0, 2).join(', ') || displayName;
}

/**
 * Location input with OpenStreetMap Nominatim autocomplete and 1-tap GPS lookup.
 */
export function PlaceAutocompleteInput({
  value,
  onChangeText,
  onSelectPlace,
  placeholder = 'Buscar lugar exacto (ej. Parque México)...',
  compact = false,
}: PlaceAutocompleteInputProps) {
  const [results, setResults] = useState<readonly NominatimSearchHit[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showMapPicker, setShowMapPicker] = useState(false);
  const [pickedPoint, setPickedPoint] = useState<PlaceSelection | null>(null);
  const [isResolvingPin, setIsResolvingPin] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapPickerRef = useRef<HTMLDivElement | null>(null);
  const skipNextFetchRef = useRef(false);

  useEffect(() => {
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, []);

  useEffect(() => {
    if (skipNextFetchRef.current) {
      skipNextFetchRef.current = false;
      return;
    }
    const query = value.trim();
    if (query.length < 3) {
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&accept-language=es&q=${encodeURIComponent(query)}`,
          { signal: controller.signal },
        );
        if (res.ok) {
          const data = (await res.json()) as readonly NominatimSearchHit[];
          setResults(data);
          setShowDropdown(data.length > 0);
        }
      } catch {
        // Ignore abort/network errors cleanly
      } finally {
        setIsSearching(false);
      }
    }, 450);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [value]);

  const reverseGeocode = async (
    latitude: number,
    longitude: number,
  ): Promise<string> => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&accept-language=es`,
      );
      if (res.ok) {
        const data = (await res.json()) as {
          readonly display_name?: string;
          readonly address?: {
            readonly neighbourhood?: string;
            readonly suburb?: string;
            readonly city?: string;
            readonly town?: string;
            readonly village?: string;
            readonly state?: string;
          };
        };
        const addr = data.address;
        const city =
          addr?.city ?? addr?.town ?? addr?.village ?? addr?.state;
        const area = addr?.neighbourhood ?? addr?.suburb;
        return area && city
          ? `${area}, ${city}`
          : city ??
              (data.display_name
                ? formatPlaceLabel(data.display_name)
                : `${latitude.toFixed(3)}, ${longitude.toFixed(3)}`);
      }
    } catch {
      // Fallback to coordinates below
    }
    return `${latitude.toFixed(3)}, ${longitude.toFixed(3)}`;
  };

  useEffect(() => {
    if (!showMapPicker) {
      return undefined;
    }
    const container = mapPickerRef.current;
    if (!container) {
      return undefined;
    }

    ensureMapLibreWorker();
    const startLng = pickedPoint?.longitude ?? -99.1332;
    const startLat = pickedPoint?.latitude ?? 19.4326;
    const map = new maplibregl.Map({
      container,
      style: OPENFREEMAP_DARK_STYLE,
      center: [startLng, startLat],
      zoom: pickedPoint ? 14 : 5,
      attributionControl: false,
    });
    map.addControl(
      new maplibregl.NavigationControl({ showCompass: false }),
      'top-right',
    );

    const marker = new maplibregl.Marker({ color: '#F2A388', draggable: true })
      .setLngLat([startLng, startLat])
      .addTo(map);

    const resolveAt = async (lat: number, lng: number) => {
      setIsResolvingPin(true);
      const label = await reverseGeocode(lat, lng);
      setPickedPoint({ location: label, latitude: lat, longitude: lng });
      setIsResolvingPin(false);
    };

    map.on('click', (e) => {
      marker.setLngLat([e.lngLat.lng, e.lngLat.lat]);
      void resolveAt(e.lngLat.lat, e.lngLat.lng);
    });

    marker.on('dragend', () => {
      const pos = marker.getLngLat();
      void resolveAt(pos.lat, pos.lng);
    });

    if (!pickedPoint && typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          map.flyTo({
            center: [pos.coords.longitude, pos.coords.latitude],
            zoom: 13,
          });
          marker.setLngLat([pos.coords.longitude, pos.coords.latitude]);
          void resolveAt(pos.coords.latitude, pos.coords.longitude);
        },
        () => undefined,
        { enableHighAccuracy: false, timeout: 5000 },
      );
    }

    return () => {
      marker.remove();
      map.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showMapPicker]);

  const handleUseGps = () => {
    if (
      typeof navigator === 'undefined' ||
      !('geolocation' in navigator) ||
      isLocating
    ) {
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&accept-language=es`,
          );
          if (res.ok) {
            const data = (await res.json()) as {
              readonly display_name?: string;
              readonly address?: {
                readonly neighbourhood?: string;
                readonly suburb?: string;
                readonly city?: string;
                readonly town?: string;
                readonly village?: string;
                readonly state?: string;
              };
            };
            const addr = data.address;
            const city =
              addr?.city ?? addr?.town ?? addr?.village ?? addr?.state;
            const area = addr?.neighbourhood ?? addr?.suburb;
            const label =
              area && city
                ? `${area}, ${city}`
                : city ??
                  (data.display_name
                    ? formatPlaceLabel(data.display_name)
                    : `${latitude.toFixed(3)}, ${longitude.toFixed(3)}`);
            skipNextFetchRef.current = true;
            setShowDropdown(false);
            onSelectPlace({ location: label, latitude, longitude });
          }
        } catch {
          skipNextFetchRef.current = true;
          onSelectPlace({
            location: `${latitude.toFixed(3)}, ${longitude.toFixed(3)}`,
            latitude,
            longitude,
          });
        } finally {
          setIsLocating(false);
        }
      },
      () => {
        setIsLocating(false);
      },
      { enableHighAccuracy: false, timeout: 8000 },
    );
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="flex gap-1.5">
        <div className="relative min-w-0 flex-1">
          <input
            type="text"
            value={value}
            onFocus={() => {
              if (results.length > 0) {
                setShowDropdown(true);
              }
            }}
            onChange={(e) => {
              const nextValue = e.target.value;
              if (nextValue.trim().length < 3) {
                setResults([]);
                setShowDropdown(false);
              } else {
                setShowDropdown(true);
              }
              onChangeText(nextValue);
            }}
            placeholder={placeholder}
            className={`w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 outline-none ${
              compact ? 'py-2 text-xs' : 'py-2.5 text-sm'
            }`}
          />
          {isSearching && (
            <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2">
              <Spinner className="h-3.5 w-3.5" />
            </span>
          )}
        </div>

        <button
          type="button"
          disabled={isLocating}
          onClick={handleUseGps}
          aria-label="Usar mi ubicación actual"
          className={`inline-flex shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] disabled:opacity-50 ${
            compact ? 'px-2.5 py-2 text-[11px]' : 'px-3 py-2.5 text-xs'
          }`}
        >
          {isLocating ? <Spinner className="h-3.5 w-3.5" /> : 'GPS'}
        </button>

        <button
          type="button"
          onClick={() => setShowMapPicker(true)}
          aria-label="Elegir punto en el mapa"
          className={`inline-flex shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] ${
            compact ? 'px-2.5 py-2 text-[11px]' : 'px-3 py-2.5 text-xs'
          }`}
        >
          Mapa
        </button>
      </div>

      {showDropdown && results.length > 0 && (
        <div className="absolute left-0 right-0 top-full z-40 mt-1.5 max-h-48 overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[#141419] p-1 shadow-2xl">
          {results.map((hit) => {
            const label = formatPlaceLabel(hit.display_name, hit.name);
            return (
              <button
                key={hit.place_id}
                type="button"
                onClick={() => {
                  skipNextFetchRef.current = true;
                  setShowDropdown(false);
                  onSelectPlace({
                    location: label,
                    latitude: Number(hit.lat),
                    longitude: Number(hit.lon),
                  });
                }}
                className="block w-full rounded-xl px-3 py-2 text-left transition-colors hover:bg-white/10"
              >
                <p className="truncate text-xs font-semibold text-white">
                  {label}
                </p>
                <p className="truncate text-[10px] text-white/55">
                  {hit.display_name}
                </p>
              </button>
            );
          })}
        </div>
      )}

      {showMapPicker &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => setShowMapPicker(false)}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[410px] space-y-3 rounded-[26px] border border-white/15 bg-[#121216] p-4 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-white">
                    Elige el lugar en el mapa
                  </p>
                  <p className="text-[11px] text-white/60">
                    Toca o arrastra el pin al punto exacto
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowMapPicker(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-xs text-white/80"
                >
                  ✕
                </button>
              </div>

              <div
                ref={mapPickerRef}
                data-no-pull-refresh="true"
                className="h-72 w-full overflow-hidden rounded-2xl border border-white/10 bg-[#0B0B0F]"
              />

              <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-black/40 px-3.5 py-2.5">
                <p className="min-w-0 truncate text-xs text-white/85">
                  {isResolvingPin
                    ? 'Buscando nombre del lugar...'
                    : pickedPoint
                      ? pickedPoint.location
                      : 'Toca un punto en el mapa'}
                </p>
                <button
                  type="button"
                  disabled={!pickedPoint || isResolvingPin}
                  onClick={() => {
                    if (!pickedPoint) {
                      return;
                    }
                    skipNextFetchRef.current = true;
                    setShowDropdown(false);
                    setShowMapPicker(false);
                    onSelectPlace(pickedPoint);
                  }}
                  className="shrink-0 rounded-full bg-[var(--cta-bg)] px-4 py-1.5 text-xs font-semibold text-[var(--cta-ink)] disabled:opacity-40"
                >
                  Confirmar
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
