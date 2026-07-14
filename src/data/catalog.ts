// Catálogo de colecionáveis do TrocaFig.
//
// O álbum da Copa 2026 é o colecionável "legado": seus ids no banco não têm
// prefixo ("BRA 10", "FWC 3"). Novos colecionáveis usam ids prefixados
// ("AXL:245", "PRE:161") para conviverem na mesma tabela `collections` sem
// colisão — o match por id exato continua valendo sem mudança no backend.
//
// Estruturas dos novos checklists confirmadas por 2+ fontes (pesquisa web
// 10/07/2026): Adrenalyn XL 630 numerados (variantes Limited/Momentum fora da
// numeração ficam fora da v1); Heróis Excelsos 217 base + 78 secretas;
// Evoluções Prismáticas 131 base + 49 secretas.
import { ALBUM, GroupBlock, Section, Sticker, TOTAL_STICKERS } from "./album";

export type Collectible = {
  id: string;
  title: string;
  short: string; // rótulo do seletor no Álbum
  tag: string; // prefixo de exibição nos chips de troca ("AXL 245"); "" = id cru
  kind: "album" | "cards";
  publisher: string;
  prefix: string; // prefixo dos ids no banco; "" somente no copa2026 (legado)
  slug: string; // /colecoes/<slug>/ — página pública de checklist (SEO)
  seoTitle: string; // <title> da página pública
  seoDescription: string;
  // Total IMPRESSO na carta (Pokémon TCG: "161/131" — as secretas passam do
  // total). É a notação que o colecionador usa e busca; sem isso a página
  // pública listaria só o id interno ("PRE 161"), que ninguém procura.
  officialBase?: number;
  groups: GroupBlock[];
  total: number;
};

type RangeSection = {
  title: string;
  code: string; // texto pequeno exibido na célula ("AXL", "SEC")
  from: number;
  to: number; // inclusivo
};

type NumberedSpec = {
  id: string;
  title: string;
  short: string;
  tag: string;
  publisher: string;
  slug: string;
  seoTitle: string;
  seoDescription: string;
  officialBase?: number;
  groups: { label: string; sections: RangeSection[] }[];
};

function buildNumbered(spec: NumberedSpec): Collectible {
  const prefix = `${spec.tag}:`;
  let total = 0;
  const groups: GroupBlock[] = spec.groups.map((g, gi) => ({
    id: `${spec.id}-g${gi}`,
    label: g.label,
    sections: g.sections.map((s, si): Section => {
      const sectionId = `${spec.id}-g${gi}-s${si}`;
      const stickers: Sticker[] = [];
      for (let n = s.from; n <= s.to; n++) {
        stickers.push({
          id: `${prefix}${n}`,
          label: String(n),
          code: s.code,
          metallic: s.code === "SEC", // secretas/raras ganham o brilho
          kind: "card",
          section: sectionId,
        });
      }
      total += stickers.length;
      return { id: sectionId, type: "generic", title: s.title, stickers };
    }),
  }));
  return {
    id: spec.id,
    title: spec.title,
    short: spec.short,
    tag: spec.tag,
    kind: "cards",
    publisher: spec.publisher,
    prefix,
    slug: spec.slug,
    seoTitle: spec.seoTitle,
    seoDescription: spec.seoDescription,
    officialBase: spec.officialBase,
    groups,
    total,
  };
}

const COPA2026: Collectible = {
  id: "copa2026",
  title: "Álbum Copa 2026",
  short: "Álbum Copa 2026",
  tag: "",
  kind: "album",
  publisher: "Panini",
  prefix: "",
  slug: "album-copa-2026",
  seoTitle:
    "Checklist do álbum da Copa 2026 (Panini) — lista completa das 980 figurinhas",
  seoDescription:
    "Lista completa das 980 figurinhas do álbum da Copa do Mundo 2026 da Panini, seleção por seleção (BRA 1 a BRA 20, ARG, FRA, ESP...). Marque suas repetidas no TrocaFig e ache quem troca com você na sua cidade.",
  groups: ALBUM,
  total: TOTAL_STICKERS,
};

