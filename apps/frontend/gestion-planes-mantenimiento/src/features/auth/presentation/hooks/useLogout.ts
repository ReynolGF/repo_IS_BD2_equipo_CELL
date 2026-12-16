import { useNavigate } from "@tanstack/react-router";
import { useCallback, useState } from "react";
import { authUseCases } from "../../composition";
import { clearPrivateState } from "../utils/clearPrivateState";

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
