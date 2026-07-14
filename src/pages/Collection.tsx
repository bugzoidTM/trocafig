import { Link, useParams } from "react-router-dom";
import { ArrowRight, BookOpen, Layers } from "lucide-react";
import { COLLECTIBLES, collectibleBySlug, publicLabel } from "../data/catalog";
import { Stamp } from "../components/ui/Stamp";

// Versão React da página pública de checklist (/colecoes/:slug).
//
// O conteúdo canônico para o Google é o HTML estático gerado em
// scripts/seo-pages.ts e servido pelo nginx. Esta rota existe para dois casos
// em que o HTML estático não chega ao usuário:
//   1. quem já tem o service worker ANTIGO instalado (sem a denylist de
//      /colecoes/) — o SW responde a navegação com o app; sem esta rota, o
//      catch-all mandaria a pessoa para a home, matando a visita orgânica;
//   2. offline — o setCatchHandler do SW devolve o app.
// Hub (/colecoes/) — mesma razão de existir da rota acima: sem ela, quem tem o
// SW antigo cai na home ao abrir o hub.
export function CollectionsHub() {
  return (
    <div className="mx-auto max-w-3xl px-5 pb-16">
      <header className="flex items-center justify-between py-6">
        <Link to="/" className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-[7px] border border-line bg-surface font-display text-sm font-700 text-lime">
            TF
          </span>
          <span className="font-display text-lg font-700 tracking-tight text-title">
            TrocaFig
          </span>
        </Link>
        <Link
          to="/entrar?modo=cadastro"
          className="text-sm font-500 text-muted transition-colors hover:text-title"
        >
          Criar conta grátis
        </Link>
      </header>

      <h1 className="mt-6 font-display text-3xl font-700 tracking-tight text-title">
        Checklists para trocar suas repetidas
      </h1>
      <p className="mt-4 text-[15px] leading-relaxed text-muted">
        Escolha a sua coleção, confira a numeração completa e marque o que você
        tem sobrando e o que ainda falta. A gente acha quem troca com você, de
        preferência na sua cidade. Grátis, sem instalar nada.
      </p>

      <div className="mt-8 grid gap-3">
        {COLLECTIBLES.map((c) => (
          <a
            key={c.id}
            href={`/colecoes/${c.slug}/`}
            className="flex items-center gap-4 rounded-card border border-line bg-surface p-5 transition-colors hover:border-lime/40"
          >
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-[10px] border border-line bg-base">
              {c.kind === "album" ? (
                <BookOpen size={18} className="text-lime" />
              ) : (
                <Layers size={18} className="text-lime" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-display text-[15px] font-700 leading-tight text-title">
                {c.title}
              </p>
              <p className="mt-1 text-[13px] text-muted">
                {c.publisher} ·{" "}
                <span className="tabular text-faint">
                  {c.total} {c.kind === "album" ? "figurinhas" : "cards"}
                </span>
              </p>
            </div>
            <ArrowRight size={17} className="shrink-0 text-lime" />
          </a>
        ))}
      </div>
    </div>
  );
}

export function Collection() {
  const { slug } = useParams();
  const c = collectibleBySlug(slug);

  if (!c) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-16 text-center">
        <p className="text-sm text-muted">Coleção não encontrada.</p>
        <Link to="/" className="mt-4 inline-block text-sm text-lime">
          Voltar ao TrocaFig
        </Link>
      </div>
    );
  }

  const unidade = c.kind === "album" ? "figurinhas" : "cards";

  return (
    <div className="mx-auto max-w-3xl px-5 pb-16">
      <header className="flex items-center justify-between py-6">
        <Link to="/" className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-[7px] border border-line bg-surface font-display text-sm font-700 text-lime">
            TF
          </span>
          <span className="font-display text-lg font-700 tracking-tight text-title">
            TrocaFig
          </span>
        </Link>
        <Link
          to="/entrar?modo=cadastro"
          className="text-sm font-500 text-muted transition-colors hover:text-title"
        >
          Criar conta grátis
        </Link>
      </header>

      <div className="mt-4 flex items-center gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-[10px] border border-line bg-surface">
          {c.kind === "album" ? (
            <BookOpen size={18} className="text-lime" />
          ) : (
            <Layers size={18} className="text-lime" />
          )}
        </div>
        <Stamp tone="muted">{c.publisher}</Stamp>
      </div>

      <h1 className="mt-5 font-display text-3xl font-700 leading-tight tracking-tight text-title">
        {c.seoTitle}
      </h1>
      <p className="mt-4 text-[15px] leading-relaxed text-muted">
        {c.total} {unidade}
        {c.officialBase
          ? ` — numeração impressa na carta (número/${c.officialBase}); as secretas passam do total.`
          : "."}{" "}
        Marque o que você tem repetido e o que falta: o TrocaFig acha quem troca
        com você, de preferência na sua cidade.
      </p>

      <Link
        to="/entrar?modo=cadastro"
        className="mt-6 inline-flex items-center gap-2 rounded-btn bg-lime px-6 py-3.5 text-sm font-600 text-[#0A0A0A] transition-all duration-150 hover:brightness-105 active:scale-[0.98]"
      >
        Marcar minhas repetidas
        <ArrowRight size={17} />
      </Link>

      {c.groups.map((g) =>
        g.sections.map((s) => (
          <section key={s.id} className="mt-8">
            <h2 className="font-display text-[17px] font-700 text-title">
              {s.type === "team" && s.team
                ? `${s.team.name} (${s.team.code})`
                : s.title}
            </h2>
            <p className="mb-3 mt-1 text-xs text-faint">
              {s.stickers.length} {unidade}
            </p>
            <ul className="flex flex-wrap gap-1.5">
              {s.stickers.map((st) => (
                <li
                  key={st.id}
                  className="rounded-[6px] border border-line bg-surface px-2 py-1 font-display text-[13px] tabular text-muted"
                >
                  {publicLabel(c, st.id)}
                </li>
              ))}
            </ul>
          </section>
        ))
      )}

      <section className="mt-12">
        <h2 className="font-display text-[17px] font-700 text-title">
          Outras coleções
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {COLLECTIBLES.filter((o) => o.id !== c.id).map((o) => (
            <a
              key={o.id}
              href={`/colecoes/${o.slug}/`}
              className="rounded-btn border border-line bg-surface px-3.5 py-2.5 text-sm text-muted transition-colors hover:border-lime/40 hover:text-title"
            >
              {o.title}
            </a>
          ))}
        </div>
      </section>

      <footer className="mt-12 border-t border-line pt-5 text-xs leading-relaxed text-faint">
        TrocaFig — complete sua coleção trocando, não comprando. Projeto
        independente, sem vínculo com {c.publisher} ou qualquer entidade oficial.
      </footer>
    </div>
  );
}
