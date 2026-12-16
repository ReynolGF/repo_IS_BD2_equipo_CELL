/**
 * Página `/reports`: índice con tarjetas descriptivas de los seis reportes y nota de alcance (disponibles para todos los roles con `reports.view`; las líneas visibles dependen del rol).
 */

import { Link } from "@tanstack/react-router";
import {
  Activity,
  ArrowUpRight,
  BadgeCheck,
  BarChart3,
  ClipboardList,
  Layers,
  ShieldAlert,
  UsersRound,
} from "lucide-react";
import type { CSSProperties } from "react";
import type { LucideIcon } from "lucide-react";
import { PageHeader } from "#/shared/components/PageHeader";
import { Note } from "#/shared/components/Note";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/reports.module.css";

interface ReportLink {
  to:
    | "/reports/generated-plans"
    | "/reports/most-executed-tasks"
    | "/reports/validated-plans"
    | "/reports/operator-performance"
    | "/reports/plan-performance"
    | "/reports/criticality-reinspections";
  number: string;
  title: string;
  description: string;
  icon: LucideIcon;
  pending: string;
  accent: string;
}

const reports: ReportLink[] = [
  {
    to: "/reports/generated-plans",
    number: "01",
    title: "Planes generados por línea",
    description:
      "Creador, fecha, parámetros, sistemas cubiertos y equilibrio de cada plan generado.",
    icon: ClipboardList,
    pending: "Código derivado PM-AAAA-NNN; equilibrio y sistemas desde el reporte de comparación",
    accent: "var(--primary)",
  },
  {
    to: "/reports/most-executed-tasks",
    number: "02",
    title: "Tareas más ejecutadas",
    description:
      "Ranking de tareas en planes finales con ejecuciones, cumplidas, criticidad, tipo y sistema.",
    icon: BarChart3,
    pending:
      "Período, creador, planes y última ejecución calculados desde planes e intervenciones",
    accent: "var(--accent)",
  },
  {
    to: "/reports/validated-plans",
    number: "03",
    title: "Planes validados por revisor",
    description:
      "Fecha, observaciones y estado de los planes validados por cada revisor.",
    icon: BadgeCheck,
    pending:
      "Código, creador y criticidad derivados del listado de planes",
    accent: "var(--success)",
  },
  {
    to: "/reports/operator-performance",
    number: "04",
    title: "Desempeño de operarios",
    description:
      "Cumplimiento por operario y criticidad en todos los planes del alcance.",
    icon: UsersRound,
    pending:
      "Período, cumplimiento por tareas y operarios sin intervenciones calculados desde planes e intervenciones",
    accent: "var(--warning)",
  },
  {
    to: "/reports/plan-performance",
    number: "05",
    title: "Desempeño por plan",
    description:
      "Tareas por plan, distribución real por tipo y participación de cada sistema.",
    icon: Layers,
    pending:
      "Cruce criticidad × sistema, fecha y período calculados desde el detalle del plan",
    accent: "var(--info)",
  },
  {
    to: "/reports/criticality-reinspections",
    number: "06",
    title: "Criticidad, cumplimiento y reinspecciones",
    description:
      "Por línea: cumplimiento por criticidad, tareas con mayor incumplimiento y brecha de reinspección.",
    icon: Activity,
    pending:
      "Tipo de tarea, operarios del turno, correlación y período calculados desde planes, intervenciones y reinspecciones",
    accent: "var(--danger)",
  },
];

/**
 * Índice de reportes.
 *
 * @returns Cabecera, bloque informativo y tarjetas de enlace a los seis reportes (`/reports/generated-plans`, `/reports/most-executed-tasks`, `/reports/validated-plans`, `/reports/operator-performance`, `/reports/plan-performance`, `/reports/criticality-reinspections`).
 */
export function ReportsIndexPage() {
  return (
    <div className={sharedStyles.page}>
      <PageHeader
        eyebrow="Analítica de mantenimiento"
        title="Reportes de mantenimiento"
        description="Los seis reportes están disponibles para todos los roles autenticados. Cada uno muestra solo las líneas visibles para tu rol: admin y jefe ven todas; técnico, sus líneas autorizadas; operario, sus líneas asignadas."
      />

      <div className={styles.reportHero}>
        <div className={styles.reportHeroIcon}>
          <ShieldAlert size={26} aria-hidden="true" />
        </div>
        <div>
          <strong>Datos desde la API y el alcance de tu rol</strong>
          <p>
            Las tablas, tarjetas y gráficos se calculan a partir de los
            endpoints de reportes del backend y de los planes, intervenciones y
            reinspecciones que tu rol puede consultar. Las limitaciones de cada
            reporte se muestran en su nota de alcance.
          </p>
        </div>
        <span className={styles.heroTag}>Backend unificado</span>
      </div>

      <div className={styles.reportGrid}>
        {reports.map((report) => {
          const Icon = report.icon;
          return (
            <Link
              key={report.to}
              to={report.to}
              className={styles.reportCard}
              style={{ "--accent": report.accent } as CSSProperties}
            >
              <div className={styles.reportCardTop}>
                <span className={styles.reportIcon}>
                  <Icon size={20} aria-hidden="true" />
                </span>
                <span className={styles.reportNumber}>{report.number}</span>
                <ArrowUpRight
                  size={17}
                  className={styles.reportArrow}
                  aria-hidden="true"
                />
              </div>
              <h2>{report.title}</h2>
              <p>{report.description}</p>
              <div className={styles.reportPending}>
                <span aria-hidden="true">!</span> Alcance: {report.pending}
              </div>
            </Link>
          );
        })}
      </div>

      <Note>
        Los reportes están disponibles para todos los roles autenticados. El
        alcance de líneas coincide con el del backend (admin y jefe: todas;
        técnico: líneas autorizadas; operario: líneas asignadas). Algunos
        reportes consumen los endpoints `/reports/*` del backend y otros
        completan el cálculo con los planes, detalles de plan, intervenciones y
        reinspecciones que el rol puede consultar; cada página indica su fuente.
      </Note>
    </div>
  );
}
