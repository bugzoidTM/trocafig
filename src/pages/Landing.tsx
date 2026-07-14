import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, BookOpen, Layers, MapPin, Smartphone, Zap } from "lucide-react";
import { useEffect } from "react";
import { Stamp } from "../components/ui/Stamp";
import { Perforation } from "../components/ui/Perforation";
import { Flag } from "../components/ui/Flag";
import { useApp } from "../context/AppContext";
import { COLLECTIBLES } from "../data/catalog";

export function Landing() {
  const { user, onboarded } = useApp();
  const navigate = useNavigate();

  useEffect(() => {
    if (user && onboarded) navigate("/app/album", { replace: true });
  }, [user, onboarded, navigate]);

  return (
    <div className="mx-auto min-h-[100dvh] max-w-5xl px-5 pb-16">
      {/* top bar */}
      <header className="flex items-center justify-between py-6">
        <div className="flex items-center gap-2">
          <div className="grid h-8 w-8 place-items-center rounded-[7px] border border-line bg-surface">
            <span className="font-display text-sm font-700 text-lime">TF</span>
          </div>
          <span className="font-display text-lg font-700 tracking-tight text-title">
            TrocaFig
          </span>
        </div>
        <Link
          to="/entrar"
          className="text-sm font-500 text-muted transition-colors hover:text-title"
        >
          Entrar
        </Link>
      </header>

      <div className="grid items-center gap-10 pt-6 md:grid-cols-2 md:gap-8 md:pt-16">
        {/* left — message */}
        <div className="animate-fade-up">
          <Stamp tone="lime" className="mb-6">
            Temporada 2026
          </Stamp>
          <h1 className="font-display text-[2.6rem] font-700 leading-[1.02] tracking-tight text-title sm:text-5xl">
            Complete sua coleção{" "}
            <span className="text-lime">trocando</span>, não comprando.
          </h1>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-muted">
            Álbum da Copa, cards Adrenalyn e Pokémon TCG. Cadastre suas
            repetidas e a gente encontra com quem trocar perto de você.
          </p>

          <div className="mt-8 flex flex-col items-start gap-3">
            <Link
              to="/entrar?modo=cadastro"
              className="group inline-flex items-center gap-2 rounded-btn bg-lime px-6 py-3.5 text-sm font-600 text-base transition-all duration-150 ease-smooth hover:brightness-105 active:scale-[0.98]"
            >
              Começar grátis
              <ArrowRight
                size={17}
                className="transition-transform duration-150 group-hover:translate-x-0.5"
              />
            </Link>
            <span className="text-xs text-faint">
              Sem baixar app. Funciona direto no navegador.
            </span>
          </div>
        </div>

        {/* right — trade coupon preview */}
        <div className="flex justify-center md:justify-end">
          <CouponPreview />
        </div>
      </div>

      {/* ── Como funciona ────────────────────────────────────────────── */}
      <section className="mt-24 md:mt-32">
        <p className="mb-2 font-display text-xs font-600 uppercase tracking-widest text-lime">
          Como funciona
        </p>
        <h2 className="font-display text-3xl font-700 tracking-tight text-title sm:text-4xl">
          Três passos pra fechar uma troca
        </h2>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            {
              step: "01",
              title: "Cadastra suas repetidas",
              desc: "Diga quais figurinhas você tem sobrando e quais ainda precisam.",
            },
            {
              step: "02",
              title: "A gente acha seu match",
              desc: "O TrocaFig cruza sua lista com outros colecionadores perto de você e mostra os melhores encaixes.",
            },
            {
              step: "03",
              title: "Combina pelo chat",
              desc: "Acertam os detalhes direto no app e combinam onde se encontrar.",
            },
          ].map(({ step, title, desc }) => (
            <div
              key={step}
              className="rounded-card border border-line bg-surface p-6"
            >
              <p className="font-display text-4xl font-700 leading-none text-lime opacity-30">
                {step}
              </p>
              <p className="mt-4 font-display text-[17px] font-700 text-title">
                {title}
              </p>
              <p className="mt-2 text-[14px] leading-relaxed text-muted">
                {desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Coleções ─────────────────────────────────────────────────── */}
      <section className="mt-20 md:mt-28">
        <p className="mb-2 font-display text-xs font-600 uppercase tracking-widest text-lime">
          Coleções
        </p>
        <h2 className="font-display text-3xl font-700 tracking-tight text-title sm:text-4xl">
          Não é só o álbum da Copa
        </h2>
        <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-muted">
          Marque suas repetidas em qualquer uma delas — o match cruza coleção por
          coleção, com gente da sua cidade.
        </p>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {COLLECTIBLES.map((c) => (
            // <a> nativo (não Link): as páginas de checklist são HTML estático,
            // fora do React Router — ver scripts/seo-pages.ts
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
              <span className="shrink-0 text-[13px] font-600 text-lime">
                ver lista
              </span>
            </a>
          ))}
        </div>
      </section>

      {/* ── Por que TrocaFig ─────────────────────────────────────────── */}
      <section className="mt-20 md:mt-28">
        <p className="mb-2 font-display text-xs font-600 uppercase tracking-widest text-lime">
          Diferenciais
        </p>
        <h2 className="font-display text-3xl font-700 tracking-tight text-title sm:text-4xl">
          Por que usar o TrocaFig
        </h2>

        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          {[
            {
              icon: <Smartphone size={20} className="text-lime" />,
              title: "Sem baixar nada",
              desc: "Funciona direto no navegador, em qualquer celular. Nenhum app pra instalar.",
            },
            {
              icon: <MapPin size={20} className="text-coral" />,
              title: "Perto de você",
              desc: "O match leva em conta a sua cidade. Trocas físicas ficam muito mais fáceis.",
            },
            {
              icon: <Zap size={20} className="text-lime" />,
              title: "Gratuito",
              desc: "Sempre foi e sempre será grátis. Sem assinatura, sem crédito.",
            },
          ].map(({ icon, title, desc }) => (
            <div
              key={title}
              className="flex gap-4 rounded-card border border-line bg-surface p-5"
            >
              <div className="mt-0.5 shrink-0">{icon}</div>
              <div>
                <p className="font-display text-[15px] font-700 text-title">
                  {title}
                </p>
                <p className="mt-1 text-[13px] leading-relaxed text-muted">
                  {desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── CTA final ────────────────────────────────────────────────── */}
      <section className="mt-20 mb-4 rounded-card border border-line bg-surface p-8 text-center md:mt-28 md:p-14">
        <Stamp tone="lime" className="mb-5 inline-block">
          Grátis
        </Stamp>
        <h2 className="font-display text-3xl font-700 tracking-tight text-title sm:text-4xl">
          Sua coleção completa <span className="text-lime">está a uma troca de distância.</span>
        </h2>
        <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-muted">
          Junte-se a quem já está trocando. Grátis, sem fila de espera.
        </p>
        <div className="mt-8 flex flex-col items-center gap-3">
          <Link
            to="/entrar?modo=cadastro"
            className="group inline-flex items-center gap-2 rounded-btn bg-lime px-8 py-4 text-sm font-600 text-base transition-all duration-150 ease-smooth hover:brightness-105 active:scale-[0.98]"
          >
            Criar conta grátis
            <ArrowRight
              size={17}
              className="transition-transform duration-150 group-hover:translate-x-0.5"
            />
          </Link>
          <span className="text-xs text-faint">
            Já tem conta?{" "}
            <Link to="/entrar" className="text-muted hover:text-title transition-colors">
              Entrar
            </Link>
          </span>
        </div>
      </section>
    </div>
  );
}

function CouponPreview() {
  return (
    <div
      className="relative w-full max-w-[320px] rounded-card border border-line bg-surface p-5"
      style={{ transform: "rotate(-3deg)" }}
    >
      <div className="absolute -top-3 left-5">
        <Stamp tone="coral">Melhor match</Stamp>
      </div>

      <div className="flex items-center justify-between pt-2">
        <div>
          <p className="font-display text-base font-700 text-title">
            Beatriz Lima
          </p>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
            <MapPin size={12} /> São Paulo · SP
          </p>
        </div>
        <Flag code="ar" size={34} />
      </div>

      <Perforation className="my-4" />

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-[10px] border border-line bg-[#161616] p-3">
          <p className="font-display text-3xl font-700 leading-none text-lime tabular">
            7
          </p>
          <p className="mt-1.5 text-[11px] leading-tight text-muted">
            ela tem que você precisa
          </p>
        </div>
        <div className="rounded-[10px] border border-line bg-[#161616] p-3">
          <p className="font-display text-3xl font-700 leading-none text-coral tabular">
            5
          </p>
          <p className="mt-1.5 text-[11px] leading-tight text-muted">
            você tem que ela precisa
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {["BRA 10", "ARG 4", "FWC 2", "ESP 7"].map((id) => (
          <span
            key={id}
            className="rounded-[5px] border border-line bg-[#161616] px-2 py-1 font-display text-[11px] font-500 tabular text-muted"
          >
            {id}
          </span>
        ))}
      </div>
    </div>
  );
}
