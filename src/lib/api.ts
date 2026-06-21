import { StickerState, User, PublicUser } from "./types";

const BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? "/api";
const TOKEN_KEY = "trocafig:token";

let token: string | null = null;
try {
  token = localStorage.getItem(TOKEN_KEY);
} catch {
  token = null;
}

export function getToken(): string | null {
  return token;
}

export function setToken(t: string | null): void {
  token = t;
  try {
    if (t) localStorage.setItem(TOKEN_KEY, t);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

type ReqOptions = {
  method?: string;
  body?: unknown;
  auth?: boolean; // default true
};

async function req<T>(path: string, options: ReqOptions = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (options.auth !== false && token) headers["Authorization"] = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(BASE + path, {
      method: options.method ?? "GET",
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError("Sem conexão com o servidor.", 0);
  }

  const data =
    res.status === 204 ? null : await res.json().catch(() => null);

  if (!res.ok) {
    const msg =
      (data && typeof data === "object" && "error" in data
        ? (data as { error?: string }).error
        : null) || "Algo deu errado.";
    if (res.status === 401) setToken(null);
    throw new ApiError(msg, res.status);
  }
  return data as T;
}

// ---------- auth ----------

export type SignupInput = {
  name: string;
  email: string;
  password: string;
  uf: string;
  cityId: string;
  cityName: string;
  heartTeam: string;
};

export async function apiSignup(input: SignupInput): Promise<User> {
  const { token: t, user } = await req<{ token: string; user: User }>(
    "/auth/signup",
    { method: "POST", body: input, auth: false }
  );
  setToken(t);
  return user;
}

export async function apiLogin(email: string, password: string): Promise<User> {
  const { token: t, user } = await req<{ token: string; user: User }>(
    "/auth/login",
    { method: "POST", body: { email, password }, auth: false }
  );
  setToken(t);
  return user;
}

export async function apiMe(): Promise<User> {
  const { user } = await req<{ user: User }>("/auth/me");
  return user;
}

export type ProfileInput = {
  name: string;
  uf: string;
  cityId: string;
  cityName: string;
  heartTeam: string;
};

export async function apiUpdateProfile(input: ProfileInput): Promise<User> {
  const { user } = await req<{ user: User }>("/profile", {
    method: "PUT",
    body: input,
  });
  return user;
}

export async function apiDeleteAccount(): Promise<void> {
  await req("/auth/account", { method: "DELETE" });
  setToken(null);
}

// ---------- collection ----------

export async function apiSetSticker(
  stickerId: string,
  state: StickerState | null
): Promise<void> {
  await req(`/collection/${encodeURIComponent(stickerId)}`, {
    method: "PUT",
    body: { state },
  });
}

// ---------- matches ----------

export type ApiMatch = {
  user: PublicUser;
  theyHaveForMe: string[];
  iHaveForThem: string[];
  sameCity: boolean;
  score: number;
};

export async function apiMatches(): Promise<ApiMatch[]> {
  const { matches } = await req<{ matches: ApiMatch[] }>("/matches");
  return matches;
}

export async function apiMatchDetail(otherId: string): Promise<ApiMatch> {
  return req<ApiMatch>(`/matches/${otherId}`);
}

// ---------- conversations ----------

export type ConversationSummary = {
  id: string;
  lastMessageAt: string;
  lastBody: string | null;
  unread: number;
  otherUser: PublicUser;
};

export type ConversationHead = {
  id: string;
  lastMessageAt: string;
  otherUser: PublicUser;
};

export type Message = {
  id: string;
  senderId: string;
  body: string;
  createdAt: string;
  readAt: string | null;
  mine: boolean;
};

export async function apiCreateConversation(
  otherUserId: string
): Promise<ConversationHead> {
  const { conversation } = await req<{ conversation: ConversationHead }>(
    "/conversations",
    { method: "POST", body: { otherUserId } }
  );
  return conversation;
}

export async function apiListConversations(): Promise<ConversationSummary[]> {
  const { conversations } = await req<{ conversations: ConversationSummary[] }>(
    "/conversations"
  );
  return conversations;
}

export async function apiGetConversation(id: string): Promise<ConversationHead> {
  const { conversation } = await req<{ conversation: ConversationHead }>(
    `/conversations/${id}`
  );
  return conversation;
}

export async function apiGetMessages(id: string): Promise<Message[]> {
  const { messages } = await req<{ messages: Message[] }>(
    `/conversations/${id}/messages`
  );
  return messages;
}

export async function apiSendMessage(id: string, body: string): Promise<Message> {
  const { message } = await req<{ message: Message }>(
    `/conversations/${id}/messages`,
    { method: "POST", body: { body } }
  );
  return message;
}

// ---------- segurança ----------

export async function apiBlock(blockedId: string): Promise<void> {
  await req("/blocks", { method: "POST", body: { blockedId } });
}

export async function apiReport(
  conversationId: string | null,
  reason: string
): Promise<void> {
  await req("/reports", { method: "POST", body: { conversationId, reason } });
}