// Panini Adrenalyn XL FIFA World Cup 2026 — 630 cards, numeração corrida 1-630.
// Faixas por categoria confirmadas; as seleções (10-513) ficam em blocos
// numéricos porque o detalhe por time tem fonte única (sem risco de rotular errado).
const ADRENALYN = buildNumbered({
  id: "axl2026",
  title: "Copa 2026 — Adrenalyn XL (cards)",
  short: "Adrenalyn XL",
  tag: "AXL",
  publisher: "Panini",
  slug: "adrenalyn-xl-copa-2026",
  seoTitle:
    "Checklist Adrenalyn XL Copa 2026 — lista completa dos 630 cards (Panini)",
  seoDescription:
    "Numeração completa dos 630 cards do Adrenalyn XL da Copa 2026, por bloco: Golden Baller (1-9), seleções (10-513), Contenders (514-549), Top Keepers, Goal Machines, Eternos 22. Marque seus repetidos e troque de graça.",
  groups: [
    {
      label: "Golden Baller",
      sections: [{ title: "Golden Baller", code: "AXL", from: 1, to: 9 }],
    },
    {
      label: "Seleções 10–93",
      sections: [{ title: "Seleções (cards 10–93)", code: "AXL", from: 10, to: 93 }],
    },
    {
      label: "Seleções 94–177",
      sections: [{ title: "Seleções (cards 94–177)", code: "AXL", from: 94, to: 177 }],
    },
    {
      label: "Seleções 178–261",
      sections: [{ title: "Seleções (cards 178–261)", code: "AXL", from: 178, to: 261 }],
    },
    {
      label: "Seleções 262–345",
      sections: [{ title: "Seleções (cards 262–345)", code: "AXL", from: 262, to: 345 }],
    },
    {
      label: "Seleções 346–429",
      sections: [{ title: "Seleções (cards 346–429)", code: "AXL", from: 346, to: 429 }],
    },
    {
      label: "Seleções 430–513",
      sections: [{ title: "Seleções (cards 430–513)", code: "AXL", from: 430, to: 513 }],
    },
    {
      label: "Contenders",
      sections: [{ title: "Contenders", code: "AXL", from: 514, to: 549 }],
    },
    {
      label: "Especialistas",
      sections: [
        { title: "Top Keepers", code: "AXL", from: 550, to: 558 },
        { title: "Defensive Rocks", code: "AXL", from: 559, to: 567 },
        { title: "Midfield Maestros", code: "AXL", from: 568, to: 585 },
      ],
    },
    {
      label: "Craques",
      sections: [
        { title: "Goal Machines", code: "AXL", from: 586, to: 607 },
        { title: "Master Rookies", code: "AXL", from: 608, to: 623 },
      ],
    },
    {
      label: "Extras",
      sections: [
        { title: "Emblema Oficial", code: "AXL", from: 624, to: 624 },
        { title: "Mascotes", code: "AXL", from: 625, to: 627 },
        { title: "Eternos 22", code: "AXL", from: 628, to: 630 },
      ],
    },
  ],
});

