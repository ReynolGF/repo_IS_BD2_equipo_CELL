import { useNavigate } from "@tanstack/react-router";
import { useCallback, useMemo, useState } from "react";
import { logout as logoutUseCase } from "../..";
import { useSessionStore } from "../store/sessionStore";
import { queryClient } from "#/main";

export function useLogout() {
  const navigate = useNavigate();
  const [isPending, setIsPending] = useState(false);
  const useCase = useMemo(() => logoutUseCase, []);

  const logout = useCallback(async () => {
    setIsPending(true);
    try {
      await useCase.execute();
    } finally {
      useSessionStore.getState().clearSession();
      queryClient.clear();
      setIsPending(false);
      await navigate({ to: "/login" });
    }
  }, [navigate, useCase]);

  return { logout, isPending };
}
