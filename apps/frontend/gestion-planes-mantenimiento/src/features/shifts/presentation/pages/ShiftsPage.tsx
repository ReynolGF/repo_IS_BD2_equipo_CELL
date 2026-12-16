/**
 * Página `/shifts`: tarjetas por turno con operarios, cumplimiento, planes activos y reinspecciones; sin CRUD porque el turno es un atributo del operario.
 */

import { CalendarClock, MoonStar, RotateCcw, UsersRound } from "lucide-react";
import { useState } from "react";
import { Avatar } from "#/shared/components/Avatar";
import { Badge } from "#/shared/components/Badge";
import { PageHeader } from "#/shared/components/PageHeader";
import { Note } from "#/shared/components/Note";
import { ProgressBar } from "#/shared/components/ProgressBar";
import { SearchInput } from "#/shared/components/SearchInput";
import { StatsRow } from "#/shared/components/StatsRow";
import { ErrorState } from "#/shared/components/ErrorState";
import { LoadingState } from "#/shared/components/LoadingState";
import type { Shift } from "../../domain/models/Shift";
import { ShiftDetailModal } from "../components/ShiftDetailModal";
import { useShifts } from "../hooks/useShifts";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/shifts.module.css";

/**
 * Página de turnos y operarios asociados.
 *
 * Usa `useShifts`, búsqueda local por turno/operario/línea y `ShiftDetailModal`.
 */
export function ShiftsPage() {
  const shiftsQuery = useShifts();
  const [query, setQuery] = useState("");
  const [detailShift, setDetailShift] = useState<Shift | null>(null);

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
  const averageCompliance =
    shifts.length > 0
      ? Math.round(
          shifts.reduce((sum, shift) => sum + shift.averageCompliance, 0) /
            shifts.length,
        )
      : 0;
  const reinspections = shifts.reduce(
    (sum, shift) => sum + shift.reinspections,
    0,
  );

  return (
    <div className={sharedStyles.page}>
      <PageHeader
        eyebrow="Organización del trabajo"
        title="Turnos y operarios asociados"
        description="Cada operario pertenece a un turno y tiene líneas asignadas. Toca una tarjeta para ver el detalle del turno."
      />

      <StatsRow
        items={[
          {
            label: "Turnos",
            value: shifts.length,
            icon: <CalendarClock size={18} aria-hidden="true" />,
          },
          {
            label: "Operarios cubiertos",
            value: operators,
            icon: <UsersRound size={18} aria-hidden="true" />,
          },
          {
            label: "Cumplimiento promedio",
            value: `${averageCompliance}%`,
            tone: "success",
            icon: <MoonStar size={18} aria-hidden="true" />,
          },
          {
            label: "Solicitudes de reinspección",
            value: reinspections,
            tone: "warning",
            icon: <RotateCcw size={18} aria-hidden="true" />,
          },
        ]}
      />

      <div className={sharedStyles.toolbar}>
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
              <article
                key={shift.id}
                role="button"
                tabIndex={0}
                aria-label={`Ver detalle del turno ${shift.name}`}
                className={styles.shiftCard}
                onClick={() => setDetailShift(shift)}
                onKeyDown={(event) => {
                  if (event.target !== event.currentTarget) return;
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setDetailShift(shift);
                  }
                }}
              >
                <header className={styles.shiftHeader}>
                  <span className={styles.shiftIcon}>
                    <MoonStar size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <h2>{shift.name}</h2>
                    <p>{shift.operators.length} operarios asociados</p>
                  </div>
                  <Badge tone="info">
                    {shift.activePlans} {shift.activePlans === 1
                      ? "plan activo"
                      : "planes activos"}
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
                        <span>{operator.compliance}% cumplimiento</span>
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
        El backend no tiene entidad Turno ni endpoints /shifts: el turno es el
        atributo shift (morning/afternoon/night) del operario. Esta vista agrupa
        operarios reales por ese atributo usando los endpoints de usuarios y
        líneas; no hay alta, edición ni eliminación de turnos. El cumplimiento,
        los planes activos y las reinspecciones se calculan con los planes,
        intervenciones y reinspecciones registrados en el backend.
      </Note>


      <ShiftDetailModal
        shift={detailShift}
        onClose={() => setDetailShift(null)}
      />
    </div>
  );
}
