import { useSyncExternalStore } from "react";

// Captura do evento beforeinstallprompt para uma UI de instalação própria
// (discreta, opcional). O listener é registrado no import (cedo o suficiente
// para não perder o evento — ver import em main.tsx).

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let deferred: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // evita o mini-infobar; mostramos nossa própria UI
    deferred = e as BeforeInstallPromptEvent;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    emit();
  });
}

export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches === true ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function canInstallNow(): boolean {
  return !!deferred && !isStandalone();
}

export async function promptInstall(): Promise<
  "accepted" | "dismissed" | "unavailable"
> {
  if (!deferred) return "unavailable";
  const evt = deferred;
  await evt.prompt();
  const choice = await evt.userChoice;
  deferred = null;
  emit();
  return choice.outcome;
}

// Hook reativo: true quando o app pode ser instalado (e ainda não está).
export function useCanInstall(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    canInstallNow,
    () => false
  );
}
