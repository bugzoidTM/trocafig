import {
  createContext,
  useCallback,
  useContext,
  useState,
  ReactNode,
} from "react";
import { Check, Info } from "lucide-react";

type Toast = { id: number; message: string; tone: "ok" | "info" };

const ToastCtx = createContext<(message: string, tone?: "ok" | "info") => void>(
  () => {}
);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const push = useCallback((message: string, tone: "ok" | "info" = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, tone }]);
    setTimeout(() => {
      setToasts((t) => t.filter((x) => x.id !== id));
    }, 2600);
  }, []);

  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="animate-toast-in flex items-center gap-2 rounded-btn border border-line bg-surface/95 backdrop-blur px-4 py-2.5 text-sm text-title shadow-lg"
          >
            {t.tone === "ok" ? (
              <Check size={15} className="text-lime" strokeWidth={2.2} />
            ) : (
              <Info size={15} className="text-muted" strokeWidth={2} />
            )}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function useToast() {
  return useContext(ToastCtx);
}
