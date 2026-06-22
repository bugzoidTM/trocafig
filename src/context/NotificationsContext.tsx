import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import { useApp } from "./AppContext";
import {
  apiMatchesSeen,
  apiNotificationsSummary,
  NotificationsSummary,
} from "../lib/api";
import { ensurePushSubscribed } from "../lib/push";

type NotifCtx = {
  unreadMessages: number;
  newMatches: number;
  refresh: () => void;
  markMatchesSeen: () => void;
};

const empty: NotificationsSummary = {
  unreadMessages: 0,
  newMatches: 0,
  pushEnabled: false,
};

const Ctx = createContext<NotifCtx>({
  unreadMessages: 0,
  newMatches: 0,
  refresh: () => {},
  markMatchesSeen: () => {},
});

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { user } = useApp();
  const userId = user?.id;
  const [summary, setSummary] = useState<NotificationsSummary>(empty);

  const refresh = useCallback(() => {
    if (!userId) return;
    apiNotificationsSummary()
      .then(setSummary)
      .catch(() => {});
  }, [userId]);

  useEffect(() => {
    if (!userId) {
      setSummary(empty);
      return;
    }
    refresh();
    // se já houver permissão, garante a assinatura de push
    ensurePushSubscribed();
    const t = setInterval(refresh, 20000); // caixa de correio: polling leve
    const onVis = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [userId, refresh]);

  const markMatchesSeen = useCallback(() => {
    if (!userId) return;
    setSummary((s) => ({ ...s, newMatches: 0 }));
    apiMatchesSeen().catch(() => {});
  }, [userId]);

  return (
    <Ctx.Provider
      value={{
        unreadMessages: summary.unreadMessages,
        newMatches: summary.newMatches,
        refresh,
        markMatchesSeen,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useNotifications(): NotifCtx {
  return useContext(Ctx);
}
