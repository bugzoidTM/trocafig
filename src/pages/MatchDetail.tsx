import { useMemo } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowLeft, MapPin, MessageCircle } from "lucide-react";
import { useApp } from "../context/AppContext";
import { MOCK_USERS } from "../data/mockUsers";
import { loadUsers } from "../lib/storage";
import { computeMatch, toPublic } from "../lib/match";
import { Flag } from "../components/ui/Flag";
import { Stamp } from "../components/ui/Stamp";
import { Perforation } from "../components/ui/Perforation";
import { teamByCode } from "../data/album";

export function MatchDetail() {
  const { id } = useParams();
  const { user } = useApp();

  const other = useMemo(() => {
    const realOthers = loadUsers()
      .filter((u) => u.id !== user?.id)
      .map(toPublic);
    return [...realOthers, ...MOCK_USERS].find((u) => u.id === id);
  }, [id, user]);

  if (!user) return <Navigate to="/entrar" replace />;
  if (!other) return <Navigate to="/app/matches" replace />;

  const match = computeMatch(
    { collection: user.collection, city: user.city },
    other
  );
  const team = teamByCode(other.heartTeam);

  const waText = encodeURIComponent(
    `Oi! Vi no TrocaFig que a gente tem figurinhas para trocar.\n\n` +
      `Você tem que eu preciso: ${
        match.theyHaveForMe.join(", ") || "—"
      }\n` +
      `Eu tenho que você precisa: ${match.iHaveForThem.join(", ") || "—"}\n\n` +
      `Bora combinar?`
  );
  const waLink = other.whatsapp
    ? `https://wa.me/${other.whatsapp}?text=${waText}`
    : `https://wa.me/?text=${waText}`;

  return (
    <div className="px-5 pb-6">
      <header className="flex items-center gap-3 pt-6">
        <Link
          to="/app/matches"
          className="grid h-9 w-9 place-items-center rounded-btn border border-line text-muted transition-colors hover:text-title"
        >
          <ArrowLeft size={18} />
        </Link>
        <span className="font-display text-base font-700 text-title">
          Detalhe da troca
        </span>
      </header>

      {/* person card */}
      <div className="mt-5 rounded-card border border-line bg-surface p-4">
        <div className="flex items-center justify-between">
          <div className="min-w-0">
            <p className="truncate font-display text-lg font-700 text-title">
              {other.name}
            </p>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
              <MapPin size={12} />
              {other.city} · {other.uf}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {match.sameCity && <Stamp tone="lime">Sua cidade</Stamp>}
            {team && <Flag code={team.flag} size={34} />}
          </div>
        </div>
        <Perforation className="my-3.5" />
        <div className="flex gap-6">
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
        </div>
      </div>

      <StickerList
        title="Ele tem para você"
        subtitle="figurinhas que você precisa"
        ids={match.theyHaveForMe}
        tone="lime"
      />
      <StickerList
        title="Você tem para ele"
        subtitle="suas repetidas que ele precisa"
        ids={match.iHaveForThem}
        tone="coral"
      />

      <a
        href={waLink}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-7 flex w-full items-center justify-center gap-2 rounded-btn bg-lime py-3.5 text-sm font-600 text-base transition-all duration-150 ease-smooth hover:brightness-105 active:scale-[0.98]"
      >
        <MessageCircle size={18} />
        Chamar no WhatsApp
      </a>
      <p className="mt-2 text-center text-xs text-faint">
        A troca é combinada direto entre vocês.
      </p>
    </div>
  );
}

function StickerList({
  title,
  subtitle,
  ids,
  tone,
}: {
  title: string;
  subtitle: string;
  ids: string[];
  tone: "lime" | "coral";
}) {
  const color = tone === "lime" ? "text-lime" : "text-coral";
  const border = tone === "lime" ? "border-lime/30" : "border-coral/30";
  return (
    <section className="mt-6">
      <div className="flex items-baseline justify-between">
        <h2 className="font-display text-sm font-700 text-title">{title}</h2>
        <span className={`font-display text-sm font-700 tabular ${color}`}>
          {ids.length}
        </span>
      </div>
      <p className="mb-2.5 text-xs text-faint">{subtitle}</p>
      {ids.length === 0 ? (
        <p className="rounded-btn border border-line bg-surface px-3 py-2.5 text-xs text-faint">
          Nada por aqui ainda.
        </p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {ids.map((id) => (
            <span
              key={id}
              className={`rounded-[5px] border ${border} bg-[#161616] px-2.5 py-1.5 font-display text-xs font-500 tabular ${color}`}
            >
              {id}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
