import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { applyUpdate, initAppUpdate } from "../lib/appUpdate";

// Banner fixo que aparece quando o servidor tem uma versão mais nova que a
// deste build (ver src/lib/appUpdate.ts). Fica acima da BottomNav.
export function UpdateBanner() {
  const [available, setAvailable] = useState(false);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    initAppUpdate(() => setAvailable(true));
  }, []);

  if (!available) return null;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-[70] flex justify-center px-4"
      style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 5.25rem)" }}
    >
      <div className="flex w-full max-w-md items-center gap-3 rounded-card border border-lime/40 bg-surface p-3 shadow-xl">
        <RefreshCw
          size={16}
          className={`shrink-0 text-lime ${applying ? "animate-spin" : ""}`}
        />
        <p className="flex-1 text-xs leading-snug text-title">
          Nova versão do TrocaFig disponível.
        </p>
        <button
          onClick={() => {
            setApplying(true);
            void applyUpdate();
          }}
          disabled={applying}
          className="shrink-0 rounded-btn bg-lime px-3 py-2 text-xs font-600 text-base transition-all active:scale-95 disabled:opacity-60"
        >
          {applying ? "Atualizando…" : "Atualizar"}
        </button>
      </div>
    </div>
  );
}
