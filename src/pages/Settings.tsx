import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LogOut, Trash2, Save } from "lucide-react";
import { useApp } from "../context/AppContext";
import { Button } from "../components/ui/Button";
import { Field, Input } from "../components/ui/Field";
import { TeamPicker } from "../components/ui/TeamPicker";
import { CITIES, UFS } from "../data/brazil";
import { useToast } from "../components/ui/Toast";

export function Settings() {
  const { user, updateUser, logout, deleteAccount } = useApp();
  const navigate = useNavigate();
  const toast = useToast();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [form, setForm] = useState({
    name: user?.name ?? "",
    city: user?.city ?? "",
    uf: user?.uf ?? "SP",
    heartTeam: user?.heartTeam ?? "BRA",
    whatsapp: user?.whatsapp ?? "",
  });

  if (!user) return null;

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function save() {
    updateUser({
      name: form.name.trim(),
      city: form.city.trim(),
      uf: form.uf,
      heartTeam: form.heartTeam,
      whatsapp: form.whatsapp.replace(/\D/g, "") || undefined,
    });
    toast("Tudo salvo.");
  }

  return (
    <div className="px-5 pb-6">
      <header className="pt-7">
        <p className="text-xs font-500 uppercase tracking-wider text-faint">
          Ajustes
        </p>
        <h1 className="font-display text-2xl font-700 text-title">
          Sua conta
        </h1>
      </header>

      <div className="mt-6 flex flex-col gap-4">
        <Field label="Nome">
          <Input value={form.name} onChange={(e) => set("name", e.target.value)} />
        </Field>

        <div className="grid grid-cols-[1fr,90px] gap-3">
          <Field label="Cidade">
            <Input
              list="cities-settings"
              value={form.city}
              onChange={(e) => set("city", e.target.value)}
            />
            <datalist id="cities-settings">
              {CITIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </Field>
          <Field label="UF">
            <select
              value={form.uf}
              onChange={(e) => set("uf", e.target.value)}
              className="w-full rounded-input border border-line bg-base px-2 py-3 text-sm text-title outline-none focus:border-lime/70"
            >
              {UFS.map((uf) => (
                <option key={uf} value={uf}>
                  {uf}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field
          label="WhatsApp"
          hint="Com DDD. Usado pra abrir a conversa de troca."
        >
          <Input
            value={form.whatsapp}
            onChange={(e) => set("whatsapp", e.target.value)}
            placeholder="55 11 90000-0000"
            inputMode="tel"
          />
        </Field>

        <div>
          <span className="mb-1.5 block text-xs font-500 text-muted">
            Seleção do coração
          </span>
          <TeamPicker value={form.heartTeam} onChange={(c) => set("heartTeam", c)} />
        </div>

        <Button onClick={save} className="mt-1 w-full py-3.5">
          <Save size={17} />
          Salvar alterações
        </Button>
      </div>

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
                onClick={() => {
                  deleteAccount();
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
