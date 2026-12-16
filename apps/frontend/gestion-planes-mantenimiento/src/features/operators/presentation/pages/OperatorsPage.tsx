/**
 * Página `/operators`: tabla de operarios con filtros por turno/línea, métricas, detalle, alta/edición y baja lógica para administradores.
 */

import {
  HardHat,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  UsersRound,
} from "lucide-react";
import { useState } from "react";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import { Avatar } from "#/shared/components/Avatar";
import { Badge } from "#/shared/components/Badge";
import { Button } from "#/shared/components/Button";
import { ConfirmDialog } from "#/shared/components/ConfirmDialog";
import { DataTable } from "#/shared/components/DataTable";
import type { Column } from "#/shared/components/DataTable";
import { ErrorState } from "#/shared/components/ErrorState";
import { LoadingState } from "#/shared/components/LoadingState";
import { Note } from "#/shared/components/Note";
import { PageHeader } from "#/shared/components/PageHeader";
import { ProgressBar } from "#/shared/components/ProgressBar";
import { RowActionButton, RowActions } from "#/shared/components/RowActions";
import { SearchInput } from "#/shared/components/SearchInput";
import { StatsRow } from "#/shared/components/StatsRow";
import { useCrudDialogs } from "#/app/hooks/useCrudDialogs";
import type { Operator } from "../../domain/models/Operator";
import { OperatorDetailModal } from "../components/OperatorDetailModal";
import { OperatorFormModal } from "../components/OperatorFormModal";
import { useDeleteOperator, useOperators } from "../hooks/operatorHooks";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/operators.module.css";

/**
 * Página de operarios.
 *
 * Usa `useOperators` y `useCrudDialogs`; la acción "Dar de baja" ejecuta `deleteOperator` (desactivación) y el alta/edición se gestiona en `OperatorFormModal`. Los filtros son locales.
 */
export function OperatorsPage() {
  const operatorsQuery = useOperators();
  const { hasPermission } = useAuthorization();
  const canManage = hasPermission("operators.manage");
  const deleteOperator = useDeleteOperator();
  const dialogs = useCrudDialogs<Operator>({
    remove: deleteOperator.mutateAsync,
    successToast: (operator) => ({
      title: "Operario dado de baja",
      description: `${operator.name} quedó desactivado y se liberaron sus asignaciones.`,
    }),
  });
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

  const search = query.trim().toLowerCase();
  const filtered = operators.filter((operator) => {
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

  const averageCompliance =
    operators.length > 0
      ? Math.round(
          operators.reduce((sum, item) => sum + item.compliance, 0) /
            operators.length,
        )
      : 0;
  const reinspections = operators.reduce(
    (sum, item) => sum + item.reinspections,
    0,
  );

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
            <strong className={styles.nameLine}>
              {operator.name}
              {!operator.isActive ? (
                <Badge tone="neutral">Inactivo</Badge>
              ) : null}
            </strong>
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
      header: "Cumplimiento",
      accessor: (operator) => operator.compliance,
      sortable: true,
      width: "170px",
      render: (operator) => (
        <div className={styles.complianceCell}>
          <ProgressBar
            value={operator.compliance}
            tone={operator.compliance >= 85 ? "success" : "warning"}
            label={`Cumplimiento de ${operator.name}`}
          />
          <span>{operator.compliance}%</span>
        </div>
      ),
    },
    {
      key: "plans",
      header: "Planes activos",
      accessor: (operator) => operator.assignedPlans,
      sortable: true,
      align: "center",
      render: (operator) => (
        <span className={styles.numberCell}>{operator.assignedPlans}</span>
      ),
    },
    {
      key: "reinspections",
      header: "Reinspecciones",
      accessor: (operator) => operator.reinspections,
      sortable: true,
      align: "center",
      render: (operator) => (
        <span className={styles.numberCell}>{operator.reinspections}</span>
      ),
    },
    ...(canManage
      ? [
          {
            key: "actions",
            header: "Acciones",
            accessor: () => "",
            align: "center",
            render: (operator: Operator) => (
              <RowActions>
                <RowActionButton
                  label="Editar operario"
                  icon={<Pencil size={15} aria-hidden="true" />}
                  onClick={() => dialogs.openEdit(operator)}
                />
                {operator.isActive ? (
                  <RowActionButton
                    label="Dar de baja operario"
                    tone="danger"
                    icon={<Trash2 size={15} aria-hidden="true" />}
                    onClick={() => dialogs.requestDelete(operator)}
                  />
                ) : null}
              </RowActions>
            ),
          } satisfies Column<Operator>,
        ]
      : []),
  ];

  return (
    <div className={sharedStyles.page}>
      <PageHeader
        eyebrow="Operación de planta"
        title="Operarios, turnos y líneas asignadas"
        description="La ejecución de planes se habilita según la asignación y la línea. El cumplimiento se calcula con las tareas intervenidas por el operario sobre las tareas de sus planes asignados."
        actions={
          canManage ? (
            <Button
              icon={<Plus size={16} aria-hidden="true" />}
              onClick={dialogs.openCreate}
            >
              Nuevo operario
            </Button>
          ) : null
        }
      />

      <StatsRow
        items={[
          {
            label: "Operarios",
            value: operators.length,
            icon: <HardHat size={18} aria-hidden="true" />,
          },
          {
            label: "Turnos cubiertos",
            value: shifts.length,
            icon: <UsersRound size={18} aria-hidden="true" />,
          },
          {
            label: "Cumplimiento promedio",
            value: `${averageCompliance}%`,
            tone: "success",
            icon: <Sparkles size={18} aria-hidden="true" />,
          },
          {
            label: "Reinspecciones",
            value: reinspections,
            tone: "warning",
            icon: <RotateCcw size={18} aria-hidden="true" />,
          },
        ]}
      />

      <div className={sharedStyles.toolbar}>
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
                Toca una fila para ver el detalle del operario. Sólo se muestran
                los campos aprobados para la operación.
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
              onRowClick={(operator) => dialogs.openDetail(operator.id)}
            />
          </div>
        </section>
      ) : null}

      <Note>
        El cumplimiento se calcula con las intervenciones reales del operario y
        las tareas de los planes que tiene asignados; si aún no hay tareas
        asignadas o intervenciones registradas, se muestra 0 %.
      </Note>

      <OperatorDetailModal
        operatorId={dialogs.detailId}
        onClose={dialogs.closeDetail}
      />
      <OperatorFormModal
        open={dialogs.formOpen}
        operator={dialogs.editingItem}
        onClose={dialogs.closeForm}
      />
      <ConfirmDialog
        open={Boolean(dialogs.deletingItem)}
        title="Eliminar operario"
        description={
          dialogs.deletingItem
            ? `¿Eliminar al operario "${dialogs.deletingItem.name}"?`
            : "¿Eliminar al operario seleccionado?"
        }
        note="Se desactivará la cuenta y se liberarán sus asignaciones a líneas y a planes no finalizados. El historial se conserva; puedes reactivarlo editando al operario."
        confirmLabel="Dar de baja"
        confirmingLabel="Dando de baja…"
        loading={dialogs.isDeleting}
        error={dialogs.deleteError}
        onConfirm={() => void dialogs.confirmDelete()}
        onClose={dialogs.closeDelete}
      />
    </div>
  );
}
