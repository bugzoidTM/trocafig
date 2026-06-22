import { useEffect, useMemo, useRef, useState } from "react";
import { Star, Heart } from "lucide-react";
import { useApp } from "../context/AppContext";
import {
  ALBUM,
  GroupBlock,
  Section,
  teamByCode,
} from "../data/album";
import { Collection } from "../lib/types";
import { StickerCell } from "../components/ui/StickerCell";
import { ProgressBar, ProgressRing } from "../components/ui/ProgressRing";
import { Flag } from "../components/ui/Flag";
import { Stamp } from "../components/ui/Stamp";
import { Perforation } from "../components/ui/Perforation";
import { StickerGridSkeleton } from "../components/ui/Skeleton";
import { InstallBanner } from "../components/InstallPrompt";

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
  const { user, stats, cycleSticker } = useApp();
  const [activeGroup, setActiveGroup] = useState("ABERTURA");
  const [loading, setLoading] = useState(true);
  const scrollTop = useRef<HTMLDivElement>(null);

  const collection = user?.collection ?? {};
  const heartTeam = user ? teamByCode(user.heartTeam) : undefined;
  const heartGroupId = heartTeam?.group;

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 420);
    return () => clearTimeout(t);
  }, [activeGroup]);

  const group = useMemo(
    () => ALBUM.find((g) => g.id === activeGroup) ?? ALBUM[0],
    [activeGroup]
  );

  const hasAnyMark = Object.keys(collection).length > 0;

  return (
    <div ref={scrollTop}>
      {/* hero header */}
      <header className="px-5 pt-7">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-500 uppercase tracking-wider text-faint">
              Meu álbum
            </p>
            <h1 className="font-display text-xl font-700 text-title">
              Olá, {user?.name.split(" ")[0]}
            </h1>
          </div>
          <Stamp tone="muted">2026</Stamp>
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
            <p className="text-xs text-muted">no álbum</p>
            <p className="font-display text-sm font-500 text-title tabular">
              <span className="text-lime">{stats.owned}</span> / {stats.total}
            </p>
          </div>
          <ProgressBar value={stats.owned} total={stats.total} className="mt-2.5" />
        </div>
        <InstallBanner />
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
          {ALBUM.map((g) => {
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
        {!hasAnyMark && activeGroup === "ABERTURA" && <EmptyHint />}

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
              <Star size={16} className="text-lime" fill="#9AE600" />
            </div>
            <div className="flex-1">
              <p className="font-display text-sm font-700 uppercase text-title">
                Abertura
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
