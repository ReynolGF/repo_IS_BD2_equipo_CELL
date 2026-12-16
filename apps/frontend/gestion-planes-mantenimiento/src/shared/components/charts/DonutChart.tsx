/**
 * Gráfico de anillo SVG con leyenda y etiqueta central, usado para la distribución de planes por estado en el panel.
 */

import styles from "./charts.module.css";

interface DonutDatum {
  label: string;
  value: number;
  color: string;
}

interface DonutChartProps {
  data: DonutDatum[];
  centerLabel: string;
  ariaLabel: string;
}

/** Dona con leyenda textual; no depende sólo del color para comunicar. */
export function DonutChart({ data, centerLabel, ariaLabel }: DonutChartProps) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const radius = 62;
  const circumference = 2 * Math.PI * radius;
  const lengths = data.map((item) =>
    total > 0 ? (item.value / total) * circumference : 0,
  );
  const segments = data.map((item, index) => ({
    item,
    length: lengths[index] ?? 0,
    dashOffset: -lengths.slice(0, index).reduce((sum, value) => sum + value, 0),
  }));

  return (
    <div className={styles.donutLayout}>
      <div className={styles.donutWrap}>
        <svg
          viewBox="0 0 160 160"
          className={styles.donutSvg}
          role="img"
          aria-label={`${ariaLabel}. Total: ${total}`}
        >
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            strokeWidth="15"
            className={styles.donutTrack}
          />
          {segments.map(({ item, length, dashOffset }) => {
            return (
              <circle
                key={item.label}
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke={item.color}
                strokeWidth="15"
                strokeLinecap="butt"
                strokeDasharray={`${Math.max(length - 3, 0)} ${circumference}`}
                strokeDashoffset={dashOffset}
              >
                <title>{`${item.label}: ${item.value}`}</title>
              </circle>
            );
          })}
        </svg>
        <div className={styles.donutCenter}>
          <span className={styles.donutValue}>{total}</span>
          <span className={styles.donutLabel}>{centerLabel}</span>
        </div>
      </div>
      <ul className={styles.legend}>
        {data.map((item) => (
          <li key={item.label} className={styles.legendRow}>
            <span
              className={styles.legendDot}
              style={{ background: item.color }}
              aria-hidden="true"
            />
            <span>{item.label}</span>
            <span className={styles.legendValue}>{item.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
