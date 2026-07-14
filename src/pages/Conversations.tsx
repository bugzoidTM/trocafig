import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  MessageCircle,
  ChevronRight,
  ArrowLeftRight,
  Handshake,
} from "lucide-react";
import { ApiError, ConversationSummary, apiListConversations } from "../lib/api";
import { Flag } from "../components/ui/Flag";
import { Skeleton } from "../components/ui/Skeleton";
import { PushBanner } from "../components/PushNudge";
import { teamByCode } from "../data/album";

function shortTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  if (sameDay)
    return d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}

export function Conversations() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<ConversationSummary[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    function load(initial = false) {
      if (initial) setLoading(true);
      apiListConversations()
        .then((c) => active && setItems(c))
        .catch(
          (e) =>
            active &&
            initial &&
            setError(e instanceof ApiError ? e.message : "Erro ao carregar.")
        )
        .finally(() => active && initial && setLoading(false));
    }
    load(true);
    const t = setInterval(() => load(false), 8000); // atualização leve
    return () => {
      active = false;
      clearInterval(t);
    };
  }, []);

  return (
    <div className="px-5">
      <header className="pt-7">
        <p className="text-xs font-500 uppercase tracking-wider text-faint">
          Mensagens
        </p>
        <h1 className="font-display text-2xl font-700 text-title">Conversas</h1>
        <p className="mt-1 text-sm text-muted">
          Combine suas trocas por aqui, com segurança.
        </p>
        <PushBanner />
      </header>

      <div className="mt-6 space-y-3 pb-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[68px] w-full rounded-card" />
          ))
        ) : error ? (
          <p className="mt-10 text-center text-sm text-coral">{error}</p>
        ) : items.length === 0 ? (
          <EmptyConversations onGoMatches={() => navigate("/app/matches")} />
        ) : (
          items.map((c) => (
            <button
              key={c.id}
              onClick={() => navigate(`/app/conversas/${c.id}`)}
              className="flex w-full items-center gap-3 rounded-card border border-line bg-surface p-3.5 text-left transition-colors duration-150 active:bg-[#191919]"
            >
              <ConvAvatar heartTeam={c.otherUser.heartTeam} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="flex min-w-0 items-center gap-1.5 font-display text-sm font-700 text-title">
                    <span className="truncate">{c.otherUser.name}</span>
                    {(c.tradeConfirmed || c.tradeDoneByMe || c.tradeDoneByOther) && (
                      <Handshake
                        size={14}
                        className={`shrink-0 ${
                          c.tradeConfirmed ? "text-lime" : "text-faint"
                        }`}
                        aria-label={
                          c.tradeConfirmed
                            ? "Troca confirmada"
                            : "Troca marcada como realizada"
                        }
                      />
                    )}
                  </p>
                  <span className="shrink-0 text-[11px] text-faint">
                    {shortTime(c.lastMessageAt)}
                  </span>
                </div>
                <div className="mt-0.5 flex items-center justify-between gap-2">
                  <p className="truncate text-xs text-muted">
                    {c.tradeConfirmed
                      ? "✓ Troca realizada"
                      : c.lastBody ?? "Conversa iniciada — diga oi!"}
                  </p>
                  {c.unread > 0 ? (
                    <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-lime px-1.5 font-display text-[11px] font-700 text-[#0A0A0A]">
                      {c.unread}
                    </span>
                  ) : (
                    <ChevronRight size={16} className="shrink-0 text-faint" />
                  )}
                </div>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}

function ConvAvatar({ heartTeam }: { heartTeam: string }) {
  const team = teamByCode(heartTeam);
  return (
    <div className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line bg-base">
      {team ? (
        <Flag code={team.flag} size={28} />
      ) : (
        <MessageCircle size={18} className="text-faint" />
      )}
    </div>
  );
}

function EmptyConversations({ onGoMatches }: { onGoMatches: () => void }) {
  return (
    <div className="mt-10 flex flex-col items-center text-center">
      <div className="mb-4 grid h-14 w-14 place-items-center rounded-full border border-line bg-surface">
        <MessageCircle size={22} className="text-faint" />
      </div>
      <p className="max-w-xs text-sm leading-relaxed text-muted">
        Você ainda não tem conversas. Encontre alguém em Matches e abra uma troca
        para começar a conversar.
      </p>
      <button
        onClick={onGoMatches}
        className="mt-5 inline-flex items-center gap-2 rounded-btn border border-line bg-surface px-4 py-2.5 text-sm font-500 text-muted transition-colors hover:text-title"
      >
        <ArrowLeftRight size={16} />
        Ver matches
      </button>
    </div>
  );
}
