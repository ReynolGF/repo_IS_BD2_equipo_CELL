/**
 * Hook de cierre de sesión: ejecuta el logout, limpia el estado privado (token, sesión y caché de consultas) y navega a `/login`.
 */

import { useNavigate } from "@tanstack/react-router";
import { useCallback, useState } from "react";
import { authUseCases } from "../../composition";
import { clearPrivateState } from "../utils/clearPrivateState";

/**
 * Cierre de sesión controlado.
 *
 * @returns `{ logout, isPending }`. `logout` ejecuta `authUseCases.logout()`, y en `finally` limpia el estado privado (`clearPrivateState`), actualiza `isPending` y navega a `/login`.
 */
export function useLogout() {
  const navigate = useNavigate();
  const [isPending, setIsPending] = useState(false);

  const logout = useCallback(async () => {
    setIsPending(true);
    try {
      await authUseCases.logout();
    } finally {
      clearPrivateState();
      setIsPending(false);
      await navigate({ to: "/login" });
    }
  }, [navigate]);

  return { logout, isPending };
}
