/**
 * Página `/technicians`: tabla de técnicos con búsqueda y filtros por especialidad/línea, indicadores, detalle, alta/edición y baja lógica para administradores.
 */

import {
  Mail,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  UserRound,
  Wrench,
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
import { RowActionButton, RowActions } from "#/shared/components/RowActions";
import { SearchInput } from "#/shared/components/SearchInput";
import { StatsRow } from "#/shared/components/StatsRow";
import { useCrudDialogs } from "#/app/hooks/useCrudDialogs";
import type { Technician } from "../../domain/models/Technician";
import { TechnicianDetailModal } from "../components/TechnicianDetailModal";
import { TechnicianFormModal } from "../components/TechnicianFormModal";
import { useDeleteTechnician, useTechnicians } from "../hooks/technicianHooks";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/technicians.module.css";

/**
 * Página del equipo técnico.
 *
 * Usa `useTechnicians`, `DataTable` y `useCrudDialogs`; solo es accesible para roles con `technicians.view` (administrador).
 */
export function TechnicianPage() {
  const techniciansQuery = useTechnicians();
  const { hasPermission } = useAuthorization();
  const canManage = hasPermission("technicians.manage");
  const deleteTechnician = useDeleteTechnician();
  const dialogs = useCrudDialogs<Technician>({
    remove: deleteTechnician.mutateAsync,
    successToast: (technician) => ({
      title: "Técnico dado de baja",
      description: `${technician.name} quedó desactivado y ya no puede iniciar sesión.`,
    }),
  });
  const [query, setQuery] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [line, setLine] = useState("");

  const technicians = techniciansQuery.data ?? [];
  const specialties = [...new Set(technicians.map((item) => item.specialty))].sort();
  const lineOptions = [
    ...new Map(
      technicians.flatMap((item) =>
        item.lineIds.map(
          (id, index) => [id, item.lineNames[index] ?? id] as const,
        ),
      ),
    ).entries(),
  ];

  const search = query.trim().toLowerCase();
  const filtered = technicians.filter((technician) => {
    const matchesSearch =
      !search ||
      [technician.name, technician.email, technician.specialty]
        .join(" ")
        .toLowerCase()
        .includes(search);
    return (
      matchesSearch &&
      (!specialty || technician.specialty === specialty) &&
      (!line || technician.lineIds.includes(line))
    );
  });

  const totalCreatedTasks = technicians.reduce(
    (sum, technician) => sum + (technician.createdTasks ?? 0),
    0,
  );

  const columns: Column<Technician>[] = [
    {
      key: "name",
      header: "Técnico",
      accessor: (technician) => technician.name,
      sortable: true,
      render: (technician) => (
        <div className={styles.personCell}>
          <Avatar name={technician.name} soft />
          <div>
            <strong className={styles.nameLine}>
              {technician.name}
              {!technician.isActive ? (
                <Badge tone="neutral">Inactivo</Badge>
              ) : null}
            </strong>
            <small>
              <Mail size={11} aria-hidden="true" /> {technician.email}
            </small>
          </div>
        </div>
      ),
    },
    {
      key: "specialty",
      header: "Especialidad",
      accessor: (technician) => technician.specialty,
      sortable: true,
      render: (technician) => (
        <Badge tone="primary">{technician.specialty}</Badge>
      ),
    },
    {
      key: "lines",
      header: "Líneas autorizadas",
      accessor: (technician) => technician.lineNames.join(", "),
      sortable: true,
      render: (technician) => (
        <div className={styles.lineChips}>
          {technician.lineNames.map((name) => (
            <span key={name}>{name}</span>
          ))}
        </div>
      ),
    },
    {
      key: "plans",
      header: "Planes activos",
      accessor: (technician) => technician.activePlans,
      sortable: true,
      align: "center",
      render: (technician) => (
        <span className={styles.numberCell}>
          {technician.activePlans ?? 0}
        </span>
      ),
    },
    {
      key: "tasks",
      header: "Tareas creadas",
      accessor: (technician) => technician.createdTasks,
      sortable: true,
      align: "center",
      render: (technician) => (
        <span className={styles.numberCell}>
          {technician.createdTasks ?? 0}
        </span>
      ),
    },
    ...(canManage
      ? [
          {
            key: "actions",
            header: "Acciones",
            accessor: () => "",
            align: "center",
            render: (technician: Technician) => (
              <RowActions>
                <RowActionButton
                  label="Editar técnico"
                  icon={<Pencil size={15} aria-hidden="true" />}
                  onClick={() => dialogs.openEdit(technician)}
                />
                {technician.isActive ? (
                  <RowActionButton
                    label="Dar de baja técnico"
                    tone="danger"
                    icon={<Trash2 size={15} aria-hidden="true" />}
                    onClick={() => dialogs.requestDelete(technician)}
                  />
                ) : null}
              </RowActions>
            ),
          } satisfies Column<Technician>,
        ]
      : []),
  ];

  return (
    <div className={sharedStyles.page}>
      <PageHeader
        eyebrow="Equipo técnico"
        title="Especialidades y líneas autorizadas"
        description="Estas autorizaciones habilitan generación y validación de planes. La sesión y el backend conservan la decisión final."
        actions={
          canManage ? (
            <Button
              icon={<Plus size={16} aria-hidden="true" />}
              onClick={dialogs.openCreate}
            >
              Nuevo técnico
            </Button>
          ) : null
        }
      />

      <StatsRow
        items={[
          {
            label: "Técnicos registrados",
            value: technicians.length,
            icon: <UserRound size={18} aria-hidden="true" />,
          },
          {
            label: "Especialidades",
            value: specialties.length,
            icon: <Wrench size={18} aria-hidden="true" />,
          },
          {
            label: "Líneas cubiertas",
            value: lineOptions.length,
            tone: "success",
            icon: <ShieldCheck size={18} aria-hidden="true" />,
          },
          {
            label: "Tareas creadas",
            value: totalCreatedTasks,
            icon: <Wrench size={18} aria-hidden="true" />,
          },
        ]}
      />

      <div className={sharedStyles.toolbar}>
        <div className={sharedStyles.toolbarGroup}>
          <SearchInput
            value={query}
            onChange={setQuery}
            label="Buscar técnicos"
            placeholder="Buscar por nombre, correo o especialidad…"
          />
          <select
            className="select"
            style={{ width: "auto" }}
            aria-label="Filtrar por especialidad"
            value={specialty}
            onChange={(event) => setSpecialty(event.target.value)}
          >
            <option value="">Todas las especialidades</option>
            {specialties.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <select
            className="select"
            style={{ width: "auto" }}
            aria-label="Filtrar por línea autorizada"
            value={line}
            onChange={(event) => setLine(event.target.value)}
          >
            <option value="">Todas las líneas</option>
            {lineOptions.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <Badge tone="neutral">
          {filtered.length} de {technicians.length}
        </Badge>
      </div>

      {techniciansQuery.isPending ? (
        <LoadingState label="Cargando técnicos…" />
      ) : null}
      {techniciansQuery.isError ? (
        <ErrorState
          message="No fue posible cargar el equipo técnico."
          onRetry={() => void techniciansQuery.refetch()}
        />
      ) : null}

      {techniciansQuery.isSuccess ? (
        <section className={sharedStyles.panel}>
          <div className={sharedStyles.panelHeader}>
            <div>
              <h2 className={sharedStyles.panelTitle}>Técnicos</h2>
              <p className={sharedStyles.panelSubtitle}>
                Toca una fila para ver el detalle del técnico. Identificador,
                especialidad y líneas en las que puede generar o validar.
              </p>
            </div>
          </div>
          <div className={sharedStyles.panelBody} style={{ paddingTop: 12 }}>
            <DataTable
              rows={filtered}
              columns={columns}
              getRowId={(technician) => technician.id}
              caption="Técnicos de mantenimiento"
              initialSort={{ key: "name", direction: "asc" }}
              emptyMessage="No hay técnicos que coincidan con los filtros."
              onRowClick={(technician) => dialogs.openDetail(technician.id)}
            />
          </div>
        </section>
      ) : null}

      <Note>
        La visibilidad de estos datos debe limitarse a los perfiles aprobados.
        No se muestran campos no definidos por las fuentes ni se infieren
        autorizaciones desde la interfaz.
      </Note>

      <TechnicianDetailModal
        technicianId={dialogs.detailId}
        onClose={dialogs.closeDetail}
      />
      <TechnicianFormModal
        open={dialogs.formOpen}
        technician={dialogs.editingItem}
        onClose={dialogs.closeForm}
      />
      <ConfirmDialog
        open={Boolean(dialogs.deletingItem)}
        title="Eliminar técnico"
        description={
          dialogs.deletingItem
            ? `¿Eliminar al técnico "${dialogs.deletingItem.name}"?`
            : "¿Eliminar al técnico seleccionado?"
        }
        note="Se dará de baja la cuenta (no podrá iniciar sesión); su historial y autorizaciones se conservan. Puedes reactivarla editando al técnico."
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
