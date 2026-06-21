// A lógica de cruzamento de matches agora vive no backend (mesma-cidade por
// city_id) — ver server/src/match.js. Aqui ficam apenas utilidades de
// apresentação reaproveitadas pelas telas (ordenação das figurinhas).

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
