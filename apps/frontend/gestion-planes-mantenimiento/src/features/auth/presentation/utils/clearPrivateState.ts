import { queryClient } from "#/main";
import { clearTokens } from "../../infrastructure/LocalStorageTokenStorage";
import { useSessionStore } from "../store/sessionStore";

export function clearPrivateState() {
  clearTokens();
  useSessionStore.getState().clearSession();
  queryClient.clear();
}
