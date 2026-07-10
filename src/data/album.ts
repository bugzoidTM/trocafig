export type Team = {
  code: string;
  name: string; // pt-BR country name
  flag: string; // flagcdn code
  group: string;
};

export type Sticker = {
  id: string; // "00", "FWC 5", "BRA 10" — ou prefixado p/ outros colecionáveis ("AXL:5")
  label: string; // big number/text shown on the cell ("00", "5", "10")
  code: string; // section code ("FWC", "BRA") or "" for "00"
  metallic: boolean;
  kind: "cover" | "fwc" | "crest" | "team-photo" | "player" | "card";
  section: string; // section id: "ABERTURA" | team code
};

export type Section = {
  id: string; // "ABERTURA", team code ou id gerado (outros colecionáveis)
  type: "opening" | "team" | "generic";
  title: string; // display title
  team?: Team;
  stickers: Sticker[];
};

export type GroupBlock = {
  id: string; // "ABERTURA", "A".."L"
  label: string; // chip label
  sections: Section[];
};

// Group order exactly as specified
export const GROUPS: { id: string; teams: Team[] }[] = [
  {
    id: "A",
    teams: [
      { code: "MEX", name: "México", flag: "mx", group: "A" },
      { code: "RSA", name: "África do Sul", flag: "za", group: "A" },
      { code: "KOR", name: "Coreia do Sul", flag: "kr", group: "A" },
      { code: "CZE", name: "Tchéquia", flag: "cz", group: "A" },
    ],
  },
  {
    id: "B",
    teams: [
      { code: "CAN", name: "Canadá", flag: "ca", group: "B" },
      { code: "BIH", name: "Bósnia e Herzegovina", flag: "ba", group: "B" },
      { code: "QAT", name: "Catar", flag: "qa", group: "B" },
      { code: "SUI", name: "Suíça", flag: "ch", group: "B" },
    ],
  },
  {
    id: "C",
    teams: [
      { code: "BRA", name: "Brasil", flag: "br", group: "C" },
      { code: "MAR", name: "Marrocos", flag: "ma", group: "C" },
      { code: "HAI", name: "Haiti", flag: "ht", group: "C" },
      { code: "SCO", name: "Escócia", flag: "gb-sct", group: "C" },
    ],
  },
  {
    id: "D",
    teams: [
      { code: "USA", name: "Estados Unidos", flag: "us", group: "D" },
      { code: "PAR", name: "Paraguai", flag: "py", group: "D" },
      { code: "AUS", name: "Austrália", flag: "au", group: "D" },
      { code: "TUR", name: "Turquia", flag: "tr", group: "D" },
    ],
  },
  {
    id: "E",
    teams: [
      { code: "GER", name: "Alemanha", flag: "de", group: "E" },
      { code: "CUW", name: "Curaçao", flag: "cw", group: "E" },
      { code: "CIV", name: "Costa do Marfim", flag: "ci", group: "E" },
      { code: "ECU", name: "Equador", flag: "ec", group: "E" },
    ],
  },
  {
    id: "F",
    teams: [
      { code: "NED", name: "Holanda", flag: "nl", group: "F" },
      { code: "JPN", name: "Japão", flag: "jp", group: "F" },
      { code: "SWE", name: "Suécia", flag: "se", group: "F" },
      { code: "TUN", name: "Tunísia", flag: "tn", group: "F" },
    ],
  },
  {
    id: "G",
    teams: [
      { code: "BEL", name: "Bélgica", flag: "be", group: "G" },
      { code: "EGY", name: "Egito", flag: "eg", group: "G" },
      { code: "IRN", name: "Irã", flag: "ir", group: "G" },
      { code: "NZL", name: "Nova Zelândia", flag: "nz", group: "G" },
    ],
  },
  {
    id: "H",
    teams: [
      { code: "ESP", name: "Espanha", flag: "es", group: "H" },
      { code: "CPV", name: "Cabo Verde", flag: "cv", group: "H" },
      { code: "KSA", name: "Arábia Saudita", flag: "sa", group: "H" },
      { code: "URU", name: "Uruguai", flag: "uy", group: "H" },
    ],
  },
  {
    id: "I",
    teams: [
      { code: "FRA", name: "França", flag: "fr", group: "I" },
      { code: "SEN", name: "Senegal", flag: "sn", group: "I" },
      { code: "IRQ", name: "Iraque", flag: "iq", group: "I" },
      { code: "NOR", name: "Noruega", flag: "no", group: "I" },
    ],
  },
  {
    id: "J",
    teams: [
      { code: "ARG", name: "Argentina", flag: "ar", group: "J" },
      { code: "ALG", name: "Argélia", flag: "dz", group: "J" },
      { code: "AUT", name: "Áustria", flag: "at", group: "J" },
      { code: "JOR", name: "Jordânia", flag: "jo", group: "J" },
    ],
  },
  {
    id: "K",
    teams: [
      { code: "POR", name: "Portugal", flag: "pt", group: "K" },
      { code: "COD", name: "Congo (RD)", flag: "cd", group: "K" },
      { code: "UZB", name: "Uzbequistão", flag: "uz", group: "K" },
      { code: "COL", name: "Colômbia", flag: "co", group: "K" },
    ],
  },
  {
    id: "L",
    teams: [
      { code: "ENG", name: "Inglaterra", flag: "gb-eng", group: "L" },
      { code: "CRO", name: "Croácia", flag: "hr", group: "L" },
      { code: "GHA", name: "Gana", flag: "gh", group: "L" },
      { code: "PAN", name: "Panamá", flag: "pa", group: "L" },
    ],
  },
];

