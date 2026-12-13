import {
  CalendarClock,
  Download,
  MoonStar,
  RotateCcw,
  UsersRound,
} from "lucide-react";
import { useState } from "react";
import { Avatar } from "#/shared/components/Avatar";
import { Badge } from "#/shared/components/Badge";
import { Button } from "#/shared/components/Button";
import { PageHeader } from "#/shared/components/PageHeader";
import { Note } from "#/shared/components/Note";
import { PrintFooter, PrintHeader } from "#/shared/components/PrintHeader";
import { ProgressBar } from "#/shared/components/ProgressBar";
import { SearchInput } from "#/shared/components/SearchInput";
import { ErrorState, LoadingState } from "#/shared/components/States";
import { useShifts } from "../hooks/useShifts";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/shifts.module.css";

export function ShiftsPage() {
  const shiftsQuery = useShifts();
  const [query, setQuery] = useState("");

  const shifts = shiftsQuery.data ?? [];
  const filtered = shifts.filter((shift) => {
    const search = query.trim().toLowerCase();
    if (!search) return true;
    return [
      shift.name,
      ...shift.operators.map((operator) => operator.name),
      ...shift.lineNames,
    ]
      .join(" ")
      .toLowerCase()
      .includes(search);
  });
  const operators = shifts.reduce(
    (sum, shift) => sum + shift.operators.length,
    0,
  );
  const reinspections = shifts.reduce(
    (sum, shift) => sum + shift.reinspections,
    0,
  );

  return (
    <div className={sharedStyles.page}>
      <PrintHeader
        title="Turnos de operación"
        subtitle={`${filtered.length} turnos`}
      />
      <PageHeader
        eyebrow="Organización del trabajo"
        title="Turnos y operarios asociados"
        description="Cada operario pertenece a un turno y tiene líneas asignadas. Los horarios, duración y calendario no se muestran porque no están definidos en las fuentes."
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
            <CalendarClock size={18} aria-hidden="true" />
          </span>
          <div>
            <strong>{shifts.length}</strong>
            <span>Turnos</span>
          </div>
        </div>
        <div className={styles.stat}>
          <span className={styles.statIcon}>
            <UsersRound size={18} aria-hidden="true" />
          </span>
          <div>
            <strong>{operators}</strong>
            <span>Operarios cubiertos</span>
          </div>
        </div>
        <div className={styles.stat}>
          <span className={`${styles.statIcon} ${styles.statSuccess}`}>
            <MoonStar size={18} aria-hidden="true" />
          </span>
          <div>
            <strong>
              {shifts.length > 0
                ? Math.round(
                    shifts.reduce(
                      (sum, shift) => sum + shift.averageCompliance,
                      0,
                    ) / shifts.length,
                  )
                : 0}
              %
            </strong>
            <span>Cumplimiento prom. demo</span>
          </div>
        </div>
        <div className={styles.stat}>
          <span className={`${styles.statIcon} ${styles.statWarning}`}>
            <RotateCcw size={18} aria-hidden="true" />
          </span>
          <div>
            <strong>{reinspections}</strong>
            <span>Solicitudes de reinspección</span>
          </div>
        </div>
      </div>

      <div className={sharedStyles.toolbar} data-print-hide>
        <SearchInput
          value={query}
          onChange={setQuery}
          label="Buscar turnos u operarios"
          placeholder="Buscar turno, operario o línea…"
        />
        <Badge tone="neutral">
          {filtered.length} de {shifts.length} turnos
        </Badge>
      </div>

      {shiftsQuery.isPending ? <LoadingState label="Cargando turnos…" /> : null}
      {shiftsQuery.isError ? (
        <ErrorState
          message="No fue posible cargar los turnos."
          onRetry={() => void shiftsQuery.refetch()}
        />
      ) : null}

      {shiftsQuery.isSuccess ? (
        filtered.length === 0 ? (
          <div className={sharedStyles.panel}>
            <div className={sharedStyles.emptyState}>
              <p className={sharedStyles.emptyTitle}>
                Sin turnos para esa búsqueda
              </p>
              <p className={sharedStyles.emptyText}>
                Busca por nombre de turno, operario o línea asignada.
              </p>
            </div>
          </div>
        ) : (
          <div className={styles.shiftGrid}>
            {filtered.map((shift) => (
              <article key={shift.id} className={styles.shiftCard}>
                <header className={styles.shiftHeader}>
                  <span className={styles.shiftIcon}>
                    <MoonStar size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <h2>{shift.name}</h2>
                    <p>{shift.operators.length} operarios asociados</p>
                  </div>
                  <Badge tone="info">
                    {shift.activePlans}{" "}
                    {shift.activePlans === 1 ? "plan activo" : "planes activos"}
                  </Badge>
                </header>

                <div className={styles.shiftLines}>
                  {shift.lineNames.map((name) => (
                    <span key={name}>{name}</span>
                  ))}
                </div>

                <ul className={styles.shiftOperators}>
                  {shift.operators.map((operator) => (
                    <li key={operator.id}>
                      <Avatar name={operator.name} soft size={32} />
                      <div className={styles.operatorMeta}>
                        <strong>{operator.name}</strong>
                        <span>{operator.compliance}% cumplimiento demo</span>
                      </div>
                      <div className={styles.miniProgress}>
                        <ProgressBar
                          value={operator.compliance}
                          tone={
                            operator.compliance >= 85 ? "success" : "warning"
                          }
                          label={`Cumplimiento de ${operator.name}`}
                        />
                      </div>
                    </li>
                  ))}
                </ul>

                <footer className={styles.shiftFooter}>
                  <div>
                    <span>Cumplimiento promedio</span>
                    <strong>{shift.averageCompliance}%</strong>
                  </div>
                  <div>
                    <span>Reinspecciones</span>
                    <strong>{shift.reinspections}</strong>
                  </div>
                </footer>
              </article>
            ))}
          </div>
        )
      ) : null}

      <Note>
        El PDF confirma la pertenencia del operario a un turno, pero no define
        nombre, horario, duración ni calendario. Esta vista no inventa esos
        datos. El promedio de cumplimiento es demostrativo y su fórmula debe
        aprobarse con el dominio.
      </Note>

      <div className="print-only">
        <PrintFooter />
      </div>
    </div>
  );
}
