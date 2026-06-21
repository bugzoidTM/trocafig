import { ALL_STICKERS } from "./album";
import { Collection, PublicUser } from "../lib/types";

// Small seeded RNG so the mock world is stable across reloads.
function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ids = ALL_STICKERS.map((s) => s.id);

function buildCollection(seed: number, haveCount: number, needCount: number): Collection {
  const rand = mulberry32(seed);
  const pool = [...ids];
  // Fisher-Yates partial shuffle
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const collection: Collection = {};
  let idx = 0;
  for (let i = 0; i < haveCount && idx < pool.length; i++, idx++) {
    collection[pool[idx]] = "have";
  }
  for (let i = 0; i < needCount && idx < pool.length; i++, idx++) {
    collection[pool[idx]] = "need";
  }
  return collection;
}

type Seed = {
  name: string;
  city: string;
  uf: string;
  heartTeam: string;
  whatsapp?: string;
  have: number;
  need: number;
  seed: number;
};

const SEEDS: Seed[] = [
  { name: "Rafael Moura", city: "São Paulo", uf: "SP", heartTeam: "BRA", whatsapp: "5511999990001", have: 90, need: 70, seed: 11 },
  { name: "Beatriz Lima", city: "São Paulo", uf: "SP", heartTeam: "ARG", whatsapp: "5511999990002", have: 120, need: 60, seed: 22 },
  { name: "Caio Fernandes", city: "São Paulo", uf: "SP", heartTeam: "FRA", whatsapp: "5511999990003", have: 75, need: 85, seed: 33 },
  { name: "Letícia Souza", city: "Campinas", uf: "SP", heartTeam: "ESP", whatsapp: "5519999990004", have: 100, need: 50, seed: 44 },
  { name: "Diego Almeida", city: "Rio de Janeiro", uf: "RJ", heartTeam: "POR", whatsapp: "5521999990005", have: 60, need: 90, seed: 55 },
  { name: "Marina Castro", city: "Belo Horizonte", uf: "MG", heartTeam: "BRA", whatsapp: "5531999990006", have: 140, need: 40, seed: 66 },
  { name: "Thiago Nunes", city: "Curitiba", uf: "PR", heartTeam: "GER", whatsapp: "5541999990007", have: 80, need: 95, seed: 77 },
  { name: "Aline Rocha", city: "Porto Alegre", uf: "RS", heartTeam: "URU", whatsapp: "5551999990008", have: 110, need: 65, seed: 88 },
  { name: "Gustavo Pires", city: "São Paulo", uf: "SP", heartTeam: "ENG", whatsapp: "5511999990009", have: 95, need: 80, seed: 99 },
  { name: "Juliana Reis", city: "Salvador", uf: "BA", heartTeam: "NED", whatsapp: "5571999990010", have: 70, need: 70, seed: 101 },
  { name: "Pedro Henrique", city: "Recife", uf: "PE", heartTeam: "BRA", whatsapp: "5581999990011", have: 130, need: 55, seed: 111 },
  { name: "Camila Dias", city: "São Paulo", uf: "SP", heartTeam: "JPN", whatsapp: "5511999990012", have: 105, need: 75, seed: 121 },
];

export const MOCK_USERS: PublicUser[] = SEEDS.map((s, i) => ({
  id: `mock-${i + 1}`,
  name: s.name,
  city: s.city,
  uf: s.uf,
  heartTeam: s.heartTeam,
  whatsapp: s.whatsapp,
  collection: buildCollection(s.seed, s.have, s.need),
}));
