import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LogOut, Trash2, Save, ArrowLeft } from "lucide-react";
import { useApp } from "../context/AppContext";
import { Button } from "../components/ui/Button";
import { Field, Input } from "../components/ui/Field";
import { TeamPicker } from "../components/ui/TeamPicker";
import { CitySelect } from "../components/ui/CitySelect";
import { useToast } from "../components/ui/Toast";
import { FeedbackCard } from "../components/FeedbackCard";

export function Settings() {
  const { user, updateProfile, logout, deleteAccount } = useApp();
  const navigate = useNavigate();
  const toast = useToast();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: user?.name ?? "",
    uf: user?.uf ?? "",
    cityId: user?.cityId ?? "",
    cityName: user?.cityName ?? "",
    heartTeam: user?.heartTeam ?? "BRA",
  });

  if (!user) return null;

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function save() {
    setError(null);
    if (!form.name.trim()) return setError("Informe seu nome.");
    if (!form.uf) return setError("Escolha o seu estado (UF).");
    if (!form.cityId) return setError("Selecione sua cidade na lista.");

    setBusy(true);
    const res = await updateProfile({
      name: form.name.trim(),
      uf: form.uf,
      cityId: form.cityId,
      cityName: form.cityName,
      heartTeam: form.heartTeam,
    });
    setBusy(false);
    if (!res.ok) return setError(res.error ?? "Não foi possível salvar.");
    toast("Tudo salvo.");
  }

  return (
    <div className="px-5 pb-6">
      <header className="flex items-center gap-3 pt-7">
        <button
          onClick={() => navigate("/app/perfil")}
          className="grid h-9 w-9 place-items-center rounded-btn border border-line text-muted transition-colors hover:text-title"
          aria-label="Voltar"
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <p className="text-xs font-500 uppercase tracking-wider text-faint">
            Ajustes
          </p>
          <h1 className="font-display text-2xl font-700 text-title">Sua conta</h1>
        </div>
      </header>

      <div className="mt-6 flex flex-col gap-4">
        <Field label="Nome">
          <Input value={form.name} onChange={(e) => set("name", e.target.value)} />
        </Field>

        <CitySelect
          value={{ uf: form.uf, cityId: form.cityId, cityName: form.cityName }}
          onChange={(c) =>
            setForm((f) => ({
              ...f,
              uf: c.uf,
              cityId: c.cityId,
              cityName: c.cityName,
            }))
          }
        />

        <div>
          <span className="mb-1.5 block text-xs font-500 text-muted">
            Seleção do coração
          </span>
          <TeamPicker value={form.heartTeam} onChange={(c) => set("heartTeam", c)} />
        </div>

        {error && (
          <div className="rounded-btn border border-coral/40 bg-coral/10 px-3 py-2.5 text-sm text-coral">
            {error}
          </div>
        )}

        <Button onClick={save} disabled={busy} className="mt-1 w-full py-3.5">
          <Save size={17} />
          {busy ? "Salvando…" : "Salvar alterações"}
        </Button>
      </div>

      <FeedbackCard />

      <div className="mt-8 space-y-3 border-t border-line pt-6">
        <Button
          variant="secondary"
          onClick={() => {
            logout();
            navigate("/");
          }}
          className="w-full py-3.5"
        >
          <LogOut size={17} />
          Sair
        </Button>

        {!confirmDelete ? (
          <Button
            variant="danger"
            onClick={() => setConfirmDelete(true)}
            className="w-full py-3.5"
          >
            <Trash2 size={17} />
            Excluir conta
          </Button>
        ) : (
          <div className="rounded-card border border-coral/40 bg-coral/[0.06] p-4">
            <p className="text-sm text-title">
              Tem certeza? Isso apaga sua conta e suas figurinhas marcadas.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Button
                variant="secondary"
                onClick={() => setConfirmDelete(false)}
                className="py-2.5"
              >
                Cancelar
              </Button>
              <Button
                variant="danger"
                onClick={async () => {
                  await deleteAccount();
                  navigate("/");
                }}
                className="py-2.5"
              >
                Excluir
              </Button>
            </div>
          </div>
        )}
      </div>

      <p className="mt-8 text-center text-xs text-faint">
        TrocaFig · feito para colecionadores. Não afiliado a nenhuma entidade
        oficial.
      </p>
    </div>
  );
}
