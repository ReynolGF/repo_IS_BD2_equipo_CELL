/**
 * Región accesible (`aria-live`) donde se renderizan los toasts del `toastStore`. Se monta una sola vez en `main.tsx`, fuera del router.
 */

import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { Button } from "#/shared/components/Button";
import styles from "#/shared/styles/components.module.css";
import type { ToastTone } from "#/shared/types/Toast";
import { useToastStore } from "../state/toastStore";

const toneClass: Record<ToastTone, string | undefined> = {
  success: styles.toastSuccess,
  error: styles.toastError,
  info: undefined,
};

const toneIcon: Record<ToastTone, typeof Info> = {
  success: CheckCircle2,
  error: AlertTriangle,
  info: Info,
};

/**
 * Contenedor global de toasts.
 *
 * Lee `toasts` y `dismiss` del `useToastStore`; muestra icono y tono según `success`, `error` o `info` y usa `role="alert"` para errores.
 */
export function ToastViewport() {
  const toasts = useToastStore((state) => state.toasts);
  const dismiss = useToastStore((state) => state.dismiss);

  return (
    <div
      className={styles.toastRegion}
      aria-live="polite"
      aria-relevant="additions"
    >
      {toasts.map((toast) => {
        const Icon = toneIcon[toast.tone];
        return (
          <div
            key={toast.id}
            className={[styles.toast, toneClass[toast.tone]]
              .filter(Boolean)
              .join(" ")}
            role={toast.tone === "error" ? "alert" : "status"}
          >
            <span className={styles.toastIcon}>
              <Icon size={16} aria-hidden="true" />
            </span>
            <div>
              <p className={styles.toastTitle}>{toast.title}</p>
              {toast.description ? (
                <p className={styles.toastText}>{toast.description}</p>
              ) : null}
            </div>
            <Button
              variant="ghost"
              iconOnly
              size="small"
              className={styles.toastClose}
              onClick={() => dismiss(toast.id)}
              aria-label="Cerrar notificación"
            >
              <X size={15} aria-hidden="true" />
            </Button>
          </div>
        );
      })}
    </div>
  );
}
