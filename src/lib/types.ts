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
  name: string;
  email: string;
  password: string; // mock only — never do this in production
  city: string;
  uf: string;
  heartTeam: string; // team code
  whatsapp?: string;
  collection: Collection;
  achievements?: Achievement[];
};

// Public-facing user used in matching (no credentials)
export type PublicUser = Omit<User, "password" | "email">;
