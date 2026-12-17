/**
 * Componente de error de TanStack Router (`errorComponent`): muestra una página controlada sin detalles internos y con una referencia de soporte generada al montar.
 */

import { Link } from "@tanstack/react-router";
import type { ErrorComponentProps } from "@tanstack/react-router";
import { Home, RefreshCw, ShieldAlert } from "lucide-react";
import { useState } from "react";
import { createSupportReference } from "../utils/createSupportReference";
import { StatusPage } from "../components/StatusPage";
import styles from "../styles/StatusPage.module.css";

/**
 * Error de interfaz controlado. No muestra stack traces, respuestas crudas ni
 * mensajes internos; entrega una referencia segura para soporte.
 */
export function ErrorPage({ reset }: ErrorComponentProps) {
  const [supportRef] = useState(() => createSupportReference("ERR"));

  return (
    <StatusPage
      code="ERR"
      codeCaption="Interrupción de interfaz"
      badge="Fallo inesperado"
      title="La operación se interrumpió"
      description="No pudimos completar esta vista. El resto de la aplicación sigue disponible; intenta de nuevo o vuelve al panel para continuar."
      documentTitle="Error inesperado · MantenIA"
      supportRef={supportRef}
      icon={ShieldAlert}
      variant="error"
      compactCode
      diagnosticTitle="Error controlado"
      diagnosticStatus="Contenido aislado"
      diagnosticAction="Reintentar o continuar"
      actions={
        <>
          <button
            type="button"
            className={styles.primaryAction}
            onClick={() => reset()}
          >
            <RefreshCw size={16} aria-hidden="true" />
            Reintentar
          </button>
          <Link to="/" className={styles.secondaryAction}>
            <Home size={16} aria-hidden="true" />
            Volver al panel
          </Link>
        </>
      }
    />
  );
}
