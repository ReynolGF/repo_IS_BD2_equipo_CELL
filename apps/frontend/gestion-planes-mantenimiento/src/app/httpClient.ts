/**
 * Composición del cliente HTTP: instancia única de `HttpClient` conectada al almacenamiento de tokens en `sessionStorage`.
 */

import {
  sessionStorageTokenStorage,
} from "#/shared/infrastructure/sessionStorageTokenStorage";
import { HttpClient } from "#/shared/http/httpClient";

/** Cliente HTTP configurado con el almacenamiento de tokens de la aplicación. */
export const httpClient = new HttpClient({
  tokenStorage: sessionStorageTokenStorage,
});
