import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Check, MapPin, ArrowRight } from "lucide-react";
import { useApp } from "../context/AppContext";
import { Button } from "../components/ui/Button";
import { Stamp } from "../components/ui/Stamp";
import { Perforation } from "../components/ui/Perforation";

const steps = [
  {
    stamp: "Passo 1",
    title: "Marque o que você tem repetido",
    body: "Aquelas que estão sobrando no seu monte. Elas viram moeda de troca.",
    demo: "have" as const,
  },
  {
    stamp: "Passo 2",
    title: "Marque o que você precisa",
    body: "As que faltam pra fechar o álbum. A gente procura quem tem.",
    demo: "need" as const,
  },
  {
    stamp: "Passo 3",
    title: "Veja quem combina com você",
    body: "Mostramos pessoas da sua cidade com as figurinhas certas pra trocar.",
    demo: "match" as const,
  },
];

export function Onboarding() {
  const { user, onboarded, completeOnboarding } = useApp();
  const [step, setStep] = useState(0);
  const navigate = useNavigate();

  if (!user) return <Navigate to="/entrar" replace />;
  if (onboarded) return <Navigate to="/app/album" replace />;

  const current = steps[step];
  const last = step === steps.length - 1;

  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-md flex-col px-5 pb-8">
      {/* progress dots */}
      <div className="flex items-center gap-2 py-7">
        {steps.map((_, i) => (
          <div
            key={i}
            className={`h-1 flex-1 rounded-full transition-colors duration-200 ${
              i <= step ? "bg-lime" : "bg-line"
            }`}
          />
        ))}
      </div>

      <div className="flex flex-1 flex-col justify-center">
        <div key={step} className="animate-fade-up">
          <Stamp tone={current.demo === "need" ? "coral" : "lime"} className="mb-6">
            {current.stamp}
          </Stamp>
          <h1 className="font-display text-3xl font-700 leading-tight text-title">
            {current.title}
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-muted">
            {current.body}
          </p>

          <div className="mt-10">
            <Demo kind={current.demo} />
          </div>
        </div>
      </div>

      <div className="mt-8 flex flex-col gap-3">
        <Button
          onClick={() => {
            if (last) {
              completeOnboarding();
              navigate("/app/album");
            } else {
              setStep((s) => s + 1);
            }
          }}
          className="w-full py-3.5"
        >
          {last ? "Entrar no meu álbum" : "Continuar"}
          <ArrowRight size={17} />
        </Button>
        {!last && (
          <button
            onClick={() => {
              completeOnboarding();
              navigate("/app/album");
            }}
            className="text-sm text-faint transition-colors hover:text-muted"
          >
            Pular
          </button>
        )}
      </div>
    </div>
  );
}

function DemoCell({
  label,
  code,
  state,
}: {
  label: string;
  code: string;
  state: "neutral" | "have" | "need";
}) {
  const map = {
    neutral: "border-line bg-[#161616] text-faint",
    have: "border-lime/60 bg-lime/10 text-lime",
    need: "border-coral/70 bg-transparent text-coral",
  };
  return (
    <div
      className={`relative flex aspect-[3/4] w-16 flex-col items-center justify-center rounded-[10px] border ${map[state]}`}
    >
      <span className="absolute inset-[3px] rounded-[7px] border-2 border-[#1F1F1F]" />
      <span className="font-display text-2xl font-700 tabular">{label}</span>
      <span className="mt-0.5 text-[9px] font-600 uppercase tracking-wider text-faint/80">
        {code}
      </span>
    </div>
  );
}

function Demo({ kind }: { kind: "have" | "need" | "match" }) {
  if (kind === "match") {
    return (
      <div
        className="rounded-card border border-line bg-surface p-4"
        style={{ transform: "rotate(-2deg)" }}
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="font-display text-sm font-700 text-title">
              Rafael Moura
            </p>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
              <MapPin size={11} /> Mesma cidade
            </p>
          </div>
          <Stamp tone="lime">Sua cidade</Stamp>
        </div>
        <Perforation className="my-3" />
        <div className="flex gap-3">
          <span className="font-display text-lime">
            <b className="text-xl font-700">6</b>{" "}
            <span className="text-xs text-muted">pra você</span>
          </span>
          <span className="font-display text-coral">
            <b className="text-xl font-700">4</b>{" "}
            <span className="text-xs text-muted">pra ele</span>
          </span>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-center gap-4">
        <DemoCell label="10" code="BRA" state={kind} />
        <ArrowRight size={18} className="text-faint" />
        <div className="flex flex-col items-center gap-1.5">
          <div
            className={`grid h-9 w-9 place-items-center rounded-full ${
              kind === "have" ? "bg-lime/15 text-lime" : "bg-coral/15 text-coral"
            }`}
          >
            <Check size={16} strokeWidth={2.4} />
          </div>
        </div>
      </div>
      <div className="mt-7 space-y-1.5 text-center text-sm">
        <p className="text-muted">
          <b className="text-title">1 toque</b> = tenho repetida
        </p>
        <p className="text-muted">
          <b className="text-title">2 toques</b> = preciso
        </p>
        <p className="text-muted">
          <b className="text-title">3 toques</b> = limpar
        </p>
      </div>
    </div>
  );
}
