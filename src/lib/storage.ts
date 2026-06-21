// localStorage é usado APENAS para cache leve (token de sessão e flag de
// onboarding). Os dados reais (usuários, coleção, conversas) vivem no banco,
// acessados pela API — ver src/lib/api.ts.

const ONBOARD_KEY = "trocafig:onboarded";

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
  try {
    const raw = localStorage.getItem(ONBOARD_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    map[userId] = value;
    localStorage.setItem(ONBOARD_KEY, JSON.stringify(map));
  } catch {
    /* ignore */
  }
}
