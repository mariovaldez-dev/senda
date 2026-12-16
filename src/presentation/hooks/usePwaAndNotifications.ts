'use client';

import { useCallback, useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  readonly prompt: () => Promise<void>;
  readonly userChoice: Promise<{ readonly outcome: 'accepted' | 'dismissed' }>;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

/**
 * Registers the PWA Service Worker, exposes install prompt state, and manages Web Push subscriptions.
 */
export function usePwaAndNotifications() {
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [isPushEnabled, setIsPushEnabled] = useState(false);
  const [isPushBusy, setIsPushBusy] = useState(false);
  const [pushError, setPushError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return undefined;
    }

    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as { readonly standalone?: boolean }).standalone === true;
    const iosDevice = /iphone|ipad|ipod/i.test(window.navigator.userAgent);

    if ('serviceWorker' in navigator) {
      void navigator.serviceWorker
        .register('/sw.js')
        .then(async (reg) => {
          const existing = await reg.pushManager.getSubscription();
          setIsInstalled(standalone);
          setIsIos(iosDevice);
          setIsPushEnabled(Boolean(existing));
        })
        .catch(() => {
          setIsInstalled(standalone);
          setIsIos(iosDevice);
        });
    }

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  const triggerInstall = useCallback(async () => {
    if (!installPrompt) {
      return;
    }
    await installPrompt.prompt();
    const result = await installPrompt.userChoice;
    if (result.outcome === 'accepted') {
      setIsInstalled(true);
      setInstallPrompt(null);
    }
  }, [installPrompt]);

  const enablePush = useCallback(async () => {
    const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!vapidKey || !('serviceWorker' in navigator) || !('PushManager' in window)) {
      setPushError(
        isIos && !isInstalled
          ? 'En iPhone primero agrega la app a tu pantalla de inicio (Compartir → Agregar a inicio).'
          : 'Tu navegador no soporta notificaciones Push.',
      );
      return;
    }

    setIsPushBusy(true);
    setPushError(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setPushError('Permiso de notificaciones denegado.');
        return;
      }

      const reg = await navigator.serviceWorker.ready;
      const subscription = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey),
      });

      const response = await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(subscription.toJSON()),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as {
          readonly error?: string;
        };
        throw new Error(data.error ?? 'No se pudo activar el canal push.');
      }

      setIsPushEnabled(true);
    } catch (err) {
      const rawMessage = err instanceof Error ? err.message : '';
      if (rawMessage.toLowerCase().includes('push service')) {
        setPushError(
          'Tu navegador bloqueó el registro Push. Prueba fuera de modo incógnito (en Brave activa "Google services for push messaging" en Ajustes → Privacidad).',
        );
      } else {
        setPushError(rawMessage || 'Error al activar notificaciones.');
      }
    } finally {
      setIsPushBusy(false);
    }
  }, [isInstalled, isIos]);

  const disablePush = useCallback(async () => {
    if (!('serviceWorker' in navigator)) {
      return;
    }
    setIsPushBusy(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      const existing = await reg.pushManager.getSubscription();
      if (existing) {
        await fetch('/api/push/subscribe', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ endpoint: existing.endpoint }),
        });
        await existing.unsubscribe();
      }
      setIsPushEnabled(false);
    } finally {
      setIsPushBusy(false);
    }
  }, []);

  return {
    canPromptInstall: Boolean(installPrompt),
    isInstalled,
    isIos,
    isPushEnabled,
    isPushBusy,
    pushError,
    triggerInstall,
    enablePush,
    disablePush,
  };
}
