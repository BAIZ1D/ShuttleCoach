import { useCallback, useEffect, useRef, useState } from 'react';
import type { EngineStatus } from '../engine/onnxPredictor';
import { registerAppSW } from '../utils/pwaRegister';

export type OfflineStatusState = 'warming' | 'ready' | 'offline' | 'preview';

export interface OfflineStatusMeta {
  label: string;
  dotClass: string;
  pillClass: string;
}

export const OFFLINE_STATUS_META: Record<OfflineStatusState, OfflineStatusMeta> =
  {
    warming: {
      label: 'Warming AI…',
      dotClass: 'bg-amber-400 animate-pulse',
      pillClass: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
    },
    ready: {
      label: 'Offline Ready',
      dotClass: 'bg-emerald-400',
      pillClass: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
    },
    offline: {
      label: 'Offline Mode',
      dotClass: 'bg-emerald-400',
      pillClass: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
    },
    preview: {
      label: 'Preview Engine',
      dotClass: 'bg-slate-400',
      pillClass: 'border-slate-600/60 bg-slate-800/80 text-slate-300',
    },
  };

export function deriveOfflineStatus(
  engineStatus: EngineStatus,
  isOnline: boolean
): OfflineStatusState {
  if (engineStatus === 'warming') {
    return 'warming';
  }
  if (engineStatus === 'fallback') {
    return 'preview';
  }
  return isOnline ? 'ready' : 'offline';
}

export function useOfflineStatus(engineStatus: EngineStatus) {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [swReady, setSwReady] = useState<boolean>(
    () =>
      typeof navigator !== 'undefined' &&
      'serviceWorker' in navigator &&
      Boolean(navigator.serviceWorker.controller)
  );
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const updateSWRef = useRef<(reloadPage?: boolean) => Promise<void>>(
    async () => undefined
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    updateSWRef.current = registerAppSW({
      onOfflineReady: () => setSwReady(true),
      onNeedRefresh: () => setUpdateAvailable(true),
    });

    if (typeof caches !== 'undefined') {
      caches
        .keys()
        .then((keys) => {
          if (keys.some((k) => k.startsWith('workbox-precache'))) {
            setSwReady(true);
          }
        })
        .catch(() => undefined);
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const applyUpdate = useCallback(() => {
    void updateSWRef.current(true);
  }, []);

  const statusState = deriveOfflineStatus(engineStatus, isOnline);

  return {
    statusState,
    isOnline,
    swReady,
    updateAvailable,
    applyUpdate,
  };
}
