import { useMutation } from "@tanstack/react-query";
import { useMemo } from "react";
import type { LoginRequestDto } from "../../application/dto/LoginRequestDto";
import { login } from "../..";
import { useSessionStore } from "../store/sessionStore";

export function useLogin() {
  const setSession = useSessionStore((state) => state.setSession);
  const useCase = useMemo(() => login, []);

  return useMutation({
    mutationFn: (request: LoginRequestDto) => useCase.execute(request),
    onSuccess: (session) => setSession(session),
  });
}
