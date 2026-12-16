/**
 * Reporte visual por línea: cumplimiento global, correlación de Pearson, cumplimiento por criticidad (bullet chart) y tipo de tarea, top 10 de incumplimiento y brecha de reinspección frente al promedio del turno.
 */

import { CRITICALITY_LABELS, TASK_TYPE_LABELS } from "#/shared/types/domain";
import type {
  LineReinspectionBullet,
  LineReinspectionSection,
  ReinspectionGapRow,
  ReinspectionTaskRow,
} from "../../../domain/entities/reports";
import { CRITICALITY_COLORS, TASK_TYPE_COLORS } from "./chartTheme";
import styles from "../../styles/report-charts.module.css";

interface ReinspectionReportProps {
  lines: LineReinspectionSection[];
}

/**
 * Reporte por línea con cumplimiento, tareas críticas y brecha de
 * reinspección frente al promedio del turno.
 */
export function ReinspectionReport({ lines }: ReinspectionReportProps) {
  if (lines.length === 0) {
    return (
      <p className={styles.chartEmpty}>
        No hay líneas de producción para los filtros seleccionados.
      </p>
    );
  }

  return (
    <div className={styles.reinspectionReport}>
      {lines.map((line) => (
        <LineReinspectionCard key={line.lineId} line={line} />
      ))}
    </div>
  );
}

function LineReinspectionCard({ line }: { line: LineReinspectionSection }) {
  return (
    <article className={styles.lineInsightCard}>
      <header className={styles.lineInsightHead}>
        <div>
          <span className={styles.lineInsightEyebrow}>Línea de producción</span>
          <h3>{line.lineName}</h3>
        </div>
        <div className={styles.lineInsightSummary}>
          <strong>{line.rate}%</strong>
          <span>
            {line.completed}/{line.total} intervenciones cumplidas
          </span>
        </div>
      </header>

      {line.correlation ? (
        <p className={styles.lineInsightCorrelation}>
          Correlación criticidad–cumplimiento:{" "}
          <strong>
            {line.correlation.coefficient !== null
              ? line.correlation.coefficient.toFixed(3)
              : "sin dato"}
          </strong>{" "}
          ({line.correlation.interpretation}) ·{" "}
          {line.correlation.interventions} intervenciones
        </p>
      ) : null}

      <div className={styles.lineInsightGrid}>
        <section className={styles.insightBlock}>
          <div className={styles.insightBlockHead}>
            <h4>Cumplimiento por criticidad</h4>
            <span className={styles.insightLegend}>
              <i className={styles.bulletTargetLegend} aria-hidden="true" />
              Meta 100%
            </span>
          </div>
          <BulletChart bullets={line.bullets} />
        </section>

        <section className={styles.insightBlock}>
          <div className={styles.insightBlockHead}>
            <h4>Cumplimiento por tipo de tarea</h4>
          </div>
          {line.taskTypes.length > 0 ? (
            <div className={styles.typeBars}>
              {line.taskTypes.map((item) => (
                <div className={styles.typeBarRow} key={item.type}>
                  <span className={styles.typeBarLabel}>
                    {TASK_TYPE_LABELS[item.type]}
                  </span>
                  <div className={styles.typeBarTrack}>
                    <span
                      className={styles.typeBarFill}
                      style={{
                        width: `${item.rate}%`,
                        background: TASK_TYPE_COLORS[item.type],
                      }}
                    />
                  </div>
                  <strong>{item.rate}%</strong>
                  <small>
                    {item.completed}/{item.total}
                  </small>
                </div>
              ))}
            </div>
          ) : (
            <p className={styles.chartEmpty}>
              Sin intervenciones por tipo de tarea en el período.
            </p>
          )}
        </section>
      </div>

      <section className={styles.insightBlock}>
        <div className={styles.insightBlockHead}>
          <h4>Tareas con mayor tasa de incumplimiento</h4>
          <span className={styles.insightNote}>Ordenadas de mayor a menor</span>
        </div>
        {line.tasks.length > 0 ? (
          <TaskTable tasks={line.tasks} lineName={line.lineName} />
        ) : (
          <p className={styles.chartEmpty}>
            No hay tareas planificadas para esta línea.
          </p>
        )}
      </section>

      <section className={styles.insightBlock}>
        <div className={styles.insightBlockHead}>
          <h4>Brecha de reinspección por turno</h4>
          <span className={styles.gapLegend}>
            <em>
              <i
                className={`${styles.gapLegendDot} ${styles.gapLegendDotFilled}`}
                aria-hidden="true"
              />
              Operario con reinspección
            </em>
            <em>
              <i
                className={`${styles.gapLegendDot} ${styles.gapLegendDotEmpty}`}
                aria-hidden="true"
              />
              Promedio del turno
            </em>
          </span>
        </div>
        {line.gaps.length > 0 ? (
          <div className={styles.gapList}>
            {line.gaps.map((gap) => (
              <GapRow key={gap.operatorId} gap={gap} />
            ))}
          </div>
        ) : (
          <p className={styles.chartEmpty}>
            Esta línea no registra reinspecciones solicitadas.
          </p>
        )}
      </section>
    </article>
  );
}

