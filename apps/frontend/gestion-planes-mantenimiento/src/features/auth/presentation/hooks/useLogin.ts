/**
 * Hook de mutación para iniciar sesión; al tener éxito guarda la sesión en `sessionStore`.
 */

import { useMutation } from "@tanstack/react-query";
import type { LoginRequestDto } from "../../application/dto/LoginRequestDto";
import { authUseCases } from "../../composition";
import { useSessionStore } from "../store/sessionStore";

/**
 * Mutación de login basada en `useMutation` y `authUseCases.login`.
 *
 * @returns Resultado de mutación de TanStack Query (`mutate`, `mutateAsync`, `isPending`, `error`, etc.). En `onSuccess` llama a `setSession(session)` en `useSessionStore`.
 */
export function useLogin() {
  const setSession = useSessionStore((state) => state.setSession);

  return useMutation({
    mutationFn: (request: LoginRequestDto) => authUseCases.login(request),
    onSuccess: (session) => setSession(session),
  });
}
