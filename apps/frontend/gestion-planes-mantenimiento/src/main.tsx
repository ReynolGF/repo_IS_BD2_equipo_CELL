/**
 * Punto de entrada del frontend: crea la raíz de React sobre `#app`, monta `QueryClientProvider` con el `queryClient` global, `RouterProvider` con el router de TanStack y `ToastViewport` fuera del router. También activa la sincronización de caché entre pestañas del mismo navegador.
 */

import ReactDOM from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { getRouter } from "./router";
import { queryClient } from "./app/queryClient";
import { ToastViewport } from "./app/layout/ToastViewport";
import { listenForCrossTabInvalidation } from "./shared/query/crossTabSync";

const router = getRouter();
const rootElement = document.getElementById("app")!;

// Las mutaciones de una pestaña avisan por BroadcastChannel y aquí se invalidan las consultas.
listenForCrossTabInvalidation(queryClient);

if (!rootElement.innerHTML) {
  ReactDOM.createRoot(rootElement).render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <ToastViewport />
    </QueryClientProvider>,
  );
}
