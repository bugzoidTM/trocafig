import { useEffect, useMemo, useRef, useState } from "react";
import { Star, Heart, BookOpen, Layers } from "lucide-react";
import { useApp } from "../context/AppContext";
import { GroupBlock, Section, teamByCode } from "../data/album";
import { COLLECTIBLES } from "../data/catalog";
import { Collection } from "../lib/types";
import { StickerCell } from "../components/ui/StickerCell";
import { ProgressBar, ProgressRing } from "../components/ui/ProgressRing";
import { Flag } from "../components/ui/Flag";
import { Stamp } from "../components/ui/Stamp";
import { Perforation } from "../components/ui/Perforation";
import { StickerGridSkeleton } from "../components/ui/Skeleton";
import { InstallBanner } from "../components/InstallPrompt";
import { PushBanner } from "../components/PushNudge";

function sectionHaves(section: Section, c: Collection): number {
  return section.stickers.reduce(
    (n, s) => n + (c[s.id] === "have" ? 1 : 0),
    0
  );
}

function groupHaves(group: GroupBlock, c: Collection): number {
  return group.sections.reduce((n, s) => n + sectionHaves(s, c), 0);
}

function groupTotal(group: GroupBlock): number {
  return group.sections.reduce((n, s) => n + s.stickers.length, 0);
}

