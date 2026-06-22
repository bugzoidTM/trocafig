import { useState } from "react";
import { Smartphone, X } from "lucide-react";
import { useCanInstall, promptInstall } from "../lib/pwaInstall";
import { useToast } from "./ui/Toast";

const DISMISS_KEY = "trocafig:installDismissed";

// Card no Perfil (abaixo de notificações). Só aparece se for instalável.
export function InstallCard() {
  const canInstall = useCanInstall();
  const toast = useToast();
  if (!canInstall) return null;

  async function install() {
    const r = await promptInstall();
    if (r === "accepted") toast("TrocaFig instalado!");
  }

  return (
    <div className="mt-3 flex items-center gap-3 rounded-card border border-line bg-surface p-4">
      <Smartphone size={20} className="shrink-0 text-lime" />
      <div className="min-w-0 flex-1">
        <p className="font-display text-sm font-700 text-title">
          Instalar TrocaFig
        </p>
        <p className="text-[11px] leading-tight text-muted">
          Acesse mais rápido e tenha uma experiência parecida com app.
        </p>
      </div>
      <button
        onClick={install}
        className="shrink-0 rounded-btn bg-lime px-3 py-2 text-xs font-600 text-base transition-all active:scale-95"
      >
        Instalar app
      </button>
    </div>
  );
}

// Banner discreto e dispensável (ex.: no Álbum, logo após o onboarding).
export function InstallBanner() {
  const canInstall = useCanInstall();
  const toast = useToast();
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === "1";
    } catch {
      return false;
    }
  });

  if (!canInstall || dismissed) return null;

  function dismiss() {
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* ignore */
    }
    setDismissed(true);
  }

  async function install() {
    const r = await promptInstall();
    if (r === "accepted") toast("TrocaFig instalado!");
    else if (r === "dismissed") dismiss();
  }

  return (
    <div className="mt-4 flex items-center gap-3 rounded-card border border-lime/30 bg-lime/[0.05] p-3.5">
      <Smartphone size={18} className="shrink-0 text-lime" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-600 leading-tight text-title">
          Quer deixar o TrocaFig na tela inicial?
        </p>
      </div>
      <button
        onClick={install}
        className="shrink-0 rounded-btn bg-lime px-3 py-1.5 text-xs font-600 text-base transition-all active:scale-95"
      >
        Instalar agora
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
