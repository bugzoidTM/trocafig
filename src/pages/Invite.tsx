import { useEffect } from "react";
import { Navigate, useParams } from "react-router-dom";

const INVITED_BY_KEY = "trocafig:invitedBy";

// Rota /convite/:userId — guarda quem convidou e leva ao cadastro.
export function Invite() {
  const { userId } = useParams();
  useEffect(() => {
    if (userId) {
      try {
        localStorage.setItem(INVITED_BY_KEY, userId);
      } catch {
        /* ignore */
      }
    }
  }, [userId]);
  return <Navigate to="/entrar?modo=cadastro" replace />;
}