function buildOpeningSection(): Section {
  const stickers: Sticker[] = [];
  // Cover "00" — metallic
  stickers.push({
    id: "00",
    label: "00",
    code: "",
    metallic: true,
    kind: "cover",
    section: "ABERTURA",
  });
  // FWC 1..19 — all metallic
  for (let i = 1; i <= 19; i++) {
    stickers.push({
      id: `FWC ${i}`,
      label: String(i),
      code: "FWC",
      metallic: true,
      kind: "fwc",
      section: "ABERTURA",
    });
  }
  return {
    id: "ABERTURA",
    type: "opening",
    title: "Abertura",
    stickers,
  };
}

function buildTeamSection(team: Team): Section {
  const stickers: Sticker[] = [];
  for (let n = 1; n <= 20; n++) {
    let kind: Sticker["kind"] = "player";
    if (n === 1) kind = "crest";
    else if (n === 13) kind = "team-photo";
    stickers.push({
      id: `${team.code} ${n}`,
      label: String(n),
      code: team.code,
      metallic: n === 1, // crest is metallic
      kind,
      section: team.code,
    });
  }
  return {
    id: team.code,
    type: "team",
    title: team.name,
    team,
    stickers,
  };
}

export const ALBUM: GroupBlock[] = [
  {
    id: "ABERTURA",
    label: "Abertura",
    sections: [buildOpeningSection()],
  },
  ...GROUPS.map((g) => ({
    id: g.id,
    label: `Grupo ${g.id}`,
    sections: g.teams.map(buildTeamSection),
  })),
];

export const ALL_TEAMS: Team[] = GROUPS.flatMap((g) => g.teams);

export const ALL_STICKERS: Sticker[] = ALBUM.flatMap((g) =>
  g.sections.flatMap((s) => s.stickers)
);

export const TOTAL_STICKERS = ALL_STICKERS.length; // 980

export function stickerById(id: string): Sticker | undefined {
  return ALL_STICKERS.find((s) => s.id === id);
}

export function teamByCode(code: string): Team | undefined {
  return ALL_TEAMS.find((t) => t.code === code);
}

export function flagUrl(flag: string): string {
  return `https://flagcdn.com/w80/${flag}.png`;
}
