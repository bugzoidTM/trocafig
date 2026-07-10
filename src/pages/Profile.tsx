import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Settings as SettingsIcon,
  Heart,
  Trophy,
  Lock,
  Bell,
  BellRing,
  Gift,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { teamByCode } from "../data/album";
import { Flag } from "../components/ui/Flag";
import { Stamp } from "../components/ui/Stamp";
import { Perforation } from "../components/ui/Perforation";
import { InviteActions } from "../components/InviteActions";
import { InstallCard } from "../components/InstallPrompt";
import { FeedbackCard } from "../components/FeedbackCard";
import { useToast } from "../components/ui/Toast";
import { enablePush, pushPermission } from "../lib/push";
import { Achievement } from "../lib/types";

const ACHIEVEMENTS: { id: Achievement; label: string; desc: string }[] = [
  { id: "first-trade", label: "Primeira marca", desc: "Marcou sua 1ª figurinha" },
  { id: "ten-marked", label: "Pegando o jeito", desc: "10 figurinhas marcadas" },
  { id: "opening-king", label: "Rei da abertura", desc: "Abertura completa" },
  { id: "almost-done", label: "Quase completo", desc: "Falta pouco pro fim" },
];

export function Profile() {
  const { user, stats } = useApp();
  const navigate = useNavigate();
  const toast = useToast();
  const [perm, setPerm] = useState(pushPermission());

  async function enableNotifications() {
    const r = await enablePush();
    setPerm(pushPermission());
    if (r === "granted") toast("Notificações ativadas!");
    else if (r === "denied")
      toast("Permissão negada. Você pode liberar nas configurações do navegador.");
    else if (r === "unsupported")
      toast("Seu navegador não suporta notificações.");
    else toast("Não foi possível ativar agora.");
  }

  if (!user) return null;

  const team = teamByCode(user.heartTeam);
  // no perfil, os contadores somam todas as coleções (álbum + cards)
  const marked = stats.overallHave + stats.overallNeed;
  const unlocked = new Set(user.achievements ?? []);

  return (
    <div className="px-5 pb-6">
      <header className="flex items-center justify-between pt-7">
        <div>
          <p className="text-xs font-500 uppercase tracking-wider text-faint">
            Perfil
          </p>
          <h1 className="font-display text-2xl font-700 text-title">
            {user.name}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {user.cityName} · {user.uf}
          </p>
        </div>
        <button
          onClick={() => navigate("/app/ajustes")}
          className="grid h-10 w-10 place-items-center rounded-btn border border-line text-muted transition-colors hover:text-title"
        >
          <SettingsIcon size={18} />
        </button>
      </header>

      {/* heart team */}
      {team && (
        <div className="mt-5 flex items-center gap-3 rounded-card border border-line bg-surface p-4">
          <Flag code={team.flag} size={40} />
          <div className="flex-1">
            <p className="flex items-center gap-1.5 text-xs text-muted">
              <Heart size={12} className="text-coral" fill="currentColor" />
              Seleção do coração
            </p>
            <p className="font-display text-base font-700 text-title">
              {team.name}{" "}
              <span className="text-faint">· {team.code}</span>
            </p>
          </div>
        </div>
      )}

      {/* summary */}
      <div className="mt-3 grid grid-cols-3 gap-3">
        <Stat value={stats.overallHave} label="repetidas" color="text-lime" />
        <Stat value={stats.overallNeed} label="preciso" color="text-coral" />
        <Stat value={marked} label="marcadas" color="text-title" />
      </div>

      <Perforation className="my-6 mx-0" />

      {/* achievements */}
      <div className="flex items-center gap-2">
        <Trophy size={15} className="text-faint" />
        <h2 className="font-display text-sm font-700 text-title">Conquistas</h2>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {ACHIEVEMENTS.map((a) => {
          const on = unlocked.has(a.id);
          return (
            <div
              key={a.id}
              className={`rounded-card border p-3 transition-colors ${
                on
                  ? "border-lime/30 bg-lime/[0.04]"
                  : "border-line bg-surface opacity-60"
              }`}
            >
              <div className="mb-1.5 flex items-center justify-between">
                <Stamp tone={on ? "lime" : "muted"} rotate={-2}>
                  {on ? "Feito" : "Bloq."}
                </Stamp>
                {!on && <Lock size={12} className="text-faint" />}
              </div>
              <p className="font-display text-sm font-700 text-title">
                {a.label}
              </p>
              <p className="mt-0.5 text-[11px] leading-tight text-muted">
                {a.desc}
              </p>
            </div>
          );
        })}
      </div>

      {/* notificações */}
      {perm !== "unsupported" && (
        <div className="mt-6 flex items-center gap-3 rounded-card border border-line bg-surface p-4">
          {perm === "granted" ? (
            <BellRing size={20} className="shrink-0 text-lime" />
          ) : (
            <Bell size={20} className="shrink-0 text-muted" />
          )}
          <div className="min-w-0 flex-1">
            <p className="font-display text-sm font-700 text-title">
              Notificações
            </p>
            <p className="text-[11px] leading-tight text-muted">
              {perm === "granted"
                ? "Você será avisado de novos matches e mensagens."
                : perm === "denied"
                  ? "Notificações bloqueadas no navegador. Libere nas configurações do site para receber avisos."
                  : "Seja avisado de novos matches e mensagens, mesmo com o app fechado."}
            </p>
          </div>
          {perm === "default" && (
            <button
              onClick={enableNotifications}
              className="shrink-0 rounded-btn bg-lime px-3 py-2 text-xs font-600 text-base transition-all active:scale-95"
            >
              Ativar
            </button>
          )}
        </div>
      )}

      {/* instalar PWA (abaixo de notificações) */}
      <InstallCard />

      {/* convite */}
      <div className="mt-3 rounded-card border border-line bg-surface p-4">
        <div className="mb-3 flex items-center gap-2">
          <Gift size={16} className="text-coral" />
          <h2 className="font-display text-sm font-700 text-title">
            Convide a galera da sua cidade
          </h2>
        </div>
        <p className="mb-3 text-[11px] leading-tight text-muted">
          Quanto mais gente da sua cidade entra, mais trocas aparecem para você.
        </p>
        <InviteActions userId={user.id} cityName={user.cityName} />
      </div>

      {/* bugs e sugestões */}
      <FeedbackCard />
    </div>
  );
}

function Stat({
  value,
  label,
  color,
}: {
  value: number;
  label: string;
  color: string;
}) {
  return (
    <div className="rounded-card border border-line bg-surface p-3 text-center">
      <p className={`font-display text-3xl font-700 leading-none tabular ${color}`}>
        {value}
      </p>
      <p className="mt-1.5 text-[11px] text-muted">{label}</p>
    </div>
  );
}
