import {
  Download,
  HardHat,
  RotateCcw,
  Sparkles,
  UsersRound,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Avatar } from "#/shared/components/Avatar";
import { Badge } from "#/shared/components/Badge";
import { Button } from "#/shared/components/Button";
import { DataTable } from "#/shared/components/DataTable";
import type { Column } from "#/shared/components/DataTable";
import { PageHeader } from "#/shared/components/PageHeader";
import { Note } from "#/shared/components/Note";
import { PrintFooter, PrintHeader } from "#/shared/components/PrintHeader";
import { ProgressBar } from "#/shared/components/ProgressBar";
import { SearchInput } from "#/shared/components/SearchInput";
import { ErrorState, LoadingState } from "#/shared/components/States";
import type { Operator } from "../../domain/models/Operator";
import { useOperators } from "../hooks/useOperators";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/operators.module.css";

export function OperatorsPage() {
  const operatorsQuery = useOperators();
  const [query, setQuery] = useState("");
  const [shift, setShift] = useState("");
  const [line, setLine] = useState("");

  const operators = operatorsQuery.data ?? [];
  const shifts = [...new Set(operators.map((item) => item.shiftName))];
  const lines = [
    ...new Map(
      operators.flatMap((operator) =>
        operator.lineIds.map(
          (id, index) => [id, operator.lineNames[index] ?? id] as const,
        ),
      ),
    ).entries(),
  ];

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return operators.filter((operator) => {
      const matchesSearch =
        !search ||
        [operator.name, operator.shiftName]
          .join(" ")
          .toLowerCase()
          .includes(search);
      return (
        matchesSearch &&
        (!shift || operator.shiftName === shift) &&
        (!line || operator.lineIds.includes(line))
      );
    });
  }, [operators, query, shift, line]);

  const averageCompliance =
    operators.length > 0 && operators.every((item) => item.compliance !== null)
      ? Math.round(
          operators.reduce((sum, item) => sum + (item.compliance ?? 0), 0) /
            operators.length,
        )
      : null;
  const reinspections = operators.every((item) => item.reinspections !== null)
    ? operators.reduce((sum, item) => sum + (item.reinspections ?? 0), 0)
    : null;

  const columns: Column<Operator>[] = [
    {
      key: "name",
      header: "Operario",
      accessor: (operator) => operator.name,
      sortable: true,
      render: (operator) => (
        <div className={styles.personCell}>
          <Avatar name={operator.name} soft />
          <div>
            <strong>{operator.name}</strong>
            <small>Identificación interna {operator.id}</small>
          </div>
        </div>
      ),
    },
    {
      key: "shift",
      header: "Turno",
      accessor: (operator) => operator.shiftName,
      sortable: true,
      render: (operator) => <Badge tone="info">{operator.shiftName}</Badge>,
    },
    {
      key: "lines",
      header: "Líneas asignadas",
      accessor: (operator) => operator.lineNames.join(", "),
      sortable: true,
      render: (operator) => (
        <div className={styles.lineChips}>
          {operator.lineNames.map((name) => (
            <span key={name}>{name}</span>
          ))}
        </div>
      ),
    },
    {
      key: "compliance",
      header: "Cumplimiento demo",
      accessor: (operator) => operator.compliance,
      sortable: true,
      width: "170px",
      render: (operator) =>
        operator.compliance !== null ? (
          <div className={styles.complianceCell}>
            <ProgressBar
              value={operator.compliance}
              tone={operator.compliance >= 85 ? "success" : "warning"}
              label={`Cumplimiento de ${operator.name}`}
            />
            <span>{operator.compliance}%</span>
          </div>
        ) : (
          <span className="hint">
            {operator.complianceNote ?? "No disponible"}
          </span>
        ),
    },
    {
      key: "plans",
      header: "Planes activos",
      accessor: (operator) => operator.assignedPlans,
      sortable: true,
      align: "center",
      render: (operator) => (
        <span className={styles.numberCell}>
          {operator.assignedPlans ?? "No disponible"}
        </span>
      ),
    },
    {
      key: "reinspections",
      header: "Reinspecciones",
      accessor: (operator) => operator.reinspections,
      sortable: true,
      align: "center",
      render: (operator) => (
        <span className={styles.numberCell}>
          {operator.reinspections ?? "No disponible"}
        </span>
      ),
    },
  ];

  return (
    <div className={sharedStyles.page}>
      <PrintHeader
        title="Operarios de producción"
        subtitle={`${filtered.length} operarios visibles`}
        filters={[shift ? `Turno: ${shift}` : ""].filter(Boolean)}
      />
      <PageHeader
        eyebrow="Operación de planta"
        title="Operarios, turnos y líneas asignadas"
        description="La ejecución de planes se habilita según la asignación y la línea. El cumplimiento se calcula con las tareas intervenidas por el operario sobre las tareas de sus planes asignados."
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
            <HardHat size={18} aria-hidden="true" />
          </span>
          <div>
            <strong>{operators.length}</strong>
            <span>Operarios</span>
          </div>
        </div>
        <div className={styles.stat}>
          <span className={styles.statIcon}>
            <UsersRound size={18} aria-hidden="true" />
          </span>
          <div>
            <strong>{shifts.length}</strong>
            <span>Turnos cubiertos</span>
          </div>
        </div>
        <div className={styles.stat}>
          <span className={`${styles.statIcon} ${styles.statSuccess}`}>
            <Sparkles size={18} aria-hidden="true" />
          </span>
          <div>
            <strong>
              {averageCompliance !== null ? `${averageCompliance}%` : "N/D"}
            </strong>
            <span>
              {averageCompliance !== null
                ? "Cumplimiento promedio"
                : "Cumplimiento no disponible"}
            </span>
          </div>
        </div>
        <div className={styles.stat}>
          <span className={`${styles.statIcon} ${styles.statWarning}`}>
            <RotateCcw size={18} aria-hidden="true" />
          </span>
          <div>
            <strong>{reinspections ?? "N/D"}</strong>
            <span>
              {reinspections !== null
                ? "Reinspecciones"
                : "Reinspecciones no disponibles"}
            </span>
          </div>
        </div>
      </div>

      <div className={sharedStyles.toolbar} data-print-hide>
        <div className={sharedStyles.toolbarGroup}>
          <SearchInput
            value={query}
            onChange={setQuery}
            label="Buscar operarios"
            placeholder="Buscar por nombre o turno…"
          />
          <select
            className="select"
            style={{ width: "auto" }}
            aria-label="Filtrar por turno"
            value={shift}
            onChange={(event) => setShift(event.target.value)}
          >
            <option value="">Todos los turnos</option>
            {shifts.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <select
            className="select"
            style={{ width: "auto" }}
            aria-label="Filtrar por línea"
            value={line}
            onChange={(event) => setLine(event.target.value)}
          >
            <option value="">Todas las líneas</option>
            {lines.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <Badge tone="neutral">
          {filtered.length} de {operators.length}
        </Badge>
      </div>

      {operatorsQuery.isPending ? (
        <LoadingState label="Cargando operarios…" />
      ) : null}
      {operatorsQuery.isError ? (
        <ErrorState
          message="No fue posible cargar los operarios."
          onRetry={() => void operatorsQuery.refetch()}
        />
      ) : null}

      {operatorsQuery.isSuccess ? (
        <section className={sharedStyles.panel}>
          <div className={sharedStyles.panelHeader}>
            <div>
              <h2 className={sharedStyles.panelTitle}>Operarios registrados</h2>
              <p className={sharedStyles.panelSubtitle}>
                Sólo se muestran los campos aprobados para la operación.
              </p>
            </div>
          </div>
          <div className={sharedStyles.panelBody} style={{ paddingTop: 12 }}>
            <DataTable
              rows={filtered}
              columns={columns}
              getRowId={(operator) => operator.id}
              caption="Operarios de producción"
              initialSort={{ key: "name", direction: "asc" }}
              emptyMessage="No hay operarios que coincidan con los filtros."
            />
          </div>
        </section>
      ) : null}

      <Note>
        El cumplimiento se calcula con las intervenciones reales del operario y
        las tareas de los planes que tiene asignados. Los datos que el backend
        no expone se muestran como “No disponible”; no se infieren valores.
      </Note>

      <div className="print-only">
        <PrintFooter />
      </div>
    </div>
  );
}
