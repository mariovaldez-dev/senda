'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const CHECK_COOLDOWN_MS = 30_000;

/**
 * Detects new production deployments when a PWA/iPhone user resumes the app from background.
 */
export function AppUpdateWatcher() {
  const [hasUpdate, setHasUpdate] = useState(false);
  const initialBuildIdRef = useRef<string | null>(null);
  const lastCheckedRef = useRef<number>(0);

  const checkVersion = useCallback(async () => {
    const now = Date.now();
    if (now - lastCheckedRef.current < CHECK_COOLDOWN_MS) {
      return;
    }
    lastCheckedRef.current = now;

    if ('serviceWorker' in navigator) {
      void navigator.serviceWorker
        .getRegistration()
        .then((reg) => reg?.update())
        .catch(() => undefined);
    }

    try {
      const response = await fetch('/api/version', { cache: 'no-store' });
      if (!response.ok) {
        return;
      }
      const data = (await response.json()) as { readonly buildId?: string };
      const buildId = data.buildId;
      if (!buildId) {
        return;
      }

      if (!initialBuildIdRef.current) {
        initialBuildIdRef.current = buildId;
        return;
      }

      if (buildId !== 'dev' && buildId !== initialBuildIdRef.current) {
        setHasUpdate(true);
      }
    } catch {
      // Ignore offline/network errors during background resume
    }
  }, []);

  useEffect(() => {
    const initTimer = window.setTimeout(() => {
      void checkVersion();
    }, 0);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void checkVersion();
      }
    };

    const handleFocus = () => {
      void checkVersion();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocus);

    return () => {
      window.clearTimeout(initTimer);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleFocus);
    };
  }, [checkVersion]);

  if (!hasUpdate) {
    return null;
  }

  return (
    <div className="fixed inset-x-0 top-3 z-50 flex justify-center px-4">
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="inline-flex items-center gap-2.5 rounded-full border border-[#F2A388]/40 bg-[var(--bg-surface)]/95 px-4 py-2 text-xs font-medium text-white shadow-xl backdrop-blur-xl transition-transform active:scale-95"
      >
        <span className="h-2 w-2 rounded-full bg-[#F2A388]" />
        <span>Nueva versión disponible</span>
        <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-black">
          Actualizar
        </span>
      </button>
    </div>
  );
}
