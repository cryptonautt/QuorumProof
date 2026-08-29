import { useEffect, useState } from 'react';

/**
 * Registers the QuorumProof service worker and tracks online/offline state.
 * Returns `isOnline` — true when the browser has network access.
 *
 * Offline behavior:
 *  - GET requests are served from cache when network is unavailable
 *  - Mutations (POST/PUT/DELETE) fail immediately when offline
 *  - Failed mutations are NOT queued or replayed (future enhancement tracked in #1453)
 *
 * The service worker provides GET caching for resilience, not full offline support.
 */
export function useServiceWorker(): { isOnline: boolean } {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    // Register service worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .catch((err) => console.warn('[SW] Registration failed:', err));
    }

    const handleOnline  = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online',  handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online',  handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return { isOnline };
}
