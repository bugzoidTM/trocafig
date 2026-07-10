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
  getActiveCollectible,
  isOnboarded,
  setActiveCollectibleStored,
  setOnboarded,
} from "../lib/storage";
import {
  Collectible,
  DEFAULT_COLLECTIBLE_ID,
  belongsTo,
  collectibleById,
} from "../data/catalog";
import {
  ApiError,
  SignupInput,
  ProfileInput,
  apiDeleteAccount,
  apiLogin,
  apiLogout,
  apiMe,
  apiSetSticker,
  apiSignup,
  apiUpdateProfile,
} from "../lib/api";
import { ALL_STICKERS, TOTAL_STICKERS } from "../data/album";

type Result = { ok: boolean; error?: string };

type Ctx = {
  user: User | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<Result>;
  signup: (input: SignupInput) => Promise<Result>;
  logout: () => void;
  updateProfile: (input: ProfileInput) => Promise<Result>;
  deleteAccount: () => Promise<void>;
  cycleSticker: (id: string) => void;
  setStickerState: (id: string, state: StickerState | null) => void;
  // stats do colecionável ativo + totais gerais (todas as coleções)
  stats: {
    have: number;
    need: number;
    owned: number;
    total: number;
    overallHave: number;
    overallNeed: number;
  };
  activeCollectible: Collectible;
  setActiveCollectible: (id: string) => void;
  onboarded: boolean;
  completeOnboarding: () => void;
};

const AppContext = createContext<Ctx | null>(null);

function computeAchievements(collection: Collection): Achievement[] {
  const out: Achievement[] = [];
  const states = Object.values(collection);
  const marked = states.length;
  // "quase completo" olha só o álbum da Copa (ids sem prefixo de coleção)
  const owned = Object.keys(collection).filter(
    (id) => !id.includes(":") && collection[id] === "have"
  ).length;
  if (marked >= 1) out.push("first-trade");
  if (marked >= 10) out.push("ten-marked");
  if (owned >= TOTAL_STICKERS - 30) out.push("almost-done");
  const openingIds = ALL_STICKERS.filter((s) => s.section === "ABERTURA").map(
    (s) => s.id
  );
  if (openingIds.every((id) => collection[id] === "have"))
    out.push("opening-king");
  return out;
}

function withAchievements(u: User): User {
  return { ...u, achievements: computeAchievements(u.collection) };
}

function errMessage(e: unknown, fallback: string): string {
  return e instanceof ApiError ? e.message : fallback;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [onboarded, setOnboardedState] = useState(false);
  const [activeCollectibleId, setActiveCollectibleId] = useState<string>(
    DEFAULT_COLLECTIBLE_ID
  );

  // restaura sessão pelo cookie HttpOnly (apiMe responde 401 se não logado)
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const u = await apiMe();
        if (active) {
          setUser(withAchievements(u));
          setOnboardedState(isOnboarded(u.id));
          setActiveCollectibleId(collectibleById(getActiveCollectible(u.id)).id);
        }
      } catch {
        /* não autenticado */
      }
      if (active) setReady(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const u = await apiLogin(email, password);
      setUser(withAchievements(u));
      setOnboardedState(isOnboarded(u.id));
      setActiveCollectibleId(collectibleById(getActiveCollectible(u.id)).id);
      return { ok: true };
    } catch (e) {
      return { ok: false, error: errMessage(e, "Não foi possível entrar.") };
    }
  }, []);

  const signup = useCallback(async (input: SignupInput) => {
    try {
      const u = await apiSignup(input);
      setUser(withAchievements(u));
      setOnboardedState(false);
      setActiveCollectibleId(DEFAULT_COLLECTIBLE_ID);
      return { ok: true };
    } catch (e) {
      return { ok: false, error: errMessage(e, "Não foi possível cadastrar.") };
    }
  }, []);

  const logout = useCallback(() => {
    apiLogout().catch(() => {});
    setUser(null);
    setOnboardedState(false);
    setActiveCollectibleId(DEFAULT_COLLECTIBLE_ID);
  }, []);

  const updateProfile = useCallback(async (input: ProfileInput) => {
    try {
      const u = await apiUpdateProfile(input);
      setUser(withAchievements(u));
      return { ok: true };
    } catch (e) {
      return { ok: false, error: errMessage(e, "Não foi possível salvar.") };
    }
  }, []);

  const deleteAccount = useCallback(async () => {
    try {
      await apiDeleteAccount();
    } finally {
      setUser(null);
      setOnboardedState(false);
      setActiveCollectibleId(DEFAULT_COLLECTIBLE_ID);
    }
  }, []);

  // marca uma figurinha (otimista + persiste na API)
  const applyState = useCallback(
    (id: string, next: StickerState | null) => {
      setUser((prev) => {
        if (!prev) return prev;
        const collection: Collection = { ...prev.collection };
        if (next === null) delete collection[id];
        else collection[id] = next;
        apiSetSticker(id, next).catch(() => {
          /* silencioso: estado segue otimista */
        });
        return withAchievements({ ...prev, collection });
      });
    },
    []
  );

  const cycleSticker = useCallback(
    (id: string) => {
      setUser((prev) => {
        if (!prev) return prev;
        const current = prev.collection[id];
        const next: StickerState | null =
          current === undefined ? "have" : current === "have" ? "need" : null;
        const collection: Collection = { ...prev.collection };
        if (next === null) delete collection[id];
        else collection[id] = next;
        apiSetSticker(id, next).catch(() => {});
        return withAchievements({ ...prev, collection });
      });
    },
    []
  );

  const setStickerState = useCallback(
    (id: string, state: StickerState | null) => applyState(id, state),
    [applyState]
  );

  const completeOnboarding = useCallback(() => {
    if (!user) return;
    setOnboarded(user.id, true);
    setOnboardedState(true);
  }, [user]);

  const activeCollectible = useMemo(
    () => collectibleById(activeCollectibleId),
    [activeCollectibleId]
  );

  const setActiveCollectible = useCallback(
    (id: string) => {
      const c = collectibleById(id);
      setActiveCollectibleId(c.id);
      if (user) setActiveCollectibleStored(user.id, c.id);
    },
    [user]
  );

  const stats = useMemo(() => {
    const collection = user?.collection ?? {};
    let have = 0;
    let need = 0;
    let overallHave = 0;
    let overallNeed = 0;
    for (const id of Object.keys(collection)) {
      const s = collection[id];
      if (s === "have") overallHave++;
      else if (s === "need") overallNeed++;
      if (!belongsTo(id, activeCollectible)) continue;
      if (s === "have") have++;
      else if (s === "need") need++;
    }
    return {
      have,
      need,
      owned: have,
      total: activeCollectible.total,
      overallHave,
      overallNeed,
    };
  }, [user, activeCollectible]);

  const value: Ctx = {
    user,
    ready,
    login,
    signup,
    logout,
    updateProfile,
    deleteAccount,
    cycleSticker,
    setStickerState,
    stats,
    activeCollectible,
    setActiveCollectible,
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
