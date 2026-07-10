// A lógica de cruzamento de matches agora vive no backend (mesma-cidade por
// city_id) — ver server/src/match.js. Aqui ficam apenas utilidades de
// apresentação reaproveitadas pelas telas (ordenação das figurinhas).
import { COLLECTIBLES, collectibleOf } from "../data/catalog";

// Sort sticker ids in a human-friendly album order
const SECTION_ORDER = [
  "",
  "FWC",
  "MEX", "RSA", "KOR", "CZE",
  "CAN", "BIH", "QAT", "SUI",
  "BRA", "MAR", "HAI", "SCO",
  "USA", "PAR", "AUS", "TUR",
  "GER", "CUW", "CIV", "ECU",
  "NED", "JPN", "SWE", "TUN",
  "BEL", "EGY", "IRN", "NZL",
  "ESP", "CPV", "KSA", "URU",
  "FRA", "SEN", "IRQ", "NOR",
  "ARG", "ALG", "AUT", "JOR",
  "POR", "COD", "UZB", "COL",
  "ENG", "CRO", "GHA", "PAN",
];

export function sortIds(a: string, b: string): number {
  // agrupa por colecionável (álbum da Copa primeiro, depois na ordem do catálogo)
  const ca = collectibleOf(a);
  const cb = collectibleOf(b);
  if (ca.id !== cb.id)
    return COLLECTIBLES.indexOf(ca) - COLLECTIBLES.indexOf(cb);

  // colecionáveis numerados ("AXL:245"): ordena pelo número
  if (ca.prefix) {
    const na = parseInt(a.slice(ca.prefix.length), 10) || 0;
    const nb = parseInt(b.slice(cb.prefix.length), 10) || 0;
    return na - nb;
  }

  const pa = parseId(a);
  const pb = parseId(b);
  const sa = SECTION_ORDER.indexOf(pa.code);
  const sb = SECTION_ORDER.indexOf(pb.code);
  if (sa !== sb) return sa - sb;
  return pa.num - pb.num;
}

function parseId(id: string): { code: string; num: number } {
  if (id === "00") return { code: "", num: 0 };
  const [code, num] = id.split(" ");
  return { code, num: parseInt(num, 10) || 0 };
}
