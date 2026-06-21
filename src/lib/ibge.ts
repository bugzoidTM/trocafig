// Carrega municípios pela UF usando a API pública do IBGE, com cache
// (memória + localStorage) para não repetir requisição a cada troca de tela.

export type IbgeCity = { id: string; name: string };

const memCache = new Map<string, IbgeCity[]>();
const LS_PREFIX = "trocafig:ibge:";

export function normalizeText(s: string): string {
  return (s || "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .trim()
    .toLowerCase();
}

export async function fetchCities(uf: string): Promise<IbgeCity[]> {
  if (!uf) return [];
  const key = uf.toUpperCase();

  if (memCache.has(key)) return memCache.get(key)!;

  try {
    const raw = localStorage.getItem(LS_PREFIX + key);
    if (raw) {
      const parsed = JSON.parse(raw) as IbgeCity[];
      if (Array.isArray(parsed) && parsed.length) {
        memCache.set(key, parsed);
        return parsed;
      }
    }
  } catch {
    /* ignore cache leitura */
  }

  const res = await fetch(
    `https://servicodados.ibge.gov.br/api/v1/localidades/estados/${key}/municipios?orderBy=nome`
  );
  if (!res.ok) throw new Error("Não foi possível carregar as cidades.");
  const data = (await res.json()) as Array<{ id: number; nome: string }>;
  const cities: IbgeCity[] = data.map((c) => ({ id: String(c.id), name: c.nome }));

  memCache.set(key, cities);
  try {
    localStorage.setItem(LS_PREFIX + key, JSON.stringify(cities));
  } catch {
    /* ignore cache escrita */
  }
  return cities;
}
