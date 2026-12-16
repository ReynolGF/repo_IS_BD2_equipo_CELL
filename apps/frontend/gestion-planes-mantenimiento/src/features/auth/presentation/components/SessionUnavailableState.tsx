/**
 * Pantalla mostrada por `AppShell` cuando no hay usuario en sesión: ofrece iniciar sesión o recargar y limpia el estado privado.
 */

import { useNavigate } from "@tanstack/react-router";
import { LogIn, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { StatusPage } from "#/shared/components/StatusPage";
import { createSupportReference } from "#/shared/utils/createSupportReference";
import { clearPrivateState } from "../utils/clearPrivateState";
import styles from "#/shared/styles/StatusPage.module.css";

/**
 * Estado de sesión no restaurada.
 *
 * @returns Página de estado con referencia de soporte. Efectos secundarios: fija `document.title`; "Iniciar sesión" limpia el estado privado (`clearPrivateState`) y navega a `/login`.
 */
export function SessionUnavailableState() {
  const navigate = useNavigate();
  const [supportRef] = useState(() => createSupportReference("SES"));

  useEffect(() => {
    document.title = "Sesión no disponible · MantenIA";
  }, []);

  const handleLogin = () => {
    clearPrivateState();
    void navigate({ to: "/login" });
  };

  const handleReload = () => {
    window.location.reload();
  };

  return (
    <StatusPage
      code="SES"
      codeCaption="Sesión no disponible"
      badge="Acceso protegido"
      title="Tu sesión ya no está disponible"
      description="La aplicación no pudo restaurar un usuario para esta pestaña. Puede deberse a que la sesión expiró, se cerró desde otra acción, los tokens ya no están en sessionStorage o el perfil guardado está incompleto. Vuelve a iniciar sesión para continuar."
      documentTitle="Sesión no disponible · MantenIA"
      supportRef={supportRef}
      icon={LogIn}
      compactCode
      diagnosticTitle="Perfil no restaurado"
      diagnosticStatus="Usuario no disponible"
      diagnosticAction="Reautenticación requerida"
      actions={
        <>
          <button
            type="button"
            className={styles.primaryAction}
            onClick={handleLogin}
          >
            <LogIn size={16} aria-hidden="true" />
            Iniciar sesión
          </button>
          <button
            type="button"
            className={styles.secondaryAction}
            onClick={handleReload}
          >
            <RefreshCw size={16} aria-hidden="true" />
            Recargar página
          </button>
        </>
      }
    />
  );
}
