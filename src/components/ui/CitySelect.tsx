import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Loader2, MapPin } from "lucide-react";
import { UFS } from "../../data/brazil";
import { fetchCities, IbgeCity, normalizeText } from "../../lib/ibge";

export type CityValue = { uf: string; cityId: string; cityName: string };

// Seleção controlada de UF + cidade. A cidade só pode vir da lista oficial do
// IBGE — digitar serve apenas para buscar; a seleção final é por clique.
// Trocar a UF limpa a cidade selecionada.
export function CitySelect({
  value,
  onChange,
}: {
  value: CityValue;
  onChange: (next: CityValue) => void;
}) {
  const [cities, setCities] = useState<IbgeCity[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState(value.cityName ?? "");
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  // mantém o texto em sincronia quando a cidade selecionada muda de fora
  useEffect(() => {
    setQuery(value.cityName ?? "");
  }, [value.cityName]);

  // carrega municípios quando a UF muda
  useEffect(() => {
    let active = true;
    if (!value.uf) {
      setCities([]);
      return;
    }
    setLoading(true);
    setError(null);
    fetchCities(value.uf)
      .then((list) => {
        if (active) setCities(list);
      })
      .catch(() => {
        if (active) setError("Falha ao carregar cidades. Tente de novo.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [value.uf]);

  // fecha o dropdown ao clicar fora
  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node))
        setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const filtered = useMemo(() => {
    const q = normalizeText(query);
    const base = q
      ? cities.filter((c) => normalizeText(c.name).includes(q))
      : cities;
    return base.slice(0, 60);
  }, [cities, query]);

  const valid = !!value.cityId && value.cityName === query;

  function pickUf(uf: string) {
    onChange({ uf, cityId: "", cityName: "" });
    setQuery("");
    setOpen(false);
  }

  function pickCity(c: IbgeCity) {
    onChange({ uf: value.uf, cityId: c.id, cityName: c.name });
    setQuery(c.name);
    setOpen(false);
  }

  function onType(text: string) {
    setQuery(text);
    setOpen(true);
    // qualquer edição invalida a seleção anterior até escolher da lista
    if (value.cityId) onChange({ uf: value.uf, cityId: "", cityName: "" });
  }

  return (
    <div className="flex flex-col gap-4">
      <label className="block">
        <span className="mb-1.5 block text-xs font-500 text-muted">
          Estado (UF)
        </span>
        <div className="relative">
          <select
            value={value.uf}
            onChange={(e) => pickUf(e.target.value)}
            className="w-full appearance-none rounded-input border border-line bg-base px-3.5 py-3 text-sm text-title outline-none transition-colors duration-150 focus:border-lime/70"
          >
            <option value="" disabled>
              Selecione…
            </option>
            {UFS.map((uf) => (
              <option key={uf} value={uf}>
                {uf}
              </option>
            ))}
          </select>
          <ChevronDown
            size={16}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-faint"
          />
        </div>
      </label>

      <div ref={boxRef} className="relative">
        <span className="mb-1.5 block text-xs font-500 text-muted">Cidade</span>
        <div className="relative">
          <input
            value={query}
            onChange={(e) => onType(e.target.value)}
            onFocus={() => value.uf && setOpen(true)}
            disabled={!value.uf}
            placeholder={value.uf ? "Busque sua cidade" : "Escolha a UF primeiro"}
            className="w-full rounded-input border border-line bg-base px-3.5 py-3 pr-9 text-sm text-title placeholder:text-faint outline-none transition-colors duration-150 focus:border-lime/70 disabled:opacity-50"
            autoComplete="off"
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2">
            {loading ? (
              <Loader2 size={16} className="animate-spin text-faint" />
            ) : valid ? (
              <Check size={16} className="text-lime" />
            ) : (
              <MapPin size={15} className="text-faint" />
            )}
          </span>
        </div>

        {open && value.uf && !loading && (
          <div className="absolute z-40 mt-1.5 max-h-60 w-full overflow-y-auto rounded-input border border-line bg-surface shadow-xl">
            {filtered.length === 0 ? (
              <p className="px-3.5 py-3 text-xs text-faint">
                Nenhuma cidade encontrada.
              </p>
            ) : (
              filtered.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pickCity(c)}
                  className={`flex w-full items-center justify-between px-3.5 py-2.5 text-left text-sm transition-colors hover:bg-base ${
                    value.cityId === c.id ? "text-lime" : "text-title"
                  }`}
                >
                  {c.name}
                  {value.cityId === c.id && <Check size={14} />}
                </button>
              ))
            )}
          </div>
        )}

        {error ? (
          <span className="mt-1 block text-xs text-coral">{error}</span>
        ) : !valid && query ? (
          <span className="mt-1 block text-xs text-faint">
            Selecione sua cidade na lista.
          </span>
        ) : null}
      </div>
    </div>
  );
}
