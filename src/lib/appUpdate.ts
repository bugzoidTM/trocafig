// Atualização do PWA para quem já instalou o app.
//
// Duas frentes:
// 1) Forçada: o SW usa skipWaiting+clientsClaim; quando um SW novo assume
//    (controllerchange), recarregamos a página uma única vez — a menos que o
//    usuário esteja digitando (aí o reload espera a aba perder o foco).
// 2) Aviso: comparamos a versão deste build (__APP_VERSION__, injetada pelo
//    Vite) com /version.json do servidor (nunca cacheado). Divergiu → banner.

export const APP_VERSION = __APP_VERSION__;

const CHECK_INTERVAL = 15 * 60 * 1000;

let initialized = false;
let reloaded = false;
let pendingReload = false;

function reloadOnce() {
  if (reloaded) return;
  reloaded = true;
  window.location.reload();
}

function isTyping(): boolean {
  const el = document.activeElement;
  return (
    (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) &&
    el.value.trim().length > 0
  );
}

// Recarrega já — a menos que haja texto sendo digitado; nesse caso adia para
// quando a aba sair de foco, para não jogar fora o rascunho do usuário.
function reloadWhenSafe() {
  if (isTyping()) {
    pendingReload = true;
    return;
  }
  reloadOnce();
}

async function swUpdate(): Promise<ServiceWorkerRegistration | null> {
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return null;
    await reg.update();
    return reg;
  } catch {
    return null; // offline ou SW indisponível
  }
}

async function serverVersion(): Promise<string | null> {
  try {
    const res = await fetch("/version.json", { cache: "no-store" });
    if (!res.ok) return null;
    const data = (await res.json()) as { version?: string };
    return data.version ?? null;
  } catch {
    return null;
  }
}

export function initAppUpdate(onNewVersion: () => void): void {
  if (initialized || !("serviceWorker" in navigator)) return;
  initialized = true;

  // Distingue "primeiro install" de "atualização". Só olhar o controller não
  // basta: após um hard-refresh a página fica sem controller mesmo com SW
  // ativo — por isso também consultamos a registration.
  let knownActive = !!navigator.serviceWorker.controller;
  navigator.serviceWorker
    .getRegistration()
    .then((r) => {
      if (r?.active) knownActive = true;
    })
    .catch(() => {});

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!knownActive) {
      // primeiro install do SW (clientsClaim): não é atualização
      knownActive = true;
      return;
    }
    reloadWhenSafe();
  });

  async function check() {
    await swUpdate();
    const v = await serverVersion();
    if (v && v !== APP_VERSION) onNewVersion();
  }

  window.setInterval(check, CHECK_INTERVAL);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void check();
    else if (pendingReload) reloadOnce();
  });
  window.setTimeout(() => void check(), 8000);
}

// Botão "Atualizar" do banner: espera o SW novo ATIVAR antes de recarregar —
// reg.update() resolve quando o install começa, não quando termina; recarregar
// cedo demais serviria o app antigo de novo. Timeout longo só como último
// recurso em rede muito lenta.
export async function applyUpdate(): Promise<void> {
  const reg = await swUpdate();
  const sw = reg ? reg.installing ?? reg.waiting : null;
  if (sw) {
    if (sw.state === "activated") return reloadOnce();
    sw.addEventListener("statechange", () => {
      if (sw.state === "activated") reloadOnce();
    });
    window.setTimeout(reloadOnce, 30000);
    return;
  }
  // nenhum SW novo em instalação (ex.: só o version.json mudou)
  reloadOnce();
}
