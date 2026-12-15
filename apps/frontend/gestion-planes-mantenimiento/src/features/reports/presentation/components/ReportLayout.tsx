import { Link } from "@tanstack/react-router";
import { ArrowLeft, Download } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "#/shared/components/Button";
import { PageHeader } from "#/shared/components/PageHeader";
import { Note } from "#/shared/components/Note";
import { PrintFooter, PrintHeader } from "#/shared/components/PrintHeader";
import { usePdfExport } from "#/shared/hooks/usePdfExport";
import type { ReportDays } from "../../domain/entities/reports";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/reports.module.css";

interface ReportLayoutProps {
  title: string;
  description: string;
  reportLabel: string;
  lineId: string;
  days: ReportDays;
  lineOptions: Array<[string, string]>;
  onFilterChange: (patch: { lineId?: string; days?: ReportDays }) => void;
  filterControls?: ReactNode;
  disclaimer: string;
  /** Muchos endpoints de reportes no admiten filtrar por período. */
  periodAvailable?: boolean;
  children: ReactNode;
}

export function ReportLayout({
  title,
  description,
  reportLabel,
  lineId,
  days,
  lineOptions,
  onFilterChange,
  filterControls,
  disclaimer,
  periodAvailable = true,
  children,
}: ReportLayoutProps) {
  const { exportPdf } = usePdfExport();
  const lineName =
    lineOptions.find(([id]) => id === lineId)?.[1] ??
    "Todas las líneas autorizadas";
  const periodLabel = periodAvailable
    ? `últimos ${days} días`
    : "no disponible en el backend";

  return (
    <div className={sharedStyles.page}>
      <Link to="/reports" className={styles.backLink} data-print-hide>
        <ArrowLeft size={15} aria-hidden="true" /> Todos los reportes
      </Link>

      <PrintHeader
        title={title}
        subtitle={reportLabel}
        filters={[`Línea: ${lineName}`, `Período: ${periodLabel}`]}
      />

      <PageHeader
        eyebrow={reportLabel}
        title={title}
        description={description}
        actions={
          <Button
            variant="secondary"
            icon={<Download size={16} aria-hidden="true" />}
            onClick={exportPdf}
            data-print-hide
          >
            Exportar PDF
          </Button>
        }
      />

      <div className={sharedStyles.toolbar} data-print-hide>
        <div className={sharedStyles.toolbarGroup}>
          <select
            className="select"
            style={{ width: "auto" }}
            aria-label="Filtrar reporte por línea"
            value={lineId}
            onChange={(event) => onFilterChange({ lineId: event.target.value })}
          >
            <option value="">Todas las líneas autorizadas</option>
            {lineOptions.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
          {periodAvailable ? (
            <select
              className="select"
              style={{ width: "auto" }}
              aria-label="Período del reporte"
              value={days}
              onChange={(event) =>
                onFilterChange({
                  days: Number(event.target.value) as ReportDays,
                })
              }
            >
              <option value={30}>últimos 30 días</option>
              <option value={90}>últimos 90 días</option>
              <option value={365}>último año</option>
            </select>
          ) : (
            <select
              className="select"
              style={{ width: "auto" }}
              aria-label="Período del reporte no disponible"
              value="all"
              disabled
            >
              <option value="all">Sin filtro de período (no disponible)</option>
            </select>
          )}
          {filterControls}
        </div>
        <span className={styles.filterSummary}>
          {lineName} · {periodLabel}
        </span>
      </div>

      {children}

      <Note>{disclaimer}</Note>

      <div className="print-only">
        <PrintFooter />
      </div>
    </div>
  );
}
