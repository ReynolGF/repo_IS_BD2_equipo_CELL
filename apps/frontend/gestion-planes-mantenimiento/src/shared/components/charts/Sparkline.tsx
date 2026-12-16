/**
 * Minigráfico SVG de una serie de valores para mostrar tendencias recientes dentro de filas de estado.
 */

import styles from "./charts.module.css";

interface SparklineProps {
  values: number[];
  color?: string;
  label: string;
  width?: number;
  height?: number;
}

/**
 * Línea de tendencia compacta.
 *
 * @param props - `values`, `label` accesible y `color`.
 * @returns `null` si no hay valores; en caso contrario un `<svg role="img">` normalizado al rango de la serie.
 */
export function Sparkline({
  values,
  color = "var(--primary)",
  label,
  width = 104,
  height = 32,
}: SparklineProps) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const points = values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * width;
      const y = height - 3 - ((value - min) / range) * (height - 6);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      className={styles.sparkline}
      role="img"
      aria-label={label}
    >
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
