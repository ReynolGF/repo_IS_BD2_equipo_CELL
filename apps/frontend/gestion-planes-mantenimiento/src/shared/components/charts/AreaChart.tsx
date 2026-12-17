/**
 * Gráfico de área SVG con ejes y resumen accesible para las series históricas y en vivo del panel y de sensores.
 */

import { useId } from "react";
import styles from "./charts.module.css";

interface ChartPoint {
  label: string;
  value: number;
}

interface AreaChartProps {
  data: ChartPoint[];
  ariaLabel: string;
  suffix?: string;
  color?: string;
  height?: number;
}

const WIDTH = 640;
const HEIGHT = 240;
const PADDING = { left: 42, right: 14, top: 18, bottom: 32 };

function buildPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0]?.x} ${points[0]?.y}`;
  let path = `M ${points[0]?.x} ${points[0]?.y}`;
  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1];
    const current = points[index];
    if (!previous || !current) continue;
    const midX = (previous.x + current.x) / 2;
    path += ` C ${midX} ${previous.y}, ${midX} ${current.y}, ${current.x} ${current.y}`;
  }
  return path;
}

/** Gráfico de área con etiqueta accesible descriptiva. */
export function AreaChart({
  data,
  ariaLabel,
  suffix = "",
  color = "var(--primary)",
  height = 240,
}: AreaChartProps) {
  const gradientId = useId().replace(/:/g, "");
  if (data.length === 0) {
    return (
      <div className={styles.emptyChart}>
        Sin datos para el período seleccionado.
      </div>
    );
  }

  const plotWidth = WIDTH - PADDING.left - PADDING.right;
  const plotHeight = HEIGHT - PADDING.top - PADDING.bottom;
  const rawMax = Math.max(...data.map((point) => point.value), 1);
  const maxValue = Math.max(1, Math.ceil(rawMax * 1.18));
  const coordinates = data.map((point, index) => ({
    x: PADDING.left + (index / Math.max(data.length - 1, 1)) * plotWidth,
    y: PADDING.top + plotHeight - (point.value / maxValue) * plotHeight,
  }));

  const linePath = buildPath(coordinates);
  const last = coordinates[coordinates.length - 1];
  const first = coordinates[0];
  const areaPath = `${linePath} L ${last?.x} ${PADDING.top + plotHeight} L ${first?.x} ${
    PADDING.top + plotHeight
  } Z`;
  const step = Math.ceil(data.length / 6);

  return (
    <div className={styles.chart}>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={ariaLabel}
        className={styles.svg}
        style={{ maxHeight: height }}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3].map((line) => {
          const y = PADDING.top + (line / 3) * plotHeight;
          const value = maxValue - (line / 3) * maxValue;
          return (
            <g key={line}>
              <line
                x1={PADDING.left}
                x2={WIDTH - PADDING.right}
                y1={y}
                y2={y}
                className={styles.gridLine}
              />
              <text
                x={PADDING.left - 8}
                y={y + 3}
                textAnchor="end"
                className={styles.axisLabel}
              >
                {Math.round(value)}
                {suffix}
              </text>
            </g>
          );
        })}
        <path d={areaPath} fill={`url(#${gradientId})`} />
        <path
          d={linePath}
          fill="none"
          stroke={color}
          strokeWidth="2.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {data.map((point, index) =>
          index % step === 0 || index === data.length - 1 ? (
            <text
              key={`${point.label}-${index}`}
              x={coordinates[index]?.x}
              y={HEIGHT - 8}
              textAnchor="middle"
              className={styles.axisLabel}
            >
              {point.label}
            </text>
          ) : null,
        )}
      </svg>
    </div>
  );
}
