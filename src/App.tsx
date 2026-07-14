import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppProvider } from "./context/AppContext";
import { NotificationsProvider } from "./context/NotificationsContext";
import { ToastProvider } from "./components/ui/Toast";
import { AppLayout } from "./components/AppLayout";
import { UpdateBanner } from "./components/UpdateBanner";
import { Landing } from "./pages/Landing";
import { Collection, CollectionsHub } from "./pages/Collection";
import { Auth } from "./pages/Auth";
import { Invite } from "./pages/Invite";
import { Onboarding } from "./pages/Onboarding";
import { Album } from "./pages/Album";
import { Matches } from "./pages/Matches";
import { MatchDetail } from "./pages/MatchDetail";
import { Conversations } from "./pages/Conversations";
import { Conversation } from "./pages/Conversation";
import { Profile } from "./pages/Profile";
import { Settings } from "./pages/Settings";

export function App() {
  return (
    <AppProvider>
      <ToastProvider>
        <BrowserRouter>
          <NotificationsProvider>
          <Routes>
            <Route path="/" element={<Landing />} />
            {/* fallback do HTML estático de /colecoes/ — ver src/pages/Collection.tsx */}
            <Route path="/colecoes" element={<CollectionsHub />} />
            <Route path="/colecoes/:slug" element={<Collection />} />
            <Route path="/entrar" element={<Auth />} />
            <Route path="/convite/:userId" element={<Invite />} />
            <Route path="/onboarding" element={<Onboarding />} />
            <Route path="/app" element={<AppLayout />}>
              <Route index element={<Navigate to="album" replace />} />
              <Route path="album" element={<Album />} />
              <Route path="matches" element={<Matches />} />
              <Route path="matches/:id" element={<MatchDetail />} />
              <Route path="conversas" element={<Conversations />} />
              <Route path="conversas/:id" element={<Conversation />} />
              <Route path="perfil" element={<Profile />} />
              <Route path="ajustes" element={<Settings />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <UpdateBanner />
          </NotificationsProvider>
        </BrowserRouter>
      </ToastProvider>
    </AppProvider>
  );
}
