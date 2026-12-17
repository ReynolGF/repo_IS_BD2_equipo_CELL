/**
 * Configuración global de TanStack Query. Define la instancia única `queryClient` usada por el árbol de React y por `composition.ts`/`clearPrivateState`.
 */

import { QueryClient } from "@tanstack/react-query";

/**
 * Instancia única de `QueryClient`.
 *
 * Política por defecto: consultas con `staleTime` de 30 s, `gcTime` de 5 min, un reintento y recarga automática al recuperar el foco o la conexión; mutaciones sin reintentos. Se comparte entre el `QueryClientProvider` de `main.tsx` y los servicios que invalidan caché.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      retry: 1,
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
    },
    mutations: {
      retry: 0,
    },
  },
});
