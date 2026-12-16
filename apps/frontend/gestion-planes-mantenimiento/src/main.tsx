/**
 * Punto de entrada del frontend: crea la raíz de React sobre `#app`, monta `QueryClientProvider` con el `queryClient` global, `RouterProvider` con el router de TanStack y `ToastViewport` fuera del router.
 */

import ReactDOM from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { getRouter } from "./router";
import { queryClient } from "./app/queryClient";
import { ToastViewport } from "./app/layout/ToastViewport";

const router = getRouter();
const rootElement = document.getElementById("app")!;

if (!rootElement.innerHTML) {
  ReactDOM.createRoot(rootElement).render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <ToastViewport />
    </QueryClientProvider>,
  );
}
