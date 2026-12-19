import { apiFetch } from './apiClient';

export type PushState = 'unsupported' | 'denied' | 'default' | 'subscribed' | 'not-subscribed';
export function pushSupported(): boolean {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}
function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from([...raw].map(c => c.charCodeAt(0)));
}
async function registration(): Promise<ServiceWorkerRegistration> {
  return (await navigator.serviceWorker.getRegistration()) || navigator.serviceWorker.register('/sw.js');
}
export async function currentPushState(): Promise<PushState> {
  if (!pushSupported()) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  const reg = await registration().catch(() => null);
  const sub = reg ? await reg.pushManager.getSubscription().catch(() => null) : null;
  if (sub) return 'subscribed';
  return Notification.permission === 'granted' ? 'not-subscribed' : 'default';
}
export async function enablePush(headers: Record<string, string>): Promise<void> {
  if (!pushSupported()) throw new Error('Tento prohlížeč systémové notifikace nepodporuje. Na iPhonu je potřeba přidat portál na plochu.');
  const statusRes = await apiFetch('/api/notifications/push/status', { headers });
  const status = await statusRes.json().catch(() => ({}));
  if (!status.configured || !status.publicKey) throw new Error('Systémové notifikace zatím nejsou na serveru nastavené.');
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error('Povolení notifikací nebylo uděleno. Zkontrolujte nastavení prohlížeče pro tatovacesta.cz.');
  const reg = await registration();
  await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(status.publicKey) as BufferSource,
  });
  const res = await apiFetch('/api/notifications/push/subscribe', {
    method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(sub.toJSON()),
  });
  if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.error || 'Uložení odběru notifikací selhalo.'); }
}
export async function disablePush(headers: Record<string, string>): Promise<void> {
  if (!pushSupported()) return;
  const reg = await registration().catch(() => null);
  const sub = reg ? await reg.pushManager.getSubscription().catch(() => null) : null;
  if (sub) {
    await apiFetch('/api/notifications/push/unsubscribe', {
      method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }),
    }).catch(() => {});
    await sub.unsubscribe().catch(() => {});
  }
}
