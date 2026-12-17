/**
 * Cabecera estándar de página con etiqueta superior (eyebrow), título, descripción y acciones.
 */

import type { ReactNode } from "react";
import styles from "#/shared/styles/components.module.css";

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}

/**
 * Cabecera de página.
 *
 * @param props - `eyebrow`, `title`, `description` y `actions`.
 * @returns Un `<header>` con el título `h1` y el bloque de acciones.
 */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: PageHeaderProps) {
  return (
    <header className={styles.pageHeader}>
      <div className={styles.pageHeading}>
        {eyebrow ? (
          <span className={styles.eyebrow}>
            <span className={styles.eyebrowDot} aria-hidden="true" />
            {eyebrow}
          </span>
        ) : null}
        <h1 className={styles.pageTitle}>{title}</h1>
        {description ? (
          <p className={styles.pageDescription}>{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div className={styles.pageActions}>
          {actions}
        </div>
      ) : null}
    </header>
  );
}
