import { Collection, PublicUser, User } from "./types";

export type MatchResult = {
  user: PublicUser;
  theyHaveForMe: string[]; // sticker ids they have (dup) that I need
  iHaveForThem: string[]; // sticker ids I have (dup) that they need
  sameCity: boolean;
  score: number;
};

function idsByState(c: Collection, state: "have" | "need"): Set<string> {
  const set = new Set<string>();
  for (const id in c) if (c[id] === state) set.add(id);
  return set;
}

export function computeMatch(
  me: { collection: Collection; city: string },
  other: PublicUser
): MatchResult {
  const myNeed = idsByState(me.collection, "need");
  const myHave = idsByState(me.collection, "have");
  const theirHave = idsByState(other.collection, "have");
  const theirNeed = idsByState(other.collection, "need");

  const theyHaveForMe: string[] = [];
  myNeed.forEach((id) => {
    if (theirHave.has(id)) theyHaveForMe.push(id);
  });

  const iHaveForThem: string[] = [];
  myHave.forEach((id) => {
    if (theirNeed.has(id)) iHaveForThem.push(id);
  });

  const sameCity =
    me.city.trim().toLowerCase() === other.city.trim().toLowerCase();

  // Score favours mutual benefit; same city gives a gentle boost.
  const mutual = Math.min(theyHaveForMe.length, iHaveForThem.length);
  const total = theyHaveForMe.length + iHaveForThem.length;
  const score = total + mutual * 2 + (sameCity ? 3 : 0);

  return {
    user: other,
    theyHaveForMe: theyHaveForMe.sort(sortIds),
    iHaveForThem: iHaveForThem.sort(sortIds),
    sameCity,
    score,
  };
}

export function rankMatches(
  me: { collection: Collection; city: string },
  others: PublicUser[]
): MatchResult[] {
  return others
    .map((o) => computeMatch(me, o))
    .filter((m) => m.theyHaveForMe.length > 0 || m.iHaveForThem.length > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      // tie-break: same city first, then more "they have for me"
      if (a.sameCity !== b.sameCity) return a.sameCity ? -1 : 1;
      return b.theyHaveForMe.length - a.theyHaveForMe.length;
    });
}

export function toPublic(u: User): PublicUser {
  const { password, email, ...rest } = u;
  void password;
  void email;
  return rest;
}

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
