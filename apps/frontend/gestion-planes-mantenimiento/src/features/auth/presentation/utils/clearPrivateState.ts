import { queryClient } from "#/app/queryClient";
import {
  sessionStorageTokenStorage,
} from "#/shared/infrastructure/sessionStorageTokenStorage";
import { useSessionStore } from "../store/sessionStore";

export function clearPrivateState() {
  sessionStorageTokenStorage.clearTokens();
  useSessionStore.getState().clearSession();
  queryClient.clear();
}
