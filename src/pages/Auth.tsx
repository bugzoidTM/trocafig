import { FormEvent, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useApp } from "../context/AppContext";
import { Button } from "../components/ui/Button";
import { Field, Input } from "../components/ui/Field";
import { TeamPicker } from "../components/ui/TeamPicker";
import { CitySelect } from "../components/ui/CitySelect";
import { useToast } from "../components/ui/Toast";

export function Auth() {
  const [params] = useSearchParams();
  const [mode, setMode] = useState<"login" | "signup">(
    params.get("modo") === "cadastro" ? "signup" : "login"
  );
  const { login, signup } = useApp();
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    uf: "",
    cityId: "",
    cityName: "",
    heartTeam: "BRA",
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (busy) return;

    if (mode === "login") {
      setBusy(true);
      const res = await login(form.email, form.password);
      setBusy(false);
      if (!res.ok) return setError(res.error ?? "Não foi possível entrar.");
      navigate("/app/album");
      return;
    }

    // signup
    if (!form.name || !form.email || !form.password) {
      return setError("Preencha todos os campos.");
    }
    if (form.password.length < 4) {
      return setError("A senha precisa de pelo menos 4 caracteres.");
    }
    if (!form.uf) return setError("Escolha o seu estado (UF).");
    if (!form.cityId) return setError("Selecione sua cidade na lista.");

    let invitedBy: string | null = null;
    try {
      invitedBy = localStorage.getItem("trocafig:invitedBy");
    } catch {
      invitedBy = null;
    }

    setBusy(true);
    const res = await signup({
      name: form.name,
      email: form.email,
      password: form.password,
      uf: form.uf,
      cityId: form.cityId,
      cityName: form.cityName,
      heartTeam: form.heartTeam,
      invitedBy: invitedBy || undefined,
    });
    setBusy(false);
    if (!res.ok) return setError(res.error ?? "Não foi possível cadastrar.");
    try {
      localStorage.removeItem("trocafig:invitedBy");
    } catch {
      /* ignore */
    }
    toast("Conta criada. Bora marcar suas figurinhas!");
    navigate("/onboarding");
  }

  return (
    <div className="mx-auto min-h-[100dvh] max-w-md px-5 pb-12">
      <header className="flex items-center gap-3 py-5">
        <Link
          to="/"
          className="grid h-9 w-9 place-items-center rounded-btn border border-line text-muted transition-colors hover:text-title"
        >
          <ArrowLeft size={18} />
        </Link>
        <span className="font-display text-base font-700 text-title">
          TrocaFig
        </span>
      </header>

      {/* segmented toggle */}
      <div className="mb-7 grid grid-cols-2 gap-1 rounded-input border border-line bg-base p-1">
        {(["login", "signup"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setMode(m);
              setError(null);
            }}
            className={`rounded-[7px] py-2 text-sm font-500 transition-colors duration-150 ${
              mode === m ? "bg-surface text-title" : "text-faint"
            }`}
          >
            {m === "login" ? "Entrar" : "Criar conta"}
          </button>
        ))}
      </div>

      <h1 className="mb-1 font-display text-2xl font-700 text-title">
        {mode === "login" ? "Bom te ver de novo" : "Vamos começar"}
      </h1>
      <p className="mb-6 text-sm text-muted">
        {mode === "login"
          ? "Entre para ver seus matches de troca."
          : "Leva menos de um minuto."}
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {mode === "signup" && (
          <Field label="Nome">
            <Input
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="Como te chamam"
              autoComplete="name"
            />
          </Field>
        )}

        <Field label="E-mail">
          <Input
            type="email"
            value={form.email}
            onChange={(e) => set("email", e.target.value)}
            placeholder="voce@email.com"
            autoComplete="email"
          />
        </Field>

        <Field label="Senha">
          <Input
            type="password"
            value={form.password}
            onChange={(e) => set("password", e.target.value)}
            placeholder="••••••••"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
          />
        </Field>

        {mode === "signup" && (
          <>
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
            <p className="-mt-1 text-xs text-faint">
              Sua cidade ajuda a achar trocas perto de você.
            </p>

            <div>
              <span className="mb-1.5 block text-xs font-500 text-muted">
                Seleção do coração
              </span>
              <TeamPicker
                value={form.heartTeam}
                onChange={(c) => set("heartTeam", c)}
              />
            </div>
          </>
        )}

        {error && (
          <div className="rounded-btn border border-coral/40 bg-coral/10 px-3 py-2.5 text-sm text-coral">
            {error}
          </div>
        )}

        <Button type="submit" disabled={busy} className="mt-1 w-full py-3.5">
          {busy
            ? "Aguarde…"
            : mode === "login"
            ? "Entrar"
            : "Criar conta"}
        </Button>
      </form>
    </div>
  );
}
