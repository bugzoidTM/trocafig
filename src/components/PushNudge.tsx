import { useState } from "react";
import { BellRing, X } from "lucide-react";
import { enablePush, pushPermission } from "../lib/push";
import { useCanInstall } from "../lib/pwaInstall";
import { useToast } from "./ui/Toast";

const SNOOZE_KEY = "trocafig:pushNudgeSnooze";
const SNOOZE_DAYS = 7;

function isSnoozed(): boolean {
  try {
    const until = Number(localStorage.getItem(SNOOZE_KEY) || 0);
    return Date.now() < until;
  } catch {
    return false;
  }
}

function snooze(): void {
  try {
    localStorage.setItem(
      SNOOZE_KEY,
      String(Date.now() + SNOOZE_DAYS * 24 * 60 * 60 * 1000)
    );
  } catch {
    /* ignore */
  }
}

// Banner dispensável pedindo para ativar notificações. Só aparece enquanto a
// permissão está "default" — depois de negada o navegador não deixa re-pedir
// (aí resta o card do Perfil, que explica onde liberar manualmente).
export function PushBanner() {
  const toast = useToast();
  const canInstall = useCanInstall();
  const [hidden, setHidden] = useState(
    () => pushPermission() !== "default" || isSnoozed()
  );
  const [busy, setBusy] = useState(false);

  // um empurrão por vez: se o banner de instalação estiver visível, espera
  let installVisible = false;
  try {
    installVisible =
      canInstall && localStorage.getItem("trocafig:installDismissed") !== "1";
  } catch {
    /* ignore */
  }

  if (hidden || installVisible) return null;

  function dismiss() {
    snooze();
    setHidden(true);
  }

  async function activate() {
    setBusy(true);
    const r = await enablePush();
    setBusy(false);
    setHidden(true);
    if (r === "granted")
      toast("Notificações ativadas! Você será avisado de matches, mensagens e trocas.");
    else if (r === "denied") {
      snooze();
      // "denied" tanto para bloqueio real quanto para prompt dispensado —
      // a permissão atual distingue os dois casos
      toast(
        pushPermission() === "denied"
          ? "Notificações bloqueadas no navegador. Para ativar, libere nas configurações do site."
          : "Sem problema. Dá para ativar depois no Perfil."
      );
    } else toast("Não foi possível ativar agora.");
  }

  return (
    <div className="mt-4 flex items-center gap-3 rounded-card border border-lime/30 bg-lime/[0.05] p-3.5">
      <BellRing size={18} className="shrink-0 text-lime" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-600 leading-tight text-title">
          Fique sabendo na hora de novos matches, mensagens e trocas.
        </p>
      </div>
      <button
        onClick={activate}
        disabled={busy}
        className="shrink-0 rounded-btn bg-lime px-3 py-1.5 text-xs font-600 text-base transition-all active:scale-95 disabled:opacity-60"
      >
        {busy ? "Ativando…" : "Ativar"}
      </button>
      <button
        onClick={dismiss}
        aria-label="Agora não"
        className="shrink-0 text-faint transition-colors hover:text-muted"
      >
        <X size={16} />
      </button>
    </div>
  );
}
