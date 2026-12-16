/**
 * Fila de tarjetas de indicadores usada en las páginas de catálogo.
 */

import type { ReactNode } from "react";
import styles from "#/shared/styles/components.module.css";

/**
 * Tonos disponibles para el icono de un indicador de `StatsRow`.
 */
export type StatTone = "primary" | "success" | "warning" | "danger" | "accent";

/**
 * Definición de un indicador: etiqueta, valor, icono y tono opcional.
 */
export interface StatItem {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  tone?: StatTone;
}

const TONE_CLASS: Record<Exclude<StatTone, "primary">, string> = {
  success: styles.statSuccess,
  warning: styles.statWarning,
  danger: styles.statDanger,
  accent: styles.statAccent,
};

interface StatsRowProps {
  items: StatItem[];
  columns?: 3 | 4;
}

/** Fila de indicadores resumen usada en las páginas de catálogo. */
export function StatsRow({ items, columns = 4 }: StatsRowProps) {
  return (
    <div
      className={
        columns === 3
          ? `${styles.statsRow} ${styles.statsRowThree}`
          : styles.statsRow
      }
    >
      {items.map((item) => {
        const toneClass =
          item.tone && item.tone !== "primary"
            ? TONE_CLASS[item.tone]
            : undefined;
        return (
          <div className={styles.stat} key={item.label}>
            <span
              className={[styles.statIcon, toneClass]
                .filter(Boolean)
                .join(" ")}
            >
              {item.icon}
            </span>
            <div>
              <strong>{item.value}</strong>
              <span>{item.label}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
