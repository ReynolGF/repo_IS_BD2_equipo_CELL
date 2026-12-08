import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
} from "../../infrastructure/LocalStorageTokenStorage";
import type { Session } from "../../domain/models/Session";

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
    },
  ),
);

export function getActiveSession(): Session | null {
  const session = useSessionStore.getState().session;
  if (!session || !getAccessToken() || !getRefreshToken()) {
    if (session) {
      clearTokens();
      useSessionStore.getState().clearSession();
    }
    return null;
  }
  if (new Date(session.expiresAt).getTime() <= Date.now()) {
    clearTokens();
    useSessionStore.getState().clearSession();
    return null;
  }
  return session;
}