// Pokémon TCG Megaevolução: Heróis Excelsos (ME2.5, Copag PT-BR) —
// 217 base (001/217…217/217) + 78 secretas (218/217…295/217).
const HEROIS_EXCELSOS = buildNumbered({
  id: "me25",
  title: "Pokémon TCG — Heróis Excelsos (ME2.5)",
  short: "Heróis Excelsos",
  tag: "ME2.5",
  publisher: "Copag",
  slug: "pokemon-herois-excelsos",
  seoTitle:
    "Checklist Heróis Excelsos (ME2.5) — numeração das 295 cartas Pokémon TCG",
  seoDescription:
    "Numeração completa de Megaevolução: Heróis Excelsos — 217 cartas da base (1/217 a 217/217) mais 78 secretas (218/217 a 295/217). Marque as suas repetidas e ache com quem trocar perto de você.",
  officialBase: 217,
  groups: [
    {
      label: "Base 1–75",
      sections: [{ title: "Base (1–75 de 217)", code: "ME2.5", from: 1, to: 75 }],
    },
    {
      label: "Base 76–150",
      sections: [{ title: "Base (76–150 de 217)", code: "ME2.5", from: 76, to: 150 }],
    },
    {
      label: "Base 151–217",
      sections: [{ title: "Base (151–217 de 217)", code: "ME2.5", from: 151, to: 217 }],
    },
    {
      label: "Secretas",
      sections: [{ title: "Secretas (218–295)", code: "SEC", from: 218, to: 295 }],
    },
  ],
});

// Pokémon TCG Escarlate e Violeta: Evoluções Prismáticas (PRE, Copag PT-BR) —
// 131 base (001/131…131/131) + 49 secretas (132/131…180/131).
const PRISMATICAS = buildNumbered({
  id: "pre",
  title: "Pokémon TCG — Evoluções Prismáticas (PRE)",
  short: "Evol. Prismáticas",
  tag: "PRE",
  publisher: "Copag",
  slug: "pokemon-evolucoes-prismaticas",
  seoTitle:
    "Checklist Evoluções Prismáticas (PRE) — numeração das 180 cartas Pokémon TCG",
  seoDescription:
    "Numeração completa de Evoluções Prismáticas: 131 cartas da base (1/131 a 131/131) mais 49 secretas (132/131 a 180/131). Marque as suas repetidas e troque de graça no TrocaFig.",
  officialBase: 131,
  groups: [
    {
      label: "Base 1–66",
      sections: [{ title: "Base (1–66 de 131)", code: "PRE", from: 1, to: 66 }],
    },
    {
      label: "Base 67–131",
      sections: [{ title: "Base (67–131 de 131)", code: "PRE", from: 67, to: 131 }],
    },
    {
      label: "Secretas",
      sections: [{ title: "Secretas (132–180)", code: "SEC", from: 132, to: 180 }],
    },
  ],
});

export const COLLECTIBLES: Collectible[] = [
  COPA2026,
  ADRENALYN,
  HEROIS_EXCELSOS,
  PRISMATICAS,
];

export const DEFAULT_COLLECTIBLE_ID = COPA2026.id;

export function collectibleById(id: string | null | undefined): Collectible {
  return COLLECTIBLES.find((c) => c.id === id) ?? COPA2026;
}

// A qual colecionável um item pertence (ids sem prefixo são do álbum da Copa).
export function collectibleOf(itemId: string): Collectible {
  return (
    COLLECTIBLES.find((c) => c.prefix && itemId.startsWith(c.prefix)) ??
    COPA2026
  );
}

export function belongsTo(itemId: string, c: Collectible): boolean {
  return c.prefix ? itemId.startsWith(c.prefix) : !itemId.includes(":");
}

// Como o id aparece para o usuário (chips de match, listas de troca).
export function displayId(itemId: string): string {
  const c = collectibleOf(itemId);
  if (!c.prefix) return itemId;
  return `${c.tag} ${itemId.slice(c.prefix.length)}`;
}

// Notação que o COLECIONADOR usa (e busca no Google) — usada nas páginas
// públicas de checklist: "BRA 10", "161/131" (Pokémon), "AXL 245".
export function publicLabel(c: Collectible, itemId: string): string {
  if (!c.prefix) return itemId;
  const n = itemId.slice(c.prefix.length);
  return c.officialBase ? `${n}/${c.officialBase}` : `${c.tag} ${n}`;
}

export function collectibleBySlug(slug: string | undefined): Collectible | undefined {
  return COLLECTIBLES.find((c) => c.slug === slug);
}
