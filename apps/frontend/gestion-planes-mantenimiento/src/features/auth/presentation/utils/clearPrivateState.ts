/**
 * Limpieza coordinada del estado privado de la sesión: token, store de sesión y caché de TanStack Query.
 */

import { queryClient } from "#/app/queryClient";
import {
  sessionStorageTokenStorage,
} from "#/shared/infrastructure/sessionStorageTokenStorage";
import { useSessionStore } from "../store/sessionStore";

/**
 * Elimina el token de `sessionStorage`, limpia `useSessionStore` y vacía la caché global de consultas (`queryClient.clear()`).
 *
 * Se usa en logout, expiración de sesión, 401 global y en `SessionUnavailableState`.
 */
export function clearPrivateState() {
  sessionStorageTokenStorage.clearTokens();
  useSessionStore.getState().clearSession();
  queryClient.clear();
}
