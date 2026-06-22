import { apiPushPublicKey, apiPushSubscribe } from "./api";

export function isPushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function subscribe(reg: ServiceWorkerRegistration): Promise<boolean> {
  const { key, enabled } = await apiPushPublicKey();
  if (!enabled || !key) return false;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(key) as BufferSource,
    });
  }
  await apiPushSubscribe(sub.toJSON());
  return true;
}

// Silencioso: só (re)assina se a permissão já foi concedida.
export async function ensurePushSubscribed(): Promise<void> {
  if (!isPushSupported() || Notification.permission !== "granted") return;
  try {
    const reg = await navigator.serviceWorker.ready;
    await subscribe(reg);
  } catch {
    /* ignore */
  }
}

export type EnableResult = "granted" | "denied" | "unsupported" | "error";

// Pede permissão (requer gesto do usuário) e registra a assinatura.
export async function enablePush(): Promise<EnableResult> {
  if (!isPushSupported()) return "unsupported";
  try {
    const perm = await Notification.requestPermission();
    if (perm !== "granted") return "denied";
    const reg = await navigator.serviceWorker.ready;
    return (await subscribe(reg)) ? "granted" : "error";
  } catch {
    return "error";
  }
}

export function pushPermission(): NotificationPermission | "unsupported" {
  if (!isPushSupported()) return "unsupported";
  return Notification.permission;
}
