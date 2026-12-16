/**
 * Gráfico de pastel SVG accesible con porcentajes dentro del gráfico y leyenda textual.
 */

import { PIE_TONE_COLORS } from "./chartTheme";
import type { ReportPieDatum } from "./chartTypes";
import styles from "../../styles/report-charts.module.css";

interface ReportPieChartProps {
  data: ReportPieDatum[];
  ariaLabel: string;
  size?: number;
  showLegend?: boolean;
}

function point(
  cx: number,
  cy: number,
  radius: number,
  angle: number,
): { x: number; y: number } {
  const radians = ((angle - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(radians),
    y: cy + radius * Math.sin(radians),
  };
}

function slicePath(start: number, end: number): string {
  const center = 100;
  const radius = 84;
  const from = point(center, center, radius, start);
  const to = point(center, center, radius, end);
  const large = end - start > 180 ? 1 : 0;
  return `M ${center} ${center} L ${from.x.toFixed(2)} ${from.y.toFixed(2)} A ${radius} ${radius} 0 ${large} 1 ${to.x.toFixed(2)} ${to.y.toFixed(2)} Z`;
}

function share(value: number, total: number): number {
  return total > 0 ? Math.round((value / total) * 100) : 0;
}

/**
 * Pastel accesible con porcentajes dentro del gráfico y leyenda textual.
 * Se usa en las tarjetas de desempeño por plan.
 */
export function ReportPieChart({
  data,
  ariaLabel,
  size = 168,
  showLegend = true,
}: ReportPieChartProps) {
  const total = data.reduce((sum, item) => sum + Math.max(0, item.value), 0);
  const positive = data.filter((item) => item.value > 0);
  const segments = positive
    .reduce<{
      acc: Array<{
        item: ReportPieDatum;
        startAngle: number;
        endAngle: number;
        percentage: number;
        labelPoint: { x: number; y: number };
      }>;
      consumed: number;
    }>(
      (state, item) => {
        const startAngle = (state.consumed / total) * 360;
        const consumed = state.consumed + item.value;
        const endAngle = (consumed / total) * 360;
        const percentage = share(item.value, total);
        const labelPoint = point(100, 100, 54, (startAngle + endAngle) / 2);
        return {
          acc: [
            ...state.acc,
            { item, startAngle, endAngle, percentage, labelPoint },
          ],
          consumed,
        };
      },
      { acc: [], consumed: 0 },
    )
    .acc;
  const summary = data
    .map((item) => `${item.label} ${share(item.value, total)}%`)
    .join(", ");

  return (
    <figure className={styles.pieChart} style={{ width: size }}>
      <svg
        className={styles.pieSvg}
        viewBox="0 0 200 200"
        role="img"
        aria-label={`${ariaLabel}: ${summary}`}
      >
        {total === 0 || positive.length === 0 ? (
          <circle className={styles.pieEmpty} cx="100" cy="100" r="84" />
        ) : positive.length === 1 ? (
          <circle
            cx="100"
            cy="100"
            r="84"
            style={{ fill: PIE_TONE_COLORS[positive[0].tone] }}
          />
        ) : (
          segments.map(({ item, startAngle, endAngle, percentage, labelPoint }) => (
            <g key={item.label}>
              <path
                d={slicePath(startAngle, endAngle)}
                style={{ fill: PIE_TONE_COLORS[item.tone] }}
              >
                <title>{`${item.label}: ${percentage}%`}</title>
              </path>
              {percentage >= 8 ? (
                <text
                  className={styles.pieSliceLabel}
                  x={labelPoint.x}
                  y={labelPoint.y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                >
                  {percentage}%
                </text>
              ) : null}
            </g>
          ))
        )}
      </svg>

      {showLegend ? (
        <figcaption className={styles.pieLegend}>
          {data.map((item) => (
            <span key={item.label}>
              <i
                className={styles.legendDot}
                style={{ background: PIE_TONE_COLORS[item.tone] }}
                aria-hidden="true"
              />
              {item.label}
              <strong>{share(item.value, total)}%</strong>
            </span>
          ))}
        </figcaption>
      ) : null}
    </figure>
  );
}
