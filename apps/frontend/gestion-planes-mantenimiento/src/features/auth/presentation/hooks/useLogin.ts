import { useMutation } from "@tanstack/react-query";
import type { LoginRequestDto } from "../../application/dto/LoginRequestDto";
import { authUseCases } from "../../composition";
import { useSessionStore } from "../store/sessionStore";

export function useLogin() {
  const setSession = useSessionStore((state) => state.setSession);

  return useMutation({
    mutationFn: (request: LoginRequestDto) => authUseCases.login(request),
    onSuccess: (session) => setSession(session),
  });
}
