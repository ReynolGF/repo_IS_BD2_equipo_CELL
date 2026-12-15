import { Download, Mail, ShieldCheck, UserRound, Wrench } from "lucide-react";
import { useMemo, useState } from "react";
import { Avatar } from "#/shared/components/Avatar";
import { Badge } from "#/shared/components/Badge";
import { Button } from "#/shared/components/Button";
import { DataTable } from "#/shared/components/DataTable";
import type { Column } from "#/shared/components/DataTable";
import { PageHeader } from "#/shared/components/PageHeader";
import { Note } from "#/shared/components/Note";
import { PrintFooter, PrintHeader } from "#/shared/components/PrintHeader";
import { SearchInput } from "#/shared/components/SearchInput";
import { ErrorState, LoadingState } from "#/shared/components/States";
import type { Technician } from "../../domain/models/Technician";
import { useTechnicians } from "../hooks/useTechnicians";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/technicians.module.css";

export function TechnicianPage() {
  const techniciansQuery = useTechnicians();
  const [query, setQuery] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [line, setLine] = useState("");

  const technicians = techniciansQuery.data ?? [];
  const specialties = [
    ...new Set(technicians.map((item) => item.specialty)),
  ].sort();
  const lineOptions = [
    ...new Map(
      technicians.flatMap((item) =>
        item.lineIds.map(
          (id, index) => [id, item.lineNames[index] ?? id] as const,
        ),
      ),
    ).entries(),
  ];

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return technicians.filter((technician) => {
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
  }, [technicians, query, specialty, line]);

  const totalCreatedTasks = technicians.every(
    (technician) => technician.createdTasks !== null,
  )
    ? technicians.reduce(
        (sum, technician) => sum + (technician.createdTasks ?? 0),
        0,
      )
    : null;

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
            <strong>{technician.name}</strong>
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
          {technician.activePlans ?? "No disponible"}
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
          {technician.createdTasks ?? "No disponible"}
        </span>
      ),
    },
  ];

  return (
    <div className={sharedStyles.page}>
      <PrintHeader
        title="Técnicos de mantenimiento"
        subtitle={`${filtered.length} técnicos visibles`}
      />
      <PageHeader
        eyebrow="Equipo técnico"
        title="Especialidades y líneas autorizadas"
        description="Estas autorizaciones habilitan generación y validación de planes. La sesión y el backend conservan la decisión final."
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
            <UserRound size={18} aria-hidden="true" />
          </span>
          <div>
            <strong>{technicians.length}</strong>
            <span>Técnicos registrados</span>
          </div>
        </div>
        <div className={styles.stat}>
          <span className={styles.statIcon}>
            <Wrench size={18} aria-hidden="true" />
          </span>
          <div>
            <strong>{specialties.length}</strong>
            <span>Especialidades</span>
          </div>
        </div>
        <div className={styles.stat}>
          <span className={`${styles.statIcon} ${styles.statSuccess}`}>
            <ShieldCheck size={18} aria-hidden="true" />
          </span>
          <div>
            <strong>{lineOptions.length}</strong>
            <span>Líneas cubiertas</span>
          </div>
        </div>
        <div className={styles.stat}>
          <span className={styles.statIcon}>
            <Wrench size={18} aria-hidden="true" />
          </span>
          <div>
            <strong>{totalCreatedTasks ?? "N/D"}</strong>
            <span>
              {totalCreatedTasks !== null
                ? "Tareas creadas"
                : "Tareas creadas no disponibles"}
            </span>
          </div>
        </div>
      </div>

      <div className={sharedStyles.toolbar} data-print-hide>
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
                Identificador, especialidad y líneas en las que puede generar o
                validar.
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
            />
          </div>
        </section>
      ) : null}

      <Note>
        La visibilidad de estos datos debe limitarse a los perfiles aprobados.
        No se muestran campos no definidos por las fuentes ni se infieren
        autorizaciones desde la interfaz.
      </Note>

      <div className="print-only">
        <PrintFooter />
      </div>
    </div>
  );
}
