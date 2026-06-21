import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from "react";
import { Achievement, Collection, StickerState, User } from "../lib/types";
import {
  getSession,
  isOnboarded,
  loadUsers,
  saveUsers,
  setOnboarded,
  setSession,
} from "../lib/storage";
import { ALL_STICKERS, TOTAL_STICKERS } from "../data/album";

type SignupInput = {
  name: string;
  email: string;
  password: string;
  city: string;
  uf: string;
  heartTeam: string;
};

type Ctx = {
  user: User | null;
  ready: boolean;
  login: (email: string, password: string) => { ok: boolean; error?: string };
  signup: (input: SignupInput) => { ok: boolean; error?: string };
  logout: () => void;
  updateUser: (patch: Partial<User>) => void;
  deleteAccount: () => void;
  cycleSticker: (id: string) => void;
  setStickerState: (id: string, state: StickerState | null) => void;
  stats: { have: number; need: number; owned: number; total: number };
  onboarded: boolean;
  completeOnboarding: () => void;
};

const AppContext = createContext<Ctx | null>(null);

function computeAchievements(u: User): Achievement[] {
  const out: Achievement[] = [];
  const states = Object.values(u.collection);
  const marked = states.length;
  const owned = states.filter((s) => s === "have").length;
  if (marked >= 1) out.push("first-trade");
  if (marked >= 10) out.push("ten-marked");
  if (owned >= TOTAL_STICKERS - 30) out.push("almost-done");
  const openingIds = ALL_STICKERS.filter((s) => s.section === "ABERTURA").map(
    (s) => s.id
  );
  if (openingIds.every((id) => u.collection[id] === "have"))
    out.push("opening-king");
  return out;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<User[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [onboarded, setOnboardedState] = useState(false);

  useEffect(() => {
    const u = loadUsers();
    setUsers(u);
    const sid = getSession();
    if (sid && u.some((x) => x.id === sid)) {
      setUserId(sid);
      setOnboardedState(isOnboarded(sid));
    }
    setReady(true);
  }, []);

  const persist = useCallback((next: User[]) => {
    setUsers(next);
    saveUsers(next);
  }, []);

  const user = useMemo(
    () => users.find((u) => u.id === userId) ?? null,
    [users, userId]
  );

  const login = useCallback(
    (email: string, password: string) => {
      const found = users.find(
        (u) => u.email.toLowerCase() === email.trim().toLowerCase()
      );
      if (!found) return { ok: false, error: "E-mail não encontrado." };
      if (found.password !== password)
        return { ok: false, error: "Senha incorreta." };
      setUserId(found.id);
      setSession(found.id);
      setOnboardedState(isOnboarded(found.id));
      return { ok: true };
    },
    [users]
  );

  const signup = useCallback(
    (input: SignupInput) => {
      const exists = users.some(
        (u) => u.email.toLowerCase() === input.email.trim().toLowerCase()
      );
      if (exists) return { ok: false, error: "Esse e-mail já está cadastrado." };
      const newUser: User = {
        id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: input.name.trim(),
        email: input.email.trim(),
        password: input.password,
        city: input.city.trim(),
        uf: input.uf,
        heartTeam: input.heartTeam,
        collection: {},
        achievements: [],
      };
      const next = [...users, newUser];
      persist(next);
      setUserId(newUser.id);
      setSession(newUser.id);
      setOnboardedState(false);
      return { ok: true };
    },
    [users, persist]
  );

  const logout = useCallback(() => {
    setUserId(null);
    setSession(null);
  }, []);

  const mutateUser = useCallback(
    (mutator: (u: User) => User) => {
      if (!userId) return;
      const next = users.map((u) => {
        if (u.id !== userId) return u;
        const updated = mutator(u);
        updated.achievements = computeAchievements(updated);
        return updated;
      });
      persist(next);
    },
    [users, userId, persist]
  );

  const updateUser = useCallback(
    (patch: Partial<User>) => mutateUser((u) => ({ ...u, ...patch })),
    [mutateUser]
  );

  const deleteAccount = useCallback(() => {
    if (!userId) return;
    const next = users.filter((u) => u.id !== userId);
    persist(next);
    setUserId(null);
    setSession(null);
  }, [users, userId, persist]);

  const cycleSticker = useCallback(
    (id: string) => {
      mutateUser((u) => {
        const current = u.collection[id];
        const collection: Collection = { ...u.collection };
        if (current === undefined) collection[id] = "have";
        else if (current === "have") collection[id] = "need";
        else delete collection[id];
        return { ...u, collection };
      });
    },
    [mutateUser]
  );

  const setStickerState = useCallback(
    (id: string, state: StickerState | null) => {
      mutateUser((u) => {
        const collection: Collection = { ...u.collection };
        if (state === null) delete collection[id];
        else collection[id] = state;
        return { ...u, collection };
      });
    },
    [mutateUser]
  );

  const completeOnboarding = useCallback(() => {
    if (!userId) return;
    setOnboarded(userId, true);
    setOnboardedState(true);
  }, [userId]);

  const stats = useMemo(() => {
    const values = user ? Object.values(user.collection) : [];
    const have = values.filter((s) => s === "have").length;
    const need = values.filter((s) => s === "need").length;
    return { have, need, owned: have, total: TOTAL_STICKERS };
  }, [user]);

  const value: Ctx = {
    user,
    ready,
    login,
    signup,
    logout,
    updateUser,
    deleteAccount,
    cycleSticker,
    setStickerState,
    stats,
    onboarded,
    completeOnboarding,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): Ctx {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