function BulletChart({
  bullets,
}: {
  bullets: LineReinspectionBullet[];
}) {
  return (
    <div className={styles.bulletChart}>
      {bullets.map((bullet) => (
        <div className={styles.bulletRow} key={bullet.criticality}>
          <span className={styles.bulletLabel}>
            <i
              className={styles.severityDot}
              style={{ background: CRITICALITY_COLORS[bullet.criticality] }}
              aria-hidden="true"
            />
            {CRITICALITY_LABELS[bullet.criticality]}
          </span>
          <div
            className={styles.bulletTrack}
            role="img"
            aria-label={`Cumplimiento de criticidad ${CRITICALITY_LABELS[bullet.criticality]}: ${bullet.rate}%`}
          >
            <span
              className={styles.bulletFill}
              style={{
                width: `${bullet.rate}%`,
                background: CRITICALITY_COLORS[bullet.criticality],
              }}
            />
            <span className={styles.bulletTarget} aria-hidden="true" />
          </div>
          <strong className={styles.bulletValue}>{bullet.rate}%</strong>
          <small className={styles.bulletMeta}>
            {bullet.completed}/{bullet.total}
          </small>
        </div>
      ))}
    </div>
  );
}

function TaskTable({
  tasks,
  lineName,
}: {
  tasks: ReinspectionTaskRow[];
  lineName: string;
}) {
  return (
    <div className={styles.reinspectionTableWrap}>
      <table className={styles.reinspectionTable}>
        <caption className="sr-only">
          Tareas con mayor tasa de incumplimiento de la línea {lineName}
        </caption>
        <thead>
          <tr>
            <th>Tarea</th>
            <th>Línea</th>
            <th>Criticidad</th>
            <th>Tipo</th>
            <th>Técnico creador</th>
            <th>Intervenciones</th>
            <th>Cumplidas</th>
            <th>Incumplimiento</th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => (
            <tr key={task.taskId}>
              <td>
                <strong>{task.title}</strong>
                <small className={styles.cellHint}>{task.system}</small>
              </td>
              <td>{task.lineName}</td>
              <td>
                <span className={styles.criticalityCell}>
                  <i
                    className={styles.severityDot}
                    style={{ background: CRITICALITY_COLORS[task.criticality] }}
                    aria-hidden="true"
                  />
                  {CRITICALITY_LABELS[task.criticality]}
                </span>
              </td>
              <td>{TASK_TYPE_LABELS[task.type]}</td>
              <td>{task.authorName}</td>
              <td>{task.assigned}</td>
              <td>{task.completed}</td>
              <td>
                <div className={styles.nonComplianceCell}>
                  <div className={styles.nonComplianceTrack}>
                    <span
                      style={{ width: `${task.nonCompliance}%` }}
                      className={styles.nonComplianceFill}
                    />
                  </div>
                  <strong>{task.nonCompliance}%</strong>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function GapRow({ gap }: { gap: ReinspectionGapRow }) {
  const left = Math.min(gap.operatorRate, gap.shiftAverage);
  const width = Math.abs(gap.operatorRate - gap.shiftAverage);

  return (
    <div className={styles.gapRow}>
      <div className={styles.gapPerson}>
        <strong>{gap.operatorName}</strong>
        <small>
          {gap.shiftName} · {gap.reinspections} reinspección
          {gap.reinspections === 1 ? "" : "es"}
          {gap.shiftOperators !== null
            ? ` · ${gap.shiftOperators} operario${gap.shiftOperators === 1 ? "" : "s"} en el turno`
            : ""}
        </small>
      </div>
      <div className={styles.gapVisual}>
        <div className={styles.gapValues}>
          <span className={styles.gapValueOperator}>
            {gap.operatorRate}% <em>operario</em>
          </span>
          <strong className={styles.gapDifference}>
            Brecha {gap.gap} pts
          </strong>
          <span className={styles.gapValueAverage}>
            <em>promedio turno</em> {gap.shiftAverage}%
          </span>
        </div>
        <div
          className={styles.gapTrack}
          role="img"
          aria-label={`${gap.operatorName}: ${gap.operatorRate}% frente a ${gap.shiftAverage}% del turno; brecha ${gap.gap} puntos`}
        >
          <span
            className={styles.gapRange}
            style={{ left: `${left}%`, width: `${width}%` }}
          />
          <span
            className={`${styles.gapDot} ${styles.gapDotFilled}`}
            style={{ left: `${gap.operatorRate}%` }}
            title={`Operario: ${gap.operatorRate}%`}
          />
          <span
            className={`${styles.gapDot} ${styles.gapDotEmpty}`}
            style={{ left: `${gap.shiftAverage}%` }}
            title={`Promedio del turno: ${gap.shiftAverage}%`}
          />
        </div>
        <div className={styles.gapScale} aria-hidden="true">
          <span>0%</span>
          <span>50%</span>
          <span>100%</span>
        </div>
      </div>
    </div>
  );
}
