export type StickerState = "have" | "need";

// Map of sticker id -> state. Absent key = neutral.
export type Collection = Record<string, StickerState>;

export type Achievement =
  | "first-trade"
  | "ten-marked"
  | "almost-done"
  | "opening-king";

export type User = {
  id: string;
  email: string;
  name: string;
  uf: string;
  cityId: string;
  cityName: string;
  heartTeam: string; // team code
  collection: Collection;
  achievements?: Achievement[]; // derivado da coleção (não persistido)
};

// Public-facing user used in matching / conversations (no credentials)
export type PublicUser = {
  id: string;
  name: string;
  uf: string;
  cityId: string;
  cityName: string;
  heartTeam: string;
};
