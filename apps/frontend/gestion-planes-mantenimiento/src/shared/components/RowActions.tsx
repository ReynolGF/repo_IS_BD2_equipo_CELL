/**
 * Contenedor y botón de acciones compactas para filas y tarjetas; detienen la propagación del clic para no activar la navegación de la fila.
 */

import type { ButtonHTMLAttributes, ReactNode } from "react";
import styles from "#/shared/styles/components.module.css";

interface RowActionsProps {
  children: ReactNode;
  className?: string;
}

/** Contenedor de acciones compactas que evita propagar el clic a la fila/tarjeta. */
export function RowActions({ children, className }: RowActionsProps) {
  return (
    <div
      className={[styles.rowActions, className].filter(Boolean).join(" ")}
      onClick={(event) => event.stopPropagation()}
    >
      {children}
    </div>
  );
}

interface RowActionButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  label: string;
  icon: ReactNode;
  tone?: "default" | "danger";
}

/** Botón de acción minimalista (solo icono) para filas y tarjetas. */
export function RowActionButton({
  label,
  icon,
  tone = "default",
  className,
  onClick,
  type = "button",
  ...props
}: RowActionButtonProps) {
  const classes = [
    styles.rowAction,
    tone === "danger" ? styles.rowActionDanger : undefined,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      {...props}
      type={type}
      className={classes}
      aria-label={label}
      title={label}
      data-row-action
      onClick={(event) => {
        event.stopPropagation();
        onClick?.(event);
      }}
    >
      {icon}
    </button>
  );
}
