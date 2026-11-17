import { registerSW } from 'virtual:pwa-register';

export interface PwaRegisterCallbacks {
  onNeedRefresh?: () => void;
  onOfflineReady?: () => void;
}

export function registerAppSW(
  callbacks: PwaRegisterCallbacks = {}
): (reloadPage?: boolean) => Promise<void> {
  return registerSW({
    immediate: true,
    onNeedRefresh() {
      callbacks.onNeedRefresh?.();
    },
    onOfflineReady() {
      callbacks.onOfflineReady?.();
    },
  });
}
