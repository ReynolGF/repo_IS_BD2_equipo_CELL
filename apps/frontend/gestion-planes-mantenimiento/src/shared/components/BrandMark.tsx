/**
 * Logotipo textual y gráfico de MantenIA usado en login, shell y páginas de estado.
 */

import { Activity, Hexagon } from "lucide-react";
import styles from "../styles/BrandMark.module.css";

interface BrandMarkProps {
  compact?: boolean;
}

/**
 * Función de la marca de la aplicación (`BrandMark`).
 */
export function BrandMark({ compact = false }: BrandMarkProps) {
  return (
    <div className={styles.brand} aria-label="MantenIA">
      <span className={styles.mark} aria-hidden="true">
        <Hexagon size={34} strokeWidth={1.6} className={styles.hex} />
        <Activity size={17} strokeWidth={2.3} className={styles.pulse} />
      </span>
      {compact ? null : (
        <span className={styles.text}>
          <strong>MantenIA</strong>
          <small>Planes industriales</small>
        </span>
      )}
    </div>
  );
}