export function Album() {
  const { user, stats, cycleSticker, activeCollectible, setActiveCollectible } =
    useApp();
  const [activeGroup, setActiveGroup] = useState(
    activeCollectible.groups[0].id
  );
  const [loading, setLoading] = useState(true);
  const scrollTop = useRef<HTMLDivElement>(null);

  const collection = user?.collection ?? {};
  const isCopaAlbum = activeCollectible.id === "copa2026";
  const heartTeam = user && isCopaAlbum ? teamByCode(user.heartTeam) : undefined;
  const heartGroupId = heartTeam?.group;

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 420);
    return () => clearTimeout(t);
  }, [activeGroup, activeCollectible.id]);

  // trocou de coleção → volta para o primeiro grupo dela
  useEffect(() => {
    setActiveGroup(activeCollectible.groups[0].id);
  }, [activeCollectible.id]);

  const group = useMemo(
    () =>
      activeCollectible.groups.find((g) => g.id === activeGroup) ??
      activeCollectible.groups[0],
    [activeGroup, activeCollectible]
  );

  const hasAnyMark = Object.keys(collection).some((id) =>
    activeCollectible.prefix
      ? id.startsWith(activeCollectible.prefix)
      : !id.includes(":")
  );

  return (
    <div ref={scrollTop}>
      {/* hero header */}
      <header className="px-5 pt-7">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-500 uppercase tracking-wider text-faint">
              Minha coleção
            </p>
            <h1 className="font-display text-xl font-700 text-title">
              Olá, {user?.name.split(" ")[0]}
            </h1>
          </div>
          <Stamp tone="muted">2026</Stamp>
        </div>

        {/* seletor de colecionável */}
        <div className="no-scrollbar -mx-5 mt-4 flex gap-2 overflow-x-auto px-5">
          {COLLECTIBLES.map((c) => {
            const active = c.id === activeCollectible.id;
            // coleção nova para este usuário: existe e ele ainda não marcou nada nela
            const untouched =
              !!c.prefix &&
              !Object.keys(collection).some((id) => id.startsWith(c.prefix));
            return (
              <button
                key={c.id}
                onClick={() => setActiveCollectible(c.id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-500 transition-colors duration-150 ${
                  active
                    ? "border-lime/60 bg-lime/[0.10] text-lime"
                    : "border-line bg-base text-muted"
                }`}
              >
                {c.kind === "album" ? (
                  <BookOpen size={13} />
                ) : (
                  <Layers size={13} />
                )}
                {c.short}
                {/* cor por valor: `text-base` colidiria com o text-[9px] */}
                {untouched && (
                  <span className="rounded-full bg-coral px-1.5 py-0.5 font-display text-[9px] font-700 uppercase leading-none text-[#0A0A0A]">
                    novo
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-card border border-line bg-surface p-4">
            <p className="font-display text-5xl font-700 leading-none text-lime tabular">
              {stats.have}
            </p>
            <p className="mt-2 text-xs text-muted">repetidas</p>
          </div>
          <div className="rounded-card border border-line bg-surface p-4">
            <p className="font-display text-5xl font-700 leading-none text-coral tabular">
              {stats.need}
            </p>
            <p className="mt-2 text-xs text-muted">preciso</p>
          </div>
        </div>

        <div className="mt-3 rounded-card border border-line bg-surface p-4">
          <div className="flex items-end justify-between">
            <p className="text-xs text-muted">
              {activeCollectible.kind === "album" ? "no álbum" : "na coleção"}
            </p>
            <p className="font-display text-sm font-500 text-title tabular">
              <span className="text-lime">{stats.owned}</span> / {stats.total}
            </p>
          </div>
          <ProgressBar value={stats.owned} total={stats.total} className="mt-2.5" />
        </div>
        <InstallBanner />
        <PushBanner />
      </header>

      {/* section chips */}
      <div className="sticky top-0 z-30 mt-5 bg-base/90 py-3 backdrop-blur-md">
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-5">
          {heartGroupId && (
            <button
              onClick={() => setActiveGroup(heartGroupId)}
              className="flex shrink-0 items-center gap-2 rounded-full border border-coral/40 bg-coral/10 px-3 py-2 text-xs font-500 text-coral"
            >
              <Heart size={13} fill="currentColor" />
              Minha seleção
            </button>
          )}
          {activeCollectible.groups.map((g) => {
            const active = g.id === activeGroup;
            const haves = groupHaves(g, collection);
            const total = groupTotal(g);
            return (
              <button
                key={g.id}
                onClick={() => setActiveGroup(g.id)}
                className={`flex shrink-0 items-center gap-2 rounded-full border px-3 py-2 text-xs font-500 transition-colors duration-150 ${
                  active
                    ? "border-title bg-surface text-title"
                    : "border-line bg-base text-muted"
                }`}
              >
                {g.id === "ABERTURA" ? (
                  <Star
                    size={13}
                    className={active ? "text-lime" : "text-faint"}
                    fill={active ? "#9AE600" : "none"}
                  />
                ) : (
                  <ProgressRing
                    value={haves}
                    total={total}
                    size={16}
                    stroke={2.5}
                  />
                )}
                {g.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* content */}
      <div className="px-5 pb-6">
        {!hasAnyMark && group.id === activeCollectible.groups[0].id && (
          <EmptyHint />
        )}

        {group.sections.map((section) => (
          <SectionBlock
            key={section.id}
            section={section}
            collection={collection}
            loading={loading}
            onTap={cycleSticker}
          />
        ))}
      </div>
    </div>
  );
}

function SectionBlock({
  section,
  collection,
  loading,
  onTap,
}: {
  section: Section;
  collection: Collection;
  loading: boolean;
  onTap: (id: string) => void;
}) {
  const haves = sectionHaves(section, collection);
  const total = section.stickers.length;

  return (
    <section className="mt-6">
      <div className="mb-3 flex items-center gap-3">
        {section.type === "team" && section.team ? (
          <>
            <Flag code={section.team.flag} size={34} />
            <div className="flex-1">
              <p className="font-display text-sm font-700 leading-tight text-title">
                <span className="text-lime">{section.team.code}</span>
                <span className="text-faint"> · </span>
                <span className="uppercase">{section.team.name}</span>
              </p>
            </div>
          </>
        ) : (
          <>
            <div className="grid h-9 w-9 place-items-center rounded-[8px] border border-line bg-surface">
              {section.type === "opening" ? (
                <Star size={16} className="text-lime" fill="#9AE600" />
              ) : (
                <Layers size={16} className="text-lime" />
              )}
            </div>
            <div className="flex-1">
              <p className="font-display text-sm font-700 uppercase text-title">
                {section.title}
              </p>
            </div>
          </>
        )}
        <span className="font-display text-sm font-500 tabular text-muted">
          <span className="text-title">{haves}</span>/{total}
        </span>
      </div>

      {loading ? (
        <StickerGridSkeleton />
      ) : (
        <div className="grid grid-cols-5 gap-2">
          {section.stickers.map((s) => (
            <StickerCell
              key={s.id}
              sticker={s}
              state={collection[s.id]}
              onActivate={() => onTap(s.id)}
            />
          ))}
        </div>
      )}

      <Perforation className="mt-6 mx-0" />
    </section>
  );
}

function EmptyHint() {
  return (
    <div className="mt-6 rounded-card border border-dashed border-line bg-surface/50 p-5 text-center">
      <div className="mx-auto mb-3 flex w-fit gap-2">
        <Stamp tone="lime">Repetida</Stamp>
        <Stamp tone="coral">Preciso</Stamp>
      </div>
      <p className="text-sm leading-relaxed text-muted">
        Marque suas repetidas e o que você precisa para começar a encontrar
        trocas.
      </p>
    </div>
  );
}
