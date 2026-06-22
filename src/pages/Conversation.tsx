import { FormEvent, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  MoreVertical,
  Send,
  ShieldAlert,
  Ban,
  Flag as FlagIcon,
  ShieldCheck,
} from "lucide-react";
import {
  ApiError,
  ConversationHead,
  Message,
  apiBlock,
  apiGetConversation,
  apiGetMessages,
  apiReport,
  apiSendMessage,
} from "../lib/api";
import { Flag } from "../components/ui/Flag";
import { Button } from "../components/ui/Button";
import { teamByCode } from "../data/album";
import { useToast } from "../components/ui/Toast";
import { useNotifications } from "../context/NotificationsContext";

const SUGGESTION = "Oi! Vi no TrocaFig que a gente tem figurinhas para trocar.";

export function Conversation() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { refresh: refreshNotifications } = useNotifications();

  const [head, setHead] = useState<ConversationHead | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [overlay, setOverlay] = useState<null | "block" | "report">(null);
  const [reportReason, setReportReason] = useState("");
  const prefilled = useRef(false);
  const endRef = useRef<HTMLDivElement>(null);

  // carrega cabeçalho + mensagens, com polling leve
  useEffect(() => {
    if (!id) return;
    let active = true;

    apiGetConversation(id)
      .then((c) => active && setHead(c))
      .catch(() => active && navigate("/app/conversas", { replace: true }));

    function loadMessages(initial = false) {
      apiGetMessages(id!)
        .then((m) => {
          if (!active) return;
          setMessages(m);
          if (initial && m.length === 0 && !prefilled.current) {
            prefilled.current = true;
            setText(SUGGESTION);
          }
        })
        .catch(() => {})
        .finally(() => active && initial && setLoading(false));
    }
    loadMessages(true);
    const t = setInterval(() => loadMessages(false), 4000);
    return () => {
      active = false;
      clearInterval(t);
    };
  }, [id, navigate]);

  // rola para o fim quando chegam mensagens
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  // ao sair da conversa, atualiza o badge (mensagens foram lidas)
  useEffect(() => {
    return () => refreshNotifications();
  }, [refreshNotifications]);

  async function send(e: FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || !id || sending) return;
    setSending(true);
    try {
      const msg = await apiSendMessage(id, body);
      setMessages((prev) => [...prev, msg]);
      setText("");
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Não foi possível enviar.");
    } finally {
      setSending(false);
    }
  }

  async function confirmBlock() {
    if (!head) return;
    try {
      await apiBlock(head.otherUser.id);
      toast("Usuário bloqueado.");
      navigate("/app/conversas");
    } catch {
      toast("Não foi possível bloquear.");
      setOverlay(null);
    }
  }

  async function submitReport() {
    if (!id) return;
    try {
      await apiReport(id, reportReason.trim());
      toast("Denúncia enviada. Obrigado por avisar.");
    } catch {
      toast("Não foi possível enviar a denúncia.");
    } finally {
      setOverlay(null);
      setReportReason("");
    }
  }

  const team = head ? teamByCode(head.otherUser.heartTeam) : undefined;

  return (
    <div className="mx-auto flex h-[100dvh] max-w-md flex-col">
      {/* header */}
      <header className="flex items-center gap-3 border-b border-line px-4 py-3">
        <button
          onClick={() => navigate("/app/conversas")}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-btn border border-line text-muted transition-colors hover:text-title"
          aria-label="Voltar"
        >
          <ArrowLeft size={18} />
        </button>
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line bg-surface">
          {team ? <Flag code={team.flag} size={24} /> : null}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-sm font-700 text-title">
            {head?.otherUser.name ?? "Conversa"}
          </p>
          {head && (
            <p className="truncate text-[11px] text-faint">
              {head.otherUser.cityName} · {head.otherUser.uf}
            </p>
          )}
        </div>
        <div className="relative">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="grid h-9 w-9 place-items-center rounded-btn border border-line text-muted transition-colors hover:text-title"
            aria-label="Mais opções"
          >
            <MoreVertical size={18} />
          </button>
          {menuOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setMenuOpen(false)}
              />
              <div className="absolute right-0 z-50 mt-1 w-52 overflow-hidden rounded-card border border-line bg-surface shadow-xl">
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    setOverlay("report");
                  }}
                  className="flex w-full items-center gap-2 px-3.5 py-3 text-left text-sm text-muted transition-colors hover:bg-base hover:text-title"
                >
                  <FlagIcon size={15} />
                  Denunciar conversa
                </button>
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    setOverlay("block");
                  }}
                  className="flex w-full items-center gap-2 border-t border-line px-3.5 py-3 text-left text-sm text-coral transition-colors hover:bg-coral/10"
                >
                  <Ban size={15} />
                  Bloquear usuário
                </button>
              </div>
            </>
          )}
        </div>
      </header>

      {/* aviso de segurança discreto */}
      <div className="flex items-start gap-2 border-b border-line bg-surface/40 px-4 py-2.5">
        <ShieldAlert size={14} className="mt-0.5 shrink-0 text-faint" />
        <p className="text-[11px] leading-snug text-faint">
          Combine trocas em locais públicos e evite compartilhar dados pessoais.
        </p>
      </div>

      {/* mensagens */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {loading ? (
          <p className="mt-8 text-center text-xs text-faint">Carregando…</p>
        ) : messages.length === 0 ? (
          <div className="mt-10 flex flex-col items-center text-center">
            <div className="mb-3 grid h-12 w-12 place-items-center rounded-full border border-line bg-surface">
              <Send size={18} className="text-faint" />
            </div>
            <p className="max-w-[16rem] text-sm leading-relaxed text-muted">
              Diga oi e combine a troca. Sua mensagem inicial já está pronta
              abaixo.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {messages.map((m) => (
              <Bubble key={m.id} message={m} />
            ))}
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* composer */}
      <form
        onSubmit={send}
        className="flex items-end gap-2 border-t border-line bg-base px-3 pt-2.5"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 0.625rem)" }}
      >
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={1}
          placeholder="Escreva uma mensagem…"
          className="max-h-28 flex-1 resize-none rounded-input border border-line bg-surface px-3.5 py-2.5 text-sm text-title placeholder:text-faint outline-none transition-colors focus:border-lime/70"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send(e as unknown as FormEvent);
            }
          }}
        />
        <button
          type="submit"
          disabled={!text.trim() || sending}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-btn bg-lime text-base transition-all duration-150 active:scale-95 disabled:opacity-40"
          aria-label="Enviar"
        >
          <Send size={18} />
        </button>
      </form>

      {/* overlays de segurança */}
      {overlay === "block" && head && (
        <Overlay onClose={() => setOverlay(null)}>
          <div className="mb-2 flex items-center gap-2">
            <Ban size={18} className="text-coral" />
            <h3 className="font-display text-base font-700 text-title">
              Bloquear {head.otherUser.name}?
            </h3>
          </div>
          <p className="text-sm text-muted">
            Vocês não vão mais aparecer um para o outro nem trocar mensagens.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Button variant="secondary" onClick={() => setOverlay(null)} className="py-2.5">
              Cancelar
            </Button>
            <Button variant="danger" onClick={confirmBlock} className="py-2.5">
              Bloquear
            </Button>
          </div>
        </Overlay>
      )}

      {overlay === "report" && (
        <Overlay onClose={() => setOverlay(null)}>
          <div className="mb-2 flex items-center gap-2">
            <ShieldCheck size={18} className="text-lime" />
            <h3 className="font-display text-base font-700 text-title">
              Denunciar conversa
            </h3>
          </div>
          <p className="text-sm text-muted">
            Conte rapidamente o que aconteceu. Nossa equipe vai analisar.
          </p>
          <textarea
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            rows={3}
            placeholder="Motivo (opcional)"
            className="mt-3 w-full resize-none rounded-input border border-line bg-base px-3 py-2.5 text-sm text-title placeholder:text-faint outline-none focus:border-lime/70"
          />
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Button variant="secondary" onClick={() => setOverlay(null)} className="py-2.5">
              Cancelar
            </Button>
            <Button onClick={submitReport} className="py-2.5">
              Enviar denúncia
            </Button>
          </div>
        </Overlay>
      )}
    </div>
  );
}

function Bubble({ message }: { message: Message }) {
  const mine = message.mine;
  const time = new Date(message.createdAt).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return (
    <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[78%] rounded-card border px-3 py-2 ${
          mine
            ? "border-lime/30 bg-lime/[0.12] text-title"
            : "border-line bg-surface text-title"
        }`}
      >
        <p className="whitespace-pre-wrap break-words text-sm leading-snug">
          {message.body}
        </p>
        <p className="mt-1 text-right text-[10px] text-faint">{time}</p>
      </div>
    </div>
  );
}

function Overlay({
  children,
  onClose,
}: {
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 p-4 sm:items-center">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-card border border-line bg-surface p-5">
        {children}
      </div>
    </div>
  );
}
