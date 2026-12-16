/**
 * Barra de progreso accesible con valor limitado a 0-100 y tonos de color.
 */

import styles from "#/shared/styles/components.module.css";

interface ProgressBarProps {
  value: number;
  label?: string;
  tone?: "brand" | "success" | "warning" | "danger";
}

const toneStyles: Record<NonNullable<ProgressBarProps["tone"]>, string> = {
  brand: "var(--gradient-brand)",
  success: "var(--success)",
  warning: "var(--warning)",
  danger: "var(--danger)",
};

/**
 * Barra de progreso.
 *
 * @param props - `value` (0-100), `label` accesible y `tone` (`brand`, `success`, `warning`, `danger`).
 * @returns Un `div` con `role="progressbar"` y `aria-valuenow` redondeado.
 */
export function ProgressBar({
  value,
  label,
  tone = "brand",
}: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <div
      className={styles.progressTrack}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      aria-label={label ?? `Progreso: ${Math.round(clamped)}%`}
    >
      <div
        className={styles.progressBar}
        style={{ width: `${clamped}%`, background: toneStyles[tone] }}
      />
    </div>
  );
}
