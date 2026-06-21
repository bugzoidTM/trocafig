import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, MapPin } from "lucide-react";
import { useEffect } from "react";
import { Stamp } from "../components/ui/Stamp";
import { Perforation } from "../components/ui/Perforation";
import { Flag } from "../components/ui/Flag";
import { useApp } from "../context/AppContext";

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
            Complete seu álbum{" "}
            <span className="text-lime">trocando</span>, não comprando.
          </h1>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-muted">
            Cadastre suas repetidas. A gente encontra com quem trocar perto de
            você.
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
