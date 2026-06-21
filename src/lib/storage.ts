import { User } from "./types";

const USERS_KEY = "trocafig:users";
const SESSION_KEY = "trocafig:session";
const ONBOARD_KEY = "trocafig:onboarded";

export function loadUsers(): User[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    return raw ? (JSON.parse(raw) as User[]) : [];
  } catch {
    return [];
  }
}

export function saveUsers(users: User[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function getSession(): string | null {
  return localStorage.getItem(SESSION_KEY);
}

export function setSession(userId: string | null): void {
  if (userId) localStorage.setItem(SESSION_KEY, userId);
  else localStorage.removeItem(SESSION_KEY);
}

export function isOnboarded(userId: string): boolean {
  try {
    const raw = localStorage.getItem(ONBOARD_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    return !!map[userId];
  } catch {
    return false;
  }
}

export function setOnboarded(userId: string, value: boolean): void {
  const raw = localStorage.getItem(ONBOARD_KEY);
  const map = raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
  map[userId] = value;
  localStorage.setItem(ONBOARD_KEY, JSON.stringify(map));
}
