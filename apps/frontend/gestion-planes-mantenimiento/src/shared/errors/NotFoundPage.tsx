/**
 * Componente 404 global (`notFoundComponent`) que muestra la ruta intentada y acciones para volver al panel o atrás.
 */

import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowLeft, Home, MapPinOff } from "lucide-react";
import { StatusPage } from "../components/StatusPage";
import styles from "../styles/StatusPage.module.css";

/**
 * 404 global. Muestra la ruta intentada sin revelar información del servidor.
 */
export function NotFoundPage() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });

  const goBack = () => {
    if (window.history.length > 1) {
      window.history.back();
      return;
    }
    window.location.assign("/");
  };

  return (
    <StatusPage
      code="404"
      codeCaption="Página no encontrada"
      badge="Error 404"
      title="La ruta no existe"
      description="La dirección que intentaste abrir no está disponible o fue movida. Puedes volver al panel de operación y continuar desde una sección válida."
      documentTitle="404 · MantenIA"
      path={pathname}
      icon={MapPinOff}
      diagnosticTitle="Ruta fuera de operación"
      diagnosticStatus="No reconocida"
      diagnosticAction="Volver al panel"
      actions={
        <>
          <Link to="/" className={styles.primaryAction}>
            <Home size={16} aria-hidden="true" />
            Volver al panel
          </Link>
          <button
            type="button"
            className={styles.secondaryAction}
            onClick={goBack}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Volver atrás
          </button>
        </>
      }
    />
  );
}
