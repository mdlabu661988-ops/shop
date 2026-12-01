import { Workbox } from 'workbox-window';

export interface OfflineAction {
  id: string;
  type: 'mfs' | 'recharge' | 'sale' | 'expense' | 'order' | 'customer';
  url: string;
  method: string;
  body: any;
  title: string;
  timestamp: string;
}

const OFFLINE_QUEUE_KEY = 'deshishop_offline_queue';
const RELOADED_VERSION_KEY = 'deshishop_sw_reloaded_version';

export function getOfflineQueue(): OfflineAction[] {
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveOfflineQueue(queue: OfflineAction[]) {
  try {
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
  } catch (err) {
    console.error('Failed to save offline queue:', err);
  }
}

export function addOfflineAction(action: Omit<OfflineAction, 'id' | 'timestamp'>): OfflineAction {
  const newAction: OfflineAction = {
    ...action,
    id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    timestamp: new Date().toISOString(),
  };
  const queue = getOfflineQueue();
  queue.push(newAction);
  saveOfflineQueue(queue);
  return newAction;
}

export function removeOfflineAction(id: string) {
  const queue = getOfflineQueue().filter((item) => item.id !== id);
  saveOfflineQueue(queue);
}

export function clearOfflineQueue() {
  try {
    localStorage.removeItem(OFFLINE_QUEUE_KEY);
  } catch {}
}

export async function syncOfflineQueue(fetchWithAuth: (url: string, options?: any) => Promise<Response>): Promise<{
  successCount: number;
  failedCount: number;
}> {
  const queue = getOfflineQueue();
  if (queue.length === 0) return { successCount: 0, failedCount: 0 };

  let successCount = 0;
  let failedCount = 0;
  const remaining: OfflineAction[] = [];

  for (const item of queue) {
    try {
      const res = await fetchWithAuth(item.url, {
        method: item.method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(item.body),
      });

      if (res.ok) {
        successCount++;
      } else {
        failedCount++;
        remaining.push(item);
      }
    } catch {
      failedCount++;
      remaining.push(item);
    }
  }

  saveOfflineQueue(remaining);
  return { successCount, failedCount };
}

let wb: Workbox | null = null;
let initialBuildVersion: string | null = null;
let isReloadingForUpdate = false;
let updateListeners: Array<(version: string) => void> = [];

export function onAppUpdateApplying(cb: (version: string) => void) {
  updateListeners.push(cb);
  return () => {
    updateListeners = updateListeners.filter((fn) => fn !== cb);
  };
}

function triggerSafeUpdateReload(newVersion: string) {
  if (isReloadingForUpdate) return;
  try {
    const lastReloaded = sessionStorage.getItem(RELOADED_VERSION_KEY);
    if (lastReloaded === newVersion) return;
    sessionStorage.setItem(RELOADED_VERSION_KEY, newVersion);
  } catch {
    // ignore sessionStorage errors
  }

  isReloadingForUpdate = true;
  updateListeners.forEach((cb) => {
    try {
      cb(newVersion);
    } catch {
      // ignore listener errors
    }
  });

  // Never clear localStorage (auth, shop selection, offline queue are preserved).
  // Only refresh static HTML/JS/CSS bundle caches cleanly after a short visual delay.
  setTimeout(async () => {
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          await reg.update();
        }
      }
    } catch {
      // ignore
    }
    window.location.reload();
  }, 900);
}

export async function checkForAppUpdates(): Promise<boolean> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return false;
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        reg.update().catch(() => {});
      }
    }

    const res = await fetch('/api/app-version', {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
    });
    if (!res.ok) return false;
    const data = await res.json();
    const serverVersion = data?.buildVersion;
    if (!serverVersion) return false;

    if (!initialBuildVersion) {
      initialBuildVersion = serverVersion;
      return false;
    }

    if (initialBuildVersion !== serverVersion) {
      triggerSafeUpdateReload(serverVersion);
      return true;
    }
  } catch {
    // Ignore transient network errors while offline
  }
  return false;
}

export function registerSW(onUpdate?: (version: string) => void) {
  if (onUpdate) {
    onAppUpdateApplying(onUpdate);
  }

  if (
    'serviceWorker' in navigator &&
    (window.location.protocol === 'https:' ||
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1')
  ) {
    wb = new Workbox('/sw.js', { updateViaCache: 'none' });

    const hadController = !!navigator.serviceWorker.controller;

    // If a new SW enters waiting state, immediately instruct it to activate
    wb.addEventListener('waiting', () => {
      wb?.messageSkipWaiting();
    });

    // When a new SW takes over an already-controlled tab/WebAPK, reload safely with all data intact
    wb.addEventListener('controlling', (event) => {
      if (hadController || event.isUpdate) {
        triggerSafeUpdateReload(`sw-ctrl-${Date.now()}`);
      }
    });

    navigator.serviceWorker.addEventListener('message', (event) => {
      if (event.data?.type === 'SW_ACTIVATED' && hadController) {
        const version = event.data.version || `sw-${Date.now()}`;
        // Clear old stale version marker if server restarted with new version
        if (initialBuildVersion && !version.includes(initialBuildVersion)) {
          triggerSafeUpdateReload(version);
        }
      }
    });

    wb.register()
      .then((reg) => {
        if (reg?.waiting) {
          wb?.messageSkipWaiting();
        }
        checkForAppUpdates();
      })
      .catch((err) => {
        console.warn('[Workbox] Service worker registration failed:', err);
      });

    // Periodically check for updates in installed PC/Mobile Web APKs & whenever app gains focus
    window.addEventListener('focus', () => {
      checkForAppUpdates();
    });
    window.addEventListener('online', () => {
      checkForAppUpdates();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        checkForAppUpdates();
      }
    });
    setInterval(() => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        checkForAppUpdates();
      }
    }, 45000);

    return wb;
  }

  // Fallback polling even if SW isn't active (e.g. non-secure preview)
  checkForAppUpdates();
  window.addEventListener('focus', () => checkForAppUpdates());
  window.addEventListener('online', () => checkForAppUpdates());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      checkForAppUpdates();
    }
  });
  setInterval(() => {
    if (document.visibilityState === 'visible' && navigator.onLine) {
      checkForAppUpdates();
    }
  }, 45000);

  return null;
}
