import { Navigate, Outlet } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { BottomNav } from "./BottomNav";

export function AppLayout() {
  const { user, ready, onboarded } = useApp();

  if (!ready) return null;
  if (!user) return <Navigate to="/entrar" replace />;
  if (!onboarded) return <Navigate to="/onboarding" replace />;

  return (
    <div className="mx-auto min-h-[100dvh] max-w-md pb-20">
      <Outlet />
      <BottomNav />
    </div>
  );
}
