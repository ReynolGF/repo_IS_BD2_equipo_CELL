/**
 * Etiqueta visual reutilizable con tonos semánticos (`BadgeTone`) usada por todos los badges de dominio y estados.
 */

import type { ReactNode } from "react";
import type { BadgeTone } from "#/shared/types/ui";
import styles from "#/shared/styles/components.module.css";

const toneClass: Record<BadgeTone, string> = {
  neutral: styles["tone-neutral"],
  info: styles["tone-info"],
  success: styles["tone-success"],
  warning: styles["tone-warning"],
  danger: styles["tone-danger"],
  primary: styles["tone-primary"],
  accent: styles["tone-accent"],
};

interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
  dot?: boolean;
  className?: string;
}

/**
 * Etiqueta de estado o categoría.
 *
 * @param props - `children`, `tone` (tono visual, por defecto `neutral`), `dot` (punto indicador) y `className`.
 * @returns Un `<span>` con las clases del tono seleccionado.
 */
export function Badge({
  children,
  tone = "neutral",
  dot,
  className,
}: BadgeProps) {
  return (
    <span
      className={[styles.badge, toneClass[tone], className]
        .filter(Boolean)
        .join(" ")}
    >
      {dot ? <span className={styles.badgeDot} aria-hidden="true" /> : null}
      {children}
    </span>
  );
}
