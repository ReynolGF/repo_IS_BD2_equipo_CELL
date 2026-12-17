/**
 * Store Zustand de la sesión, persistido en `sessionStorage` bajo `mantenia.session` y validado con Zod al rehidratar.
 */

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import {
  sessionStorageTokenStorage,
} from "#/shared/infrastructure/sessionStorageTokenStorage";
import type { Session } from "../../domain/models/Session";
import { sessionSchema } from "../../domain/schemas/session.schema";

interface SessionState {
  session: Session | null;
  setSession: (session: Session) => void;
  clearSession: () => void;
}

/**
 * Store de sesión (`session`, `setSession`, `clearSession`).
 *
 * Usa el middleware `persist` con `sessionStorage`; `partialize` guarda solo `session` y `merge` valida el dato persistido con `sessionSchema` (si es inválido deja `null`).
 */
export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      session: null,
      setSession: (session) => set({ session }),
      clearSession: () => set({ session: null }),
    }),
    {
      name: "mantenia.session",
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state) => ({ session: state.session }),
      merge: (persistedState, currentState) => {
        const candidate = (persistedState as { session?: unknown } | undefined)
          ?.session;
        const parsed = sessionSchema.safeParse(candidate);
        return {
          ...currentState,
          session: parsed.success ? parsed.data : null,
        };
      },
    },
  ),
);

/**
 * Devuelve la sesión activa solo si es válida y no ha expirado.
 *
 * Comprueba `sessionSchema`, la existencia del token en `sessionStorageTokenStorage` y que `expiresAt` sea futuro. Si algo falla, limpia el token y la sesión almacenados (efecto secundario) y devuelve `null`. La usan los `beforeLoad` de `/_authenticated` y `/login`.
 */
export function getActiveSession(): Session | null {
  const stored = useSessionStore.getState().session;
  const token = sessionStorageTokenStorage.getAccessToken();
  const parsed = sessionSchema.safeParse(stored);
  const expiresAt = parsed.success
    ? new Date(parsed.data.expiresAt).getTime()
    : Number.NaN;

  if (
    !parsed.success ||
    !token ||
    !Number.isFinite(expiresAt) ||
    expiresAt <= Date.now()
  ) {
    if (stored || token) {
      sessionStorageTokenStorage.clearTokens();
      useSessionStore.getState().clearSession();
    }
    return null;
  }
  return parsed.data;
}
