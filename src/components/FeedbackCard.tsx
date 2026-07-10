import { FormEvent, useEffect, useState } from "react";
import { Bug, Lightbulb, MessageSquarePlus } from "lucide-react";
import { ApiError, apiSendFeedback } from "../lib/api";
import { APP_VERSION } from "../lib/appUpdate";
import { Button } from "./ui/Button";
import { useToast } from "./ui/Toast";

type Kind = "bug" | "sugestao";

// Card "Bugs e sugestões" com formulário em overlay. Envia com a versão do
// build (ajuda a triagem de bugs).
export function FeedbackCard() {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<Kind>("sugestao");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);

  // Esc fecha o overlay (não durante o envio, para não perder o resultado)
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen((v) => (sending ? v : false));
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, sending]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const text = body.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      await apiSendFeedback(kind, text, APP_VERSION);
      toast(
        kind === "bug"
          ? "Bug reportado. Valeu por avisar!"
          : "Sugestão enviada. Obrigado!"
      );
      setBody("");
      setOpen(false);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Não foi possível enviar.");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <div className="mt-3 flex items-center gap-3 rounded-card border border-line bg-surface p-4">
        <MessageSquarePlus size={20} className="shrink-0 text-lime" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-sm font-700 text-title">
            Bugs e sugestões
          </p>
          <p className="text-[11px] leading-tight text-muted">
            Achou um problema ou tem uma ideia? Conta pra gente.
          </p>
        </div>
        <button
          onClick={() => setOpen(true)}
          className="shrink-0 rounded-btn border border-line bg-base px-3 py-2 text-xs font-600 text-title transition-all active:scale-95"
        >
          Enviar
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 p-4 sm:items-center">
          <div
            className="absolute inset-0"
            onClick={() => {
              if (!sending) setOpen(false);
            }}
          />
          <form
            onSubmit={submit}
            role="dialog"
            aria-modal="true"
            aria-labelledby="feedback-title"
            className="relative w-full max-w-md rounded-card border border-line bg-surface p-5"
          >
            <div className="mb-3 flex items-center gap-2">
              <MessageSquarePlus size={18} className="text-lime" />
              <h3
                id="feedback-title"
                className="font-display text-base font-700 text-title"
              >
                Bugs e sugestões
              </h3>
            </div>

            <div className="mb-3 grid grid-cols-2 gap-2">
              <KindChip
                active={kind === "bug"}
                onClick={() => setKind("bug")}
                icon={<Bug size={14} />}
                label="Reportar bug"
              />
              <KindChip
                active={kind === "sugestao"}
                onClick={() => setKind("sugestao")}
                icon={<Lightbulb size={14} />}
                label="Sugestão"
              />
            </div>

            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={4}
              maxLength={2000}
              autoFocus
              disabled={sending}
              aria-label="Sua mensagem"
              placeholder={
                kind === "bug"
                  ? "O que aconteceu? Se puder, diga em qual tela e o que você tentou fazer."
                  : "Qual é a sua ideia para melhorar o TrocaFig?"
              }
              className="w-full resize-none rounded-input border border-line bg-base px-3 py-2.5 text-sm text-title placeholder:text-faint outline-none focus:border-lime/70"
            />

            <div className="mt-4 grid grid-cols-2 gap-3">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setOpen(false)}
                disabled={sending}
                className="py-2.5"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={!body.trim() || sending}
                className="py-2.5"
              >
                {sending ? "Enviando…" : "Enviar"}
              </Button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

function KindChip({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex items-center justify-center gap-1.5 rounded-btn border px-3 py-2.5 text-xs font-600 transition-colors ${
        active
          ? "border-lime/60 bg-lime/[0.10] text-lime"
          : "border-line bg-base text-muted"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}
