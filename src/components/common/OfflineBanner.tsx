import React, { useEffect, useRef, useState } from 'react';

/**
 * Pravdivý offline banner: když zařízení ztratí připojení, portál
 * dál ukazuje uložený veřejný obsah a banner to řekne nahlas.
 * Po návratu připojení krátce potvrdí obnovení a zahřeje offline
 * cache veřejného obsahu přes service worker.
 */
export function warmOfflineCache(): void {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.ready
    .then((registration) => {
      registration.active?.postMessage({ type: 'WARM_OFFLINE' });
    })
    .catch(() => {});
}

export const OfflineBanner: React.FC = () => {
  const [online, setOnline] = useState<boolean>(
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );
  const [justReconnected, setJustReconnected] = useState(false);
  const wasOffline = useRef(!online);

  useEffect(() => {
    const handleOffline = () => {
      wasOffline.current = true;
      setOnline(false);
      setJustReconnected(false);
    };
    const handleOnline = () => {
      setOnline(true);
      warmOfflineCache();
      if (wasOffline.current) {
        wasOffline.current = false;
        setJustReconnected(true);
        window.setTimeout(() => setJustReconnected(false), 4000);
      }
    };
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    // První načtení online: připrav veřejný obsah pro případný výpadek.
    if (navigator.onLine) warmOfflineCache();
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  if (online && !justReconnected) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={
        online
          ? 'bg-emerald-700 text-white text-sm text-center px-4 py-2'
          : 'bg-amber-600 text-white text-sm text-center px-4 py-2'
      }
    >
      {online
        ? 'Připojení je zpět. Obsah se aktualizuje.'
        : 'Jste offline. Zobrazuje se uložený obsah; účet, spis a odesílání potřebují internet.'}
    </div>
  );
};
