import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MapPin, ChevronRight, ArrowLeftRight, UserPlus } from "lucide-react";
import { useApp } from "../context/AppContext";
import { ApiError, ApiMatch, apiMatches } from "../lib/api";
import { sortIds } from "../lib/match";
import { Stamp } from "../components/ui/Stamp";
import { Perforation } from "../components/ui/Perforation";
import { Flag } from "../components/ui/Flag";
import { teamByCode } from "../data/album";
import { Skeleton } from "../components/ui/Skeleton";
import { useToast } from "../components/ui/Toast";

export function Matches() {
  const { user } = useApp();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [matches, setMatches] = useState<ApiMatch[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiMatches()
      .then((m) => active && setMatches(m))
      .catch((e) =>
        active && setError(e instanceof ApiError ? e.message : "Erro ao carregar.")
      )
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  if (!user) return null;

  return (
    <div className="px-5">
      <header className="pt-7">
        <p className="text-xs font-500 uppercase tracking-wider text-faint">
          Trocas
        </p>
        <h1 className="font-display text-2xl font-700 text-title">
          Quem combina com você
        </h1>
        <p className="mt-1 text-sm text-muted">
          Ordenado pelo melhor match perto de você.
        </p>
      </header>

      <div className="mt-6 space-y-4 pb-4">
        {loading ? (
          <LoadingState />
        ) : error ? (
          <p className="mt-10 text-center text-sm text-coral">{error}</p>
        ) : matches.length === 0 ? (
          <EmptyMatches />
        ) : (
          matches.map((m, i) => (
            <MatchCard
              key={m.user.id}
              match={m}
              best={i === 0}
              onOpen={() => navigate(`/app/matches/${m.user.id}`)}
            />
          ))
        )}
      </div>
    </div>
  );
}

function MatchCard({
  match,
  best,
  onOpen,
}: {
  match: ApiMatch;
  best: boolean;
  onOpen: () => void;
}) {
  const team = teamByCode(match.user.heartTeam);
  const max = match.theyHaveForMe.length + match.iHaveForThem.length;
  const scorePct = Math.min(100, (max / 14) * 100);
  const theyHave = [...match.theyHaveForMe].sort(sortIds);
  const iHave = [...match.iHaveForThem].sort(sortIds);

  return (
    <button
      onClick={onOpen}
      className="block w-full text-left"
      style={best ? { transform: "rotate(-1.5deg)" } : undefined}
    >
      <div
        className={`relative rounded-card border bg-surface p-4 transition-colors duration-150 active:bg-[#191919] ${
          best ? "border-lime/40" : "border-line"
        }`}
      >
        {best && (
          <div className="absolute -top-3 left-4">
            <Stamp tone="lime">Melhor match</Stamp>
          </div>
        )}

        <div className="flex items-center justify-between pt-1">
          <div className="min-w-0">
            <p className="truncate font-display text-base font-700 text-title">
              {match.user.name}
            </p>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
              <MapPin size={12} />
              {match.user.cityName} · {match.user.uf}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {match.sameCity && <Stamp tone="lime">Sua cidade</Stamp>}
            {team && <Flag code={team.flag} size={30} />}
          </div>
        </div>

        <Perforation className="my-3.5" />

        <div className="flex items-center gap-5">
          <div>
            <p className="font-display text-3xl font-700 leading-none text-lime tabular">
              {match.theyHaveForMe.length}
            </p>
            <p className="mt-1 text-[11px] text-muted">para você</p>
          </div>
          <div>
            <p className="font-display text-3xl font-700 leading-none text-coral tabular">
              {match.iHaveForThem.length}
            </p>
            <p className="mt-1 text-[11px] text-muted">para ele</p>
          </div>
          <div className="ml-auto flex items-center gap-2 text-faint">
            <ArrowLeftRight size={16} />
            <ChevronRight size={18} />
          </div>
        </div>

        {/* score bar */}
        <div className="mt-3.5 h-1 w-full overflow-hidden rounded-full bg-line">
          <div
            className="h-full rounded-full bg-gradient-to-r from-coral to-lime"
            style={{ width: `${Math.max(12, scorePct)}%` }}
          />
        </div>

        {/* mini lists */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {theyHave.slice(0, 3).map((id) => (
            <Chip key={id} id={id} tone="lime" />
          ))}
          {iHave.slice(0, 2).map((id) => (
            <Chip key={id} id={id} tone="coral" />
          ))}
        </div>
      </div>
    </button>
  );
}

function Chip({ id, tone }: { id: string; tone: "lime" | "coral" }) {
  return (
    <span
      className={`rounded-[5px] border px-2 py-1 font-display text-[11px] font-500 tabular ${
        tone === "lime"
          ? "border-lime/30 text-lime/90"
          : "border-coral/30 text-coral/90"
      }`}
    >
      {id}
    </span>
  );
}

function LoadingState() {
  return (
    <>
      {Array.from({ length: 4 }).map((_, i) => (
        <Skeleton key={i} className="h-40 w-full rounded-card" />
      ))}
    </>
  );
}

function EmptyMatches() {
  const toast = useToast();

  async function invite() {
    const link = `${window.location.origin}/entrar?modo=cadastro`;
    try {
      await navigator.clipboard.writeText(link);
      toast("Link de convite copiado!");
    } catch {
      toast(link);
    }
  }

  return (
    <div className="mt-10 flex flex-col items-center text-center">
      <div className="mb-4 grid h-14 w-14 place-items-center rounded-full border border-line bg-surface">
        <ArrowLeftRight size={22} className="text-faint" />
      </div>
      <p className="max-w-xs text-sm leading-relaxed text-muted">
        Ainda não encontramos trocas compatíveis na sua cidade. Convide outros
        colecionadores ou volte mais tarde.
      </p>
      <button
        onClick={invite}
        className="mt-5 inline-flex items-center gap-2 rounded-btn border border-line bg-surface px-4 py-2.5 text-sm font-500 text-muted transition-colors hover:text-title"
      >
        <UserPlus size={16} />
        Convidar colecionador
      </button>
    </div>
  );
}
