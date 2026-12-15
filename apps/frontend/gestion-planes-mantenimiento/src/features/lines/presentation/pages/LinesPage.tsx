import { Download, Factory, Gauge, Layers3, TriangleAlert } from "lucide-react";
import { useMemo, useState } from "react";
import { useAuthorization } from "#/features/auth";
import { Badge } from "#/shared/components/Badge";
import { Button } from "#/shared/components/Button";
import { EquipmentStatusBadge } from "#/shared/components/DomainBadge";
import { PageHeader } from "#/shared/components/PageHeader";
import { Note } from "#/shared/components/Note";
import { PrintFooter, PrintHeader } from "#/shared/components/PrintHeader";
import { ProgressBar } from "#/shared/components/ProgressBar";
import { SearchInput } from "#/shared/components/SearchInput";
import { ErrorState, LoadingState } from "#/shared/components/States";
import { useLines } from "../hooks/useLines";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/lines.module.css";

export function LinesPage() {
  const linesQuery = useLines();
  const { user } = useAuthorization();

  const [query, setQuery] = useState("");

  const lines = (linesQuery.data ?? []).filter(
    (line) =>
      !user ||
      user.role === "admin" ||
      user.role === "boss" ||
      user.lineIds.includes(line.id),
  );
  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    if (!search) return lines;
    return lines.filter((line) =>
      [line.name, line.process, ...line.equipment.map((item) => item.name)]
        .join(" ")
        .toLowerCase()
        .includes(search),
    );
  }, [lines, query]);

  const equipmentCount = lines.reduce(
    (sum, line) => sum + line.equipmentCount,
    0,
  );
  const atRisk = lines.reduce((sum, line) => sum + line.atRiskCount, 0);
  const activePlans = lines.reduce(
    (sum, line) => sum + (line.activePlans ?? 0),
    0,
  );
  const hasActivePlans = lines.some((line) => line.activePlans !== null);

  return (
    <div className={sharedStyles.page}>
      <PrintHeader
        title="Líneas de producción"
        subtitle={`${filtered.length} líneas · ${equipmentCount} sistemas/equipos`}
        filters={query ? [`Búsqueda: ${query}`] : []}
      />
      <PageHeader
        eyebrow="Líneas de producción"
        title="Cada línea, su proceso y sus equipos"
        description="Consulta la cobertura de sistemas/equipos y el avance de los planes activos. Las autorizaciones por técnico no se infieren desde esta tarjeta."
        actions={
          <Button
            variant="secondary"
            icon={<Download size={16} aria-hidden="true" />}
            data-print-hide
          >
            Exportar PDF
          </Button>
        }
      />

      <div className={styles.statsRow}>
        <div className={styles.stat}>
          <span className={styles.statIcon}>
            <Factory size={18} aria-hidden="true" />
          </span>
          <div>
            <strong>{lines.length}</strong>
            <span>Líneas monitoreadas</span>
          </div>
        </div>
        <div className={styles.stat}>
          <span className={styles.statIcon}>
            <Layers3 size={18} aria-hidden="true" />
          </span>
          <div>
            <strong>{equipmentCount}</strong>
            <span>Sistemas y equipos</span>
          </div>
        </div>
        <div className={styles.stat}>
          <span className={`${styles.statIcon} ${styles.statDanger}`}>
            <TriangleAlert size={18} aria-hidden="true" />
          </span>
          <div>
            <strong>{atRisk}</strong>
            <span>Requieren atención</span>
          </div>
        </div>
        <div className={styles.stat}>
          <span className={styles.statIcon}>
            <Gauge size={18} aria-hidden="true" />
          </span>
          <div>
            <strong>{hasActivePlans ? activePlans : "N/D"}</strong>
            <span>
              {hasActivePlans
                ? "Planes activos"
                : "Planes activos no disponibles"}
            </span>
          </div>
        </div>
      </div>

      <div className={sharedStyles.toolbar} data-print-hide>
        <SearchInput
          value={query}
          onChange={setQuery}
          label="Buscar líneas o equipos"
          placeholder="Buscar línea, proceso o equipo…"
        />
        <Badge tone="neutral">
          {filtered.length} de {lines.length} líneas
        </Badge>
      </div>

      {linesQuery.isPending ? <LoadingState label="Cargando líneas…" /> : null}
      {linesQuery.isError ? (
        <ErrorState
          message="No fue posible cargar las líneas de producción."
          onRetry={() => void linesQuery.refetch()}
        />
      ) : null}

      {linesQuery.isSuccess ? (
        filtered.length === 0 ? (
          <div className={sharedStyles.panel}>
            <div className={sharedStyles.emptyState}>
              <p className={sharedStyles.emptyTitle}>
                Sin líneas para esa búsqueda
              </p>
              <p className={sharedStyles.emptyText}>
                Prueba con el nombre del proceso o de un equipo.
              </p>
            </div>
          </div>
        ) : (
          <div className={styles.lineGrid}>
            {filtered.map((line) => (
              <article key={line.id} className={styles.lineCard}>
                <header className={styles.lineHeader}>
                  <span className={styles.lineIcon}>
                    <Factory size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <h2>{line.name}</h2>
                    <p>{line.process}</p>
                  </div>
                  <Badge
                    tone={line.atRiskCount > 0 ? "warning" : "success"}
                    dot
                  >
                    {line.atRiskCount > 0
                      ? `${line.atRiskCount} en riesgo`
                      : "Estable"}
                  </Badge>
                </header>

                <div className={styles.lineMetrics}>
                  <div>
                    <strong>{line.equipmentCount}</strong>
                    <span>Sistemas/equipos</span>
                  </div>
                  <div>
                    <strong>{line.activePlans ?? "No disponible"}</strong>
                    <span>Planes activos</span>
                  </div>
                  <div>
                    <strong>{line.compliance ?? "No disponible"}</strong>
                    <span>Cumplimiento</span>
                  </div>
                </div>

                <div className={styles.complianceRow}>
                  <span>Avance de tareas ejecutadas</span>
                  <strong>
                    {line.compliance !== null
                      ? `${line.compliance}%`
                      : "No disponible"}
                  </strong>
                </div>
                {line.compliance !== null ? (
                  <ProgressBar
                    value={line.compliance}
                    tone={line.compliance >= 80 ? "success" : "warning"}
                    label={`Cumplimiento de ${line.name}`}
                  />
                ) : (
                  <p className="hint">
                    Cumplimiento no brindado por el backend.
                  </p>
                )}
                <div className={styles.equipmentBlock}>
                  <p className={styles.equipmentTitle}>Equipos cubiertos</p>
                  <ul className={styles.equipmentList}>
                    {line.equipment.map((system) => (
                      <li key={system.id}>
                        <span>{system.name}</span>
                        <EquipmentStatusBadge status={system.status} />
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        )
      ) : null}

      <Note>
        El identificador y el proceso productivo se muestran cuando el servicio
        los devuelve. Las líneas autorizadas para generar o validar se obtienen
        de la sesión y del backend, no de esta tarjeta.
      </Note>

      <div className="print-only">
        <PrintFooter />
      </div>
    </div>
  );
}
