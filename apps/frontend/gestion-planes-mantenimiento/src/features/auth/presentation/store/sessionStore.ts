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
