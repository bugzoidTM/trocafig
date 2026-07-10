import { StickerState, User, PublicUser } from "./types";

const BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? "/api";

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
};

// Autenticação é por cookie HttpOnly (definido pelo backend); o navegador o
// envia automaticamente com credentials:"include". Nada de token no localStorage.
async function req<T>(path: string, options: ReqOptions = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers["Content-Type"] = "application/json";

  let res: Response;
  try {
    res = await fetch(BASE + path, {
      method: options.method ?? "GET",
      headers,
      credentials: "include",
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError("Sem conexão com o servidor.", 0);
  }

  const data = res.status === 204 ? null : await res.json().catch(() => null);

  if (!res.ok) {
    const msg =
      (data && typeof data === "object" && "error" in data
        ? (data as { error?: string }).error
        : null) || "Algo deu errado.";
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
  invitedBy?: string | null;
};

export async function apiSignup(input: SignupInput): Promise<User> {
  const { user } = await req<{ user: User }>("/auth/signup", {
    method: "POST",
    body: input,
  });
  return user;
}

export async function apiLogin(email: string, password: string): Promise<User> {
  const { user } = await req<{ user: User }>("/auth/login", {
    method: "POST",
    body: { email, password },
  });
  return user;
}

export async function apiLogout(): Promise<void> {
  await req("/auth/logout", { method: "POST" });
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

export type TradeStatus = {
  tradeDoneByMe: boolean;
  tradeDoneByOther: boolean;
  tradeConfirmed: boolean;
};

export type ConversationSummary = TradeStatus & {
  id: string;
  lastMessageAt: string;
  lastBody: string | null;
  unread: number;
  otherUser: PublicUser;
};

export type ConversationHead = TradeStatus & {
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

export async function apiTradeDone(id: string): Promise<TradeStatus> {
  return req<TradeStatus>(`/conversations/${id}/trade-done`, {
    method: "POST",
  });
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

export async function apiSendFeedback(
  kind: "bug" | "sugestao",
  body: string,
  appVersion?: string
): Promise<void> {
  await req("/feedback", { method: "POST", body: { kind, body, appVersion } });
}

// ---------- notificações / push ----------

export type NotificationsSummary = {
  unreadMessages: number;
  newMatches: number;
  pushEnabled: boolean;
};

export async function apiNotificationsSummary(): Promise<NotificationsSummary> {
  return req<NotificationsSummary>("/notifications/summary");
}

export async function apiMatchesSeen(): Promise<void> {
  await req("/notifications/matches-seen", { method: "POST" });
}

export async function apiPushPublicKey(): Promise<{
  key: string | null;
  enabled: boolean;
}> {
  return req<{ key: string | null; enabled: boolean }>("/push/public-key");
}

export async function apiPushSubscribe(subscription: unknown): Promise<void> {
  await req("/push/subscribe", { method: "POST", body: { subscription } });
}

export async function apiPushUnsubscribe(endpoint: string): Promise<void> {
  await req("/push/unsubscribe", { method: "POST", body: { endpoint } });
}
