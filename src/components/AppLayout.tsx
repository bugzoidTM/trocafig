import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { BottomNav } from "./BottomNav";

export function AppLayout() {
  const { user, ready, onboarded } = useApp();
  const { pathname } = useLocation();

  if (!ready) return null;
  if (!user) return <Navigate to="/entrar" replace />;
  if (!onboarded) return <Navigate to="/onboarding" replace />;

  // a tela de conversa é full-screen (sem a navegação inferior)
  const hideNav = /^\/app\/conversas\/[^/]+$/.test(pathname);

  return (
    <div className={`mx-auto min-h-[100dvh] max-w-md ${hideNav ? "" : "pb-20"}`}>
      <Outlet />
      {!hideNav && <BottomNav />}
    </div>
  );
}
