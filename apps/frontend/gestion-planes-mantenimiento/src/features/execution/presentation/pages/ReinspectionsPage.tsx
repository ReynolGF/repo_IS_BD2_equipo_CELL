import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ClipboardList, RotateCcw } from "lucide-react";
import { useAuthorization } from "#/features/auth";
import { Badge } from "#/shared/components/Badge";
import type { BadgeTone } from "#/shared/components/Badge";
import { Button } from "#/shared/components/Button";
import { DataTable } from "#/shared/components/DataTable";
import type { Column } from "#/shared/components/DataTable";
import { Note } from "#/shared/components/Note";
import { PageHeader } from "#/shared/components/PageHeader";
import { PrintFooter, PrintHeader } from "#/shared/components/PrintHeader";
import { ErrorState, LoadingState } from "#/shared/components/States";
import { formatDateTime } from "#/shared/utils/formatDateTime";
import type { ExecutionReinspection } from "../../domain/entities/executionPlan";
import { ReinspectionDetailModal } from "../components/ReinspectionDetailModal";
import { ResolveReinspectionModal } from "../components/ResolveReinspectionModal";
import { useCompatReinspections } from "../hooks/useCompatReinspections";
import { useExecutionPlans } from "../hooks/useExecutionPlans";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/execution.module.css";

type ReinspectionFilterStatus = "" | "pendiente" | "atendida";

const statusMeta: Record<
  ExecutionReinspection["status"],
  { label: string; tone: BadgeTone }
> = {
  pendiente: { label: "Pendiente", tone: "warning" },
  atendida: { label: "Atendida", tone: "info" },
  cerrada: { label: "Cerrada", tone: "success" },
};

export function ReinspectionsPage() {
  const { hasPermission } = useAuthorization();
  const plansQuery = useExecutionPlans();
  const [status, setStatus] = useState<ReinspectionFilterStatus>("");
  const [planId, setPlanId] = useState("");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [resolving, setResolving] = useState<ExecutionReinspection | null>(
    null,
  );

  const query = useCompatReinspections({
    ...(status ? { status } : {}),
    ...(planId ? { planId } : {}),
  });
  const rows = query.data ?? [];
  const plans = plansQuery.data ?? [];

  const columns: Column<ExecutionReinspection>[] = [
    {
      key: "plan",
      header: "Plan",
      accessor: (row) => row.planCode ?? row.planId ?? "",
      sortable: true,
      render: (row) => (
        <div className={styles.interventionCell}>
          <strong>{row.planCode ?? row.planId ?? "Plan"}</strong>
          <small>{row.lineName ?? "Línea"}</small>
        </div>
      ),
    },
    {
      key: "operator",
      header: "Operario",
      accessor: (row) => row.operatorName ?? "",
      sortable: true,
      render: (row) => row.operatorName ?? row.operatorId ?? "—",
    },
    {
      key: "reason",
      header: "Motivo",
      accessor: (row) => row.reason,
      render: (row) => (
        <span className={styles.interventionNotes}>{row.reason}</span>
      ),
    },
    {
      key: "status",
      header: "Estado",
      accessor: (row) => row.status,
      sortable: true,
      render: (row) => (
        <Badge tone={statusMeta[row.status].tone} dot>
          {statusMeta[row.status].label}
        </Badge>
      ),
    },
    {
      key: "date",
      header: "Solicitada",
      accessor: (row) => row.createdAt,
      sortable: true,
      render: (row) => formatDateTime(row.createdAt),
    },
    {
      key: "support",
      header: "Apoyo técnico",
      accessor: (row) => row.supportTechnicianName ?? "",
      render: (row) => row.supportTechnicianName ?? "—",
    },
    {
      key: "result",
      header: "Resultado",
      accessor: (row) => row.result ?? "",
      render: (row) => row.result ?? "—",
    },
    {
      key: "actions",
      header: "Acciones",
      accessor: () => "",
      render: (row) => (
        <div className={styles.reinspectionActions}>
          <Button
            variant="secondary"
            size="small"
            onClick={() => setDetailId(row.id)}
            data-print-hide
          >
            Ver detalle
          </Button>
          {hasPermission("execution.resolveReinspection") &&
          row.status === "pendiente" ? (
            <Button
              variant="subtle"
              size="small"
              onClick={() => setResolving(row)}
              data-print-hide
            >
              Resolver
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  const counts = {
    pendientes: rows.filter((row) => row.status === "pendiente").length,
    atendidas: rows.filter((row) => row.status === "atendida").length,
    conResultado: rows.filter((row) => row.result !== undefined).length,
  };

  return (
    <div className={sharedStyles.page}>
      <Link
        to="/execution"
        search={{ plan: "" }}
        className={styles.detailLink}
        data-print-hide
      >
        <ArrowLeft size={15} aria-hidden="true" /> Volver a ejecución
      </Link>

      <PrintHeader
        title="Reinspecciones"
        subtitle="Listado y resolución de solicitudes"
      />

      <PageHeader
        eyebrow="Trabajo en planta · Reinspecciones"
        title="Reinspecciones"
        description="Consulta las solicitudes registradas, abre su detalle y, si eres técnico autorizado en la línea, registra el resultado manual."
        actions={
          <Button
            variant="secondary"
            icon={<RotateCcw size={15} aria-hidden="true" />}
            onClick={() => void query.refetch()}
            data-print-hide
          >
            Actualizar
          </Button>
        }
      />

      <div className={sharedStyles.kpiGrid}>
        <div className={sharedStyles.panel} style={{ padding: 16 }}>
          <span className={sharedStyles.panelSubtitle}>Total</span>
          <strong style={{ fontSize: "1.6rem" }}>{rows.length}</strong>
        </div>
        <div className={sharedStyles.panel} style={{ padding: 16 }}>
          <span className={sharedStyles.panelSubtitle}>Pendientes</span>
          <strong style={{ fontSize: "1.6rem" }}>{counts.pendientes}</strong>
        </div>
        <div className={sharedStyles.panel} style={{ padding: 16 }}>
          <span className={sharedStyles.panelSubtitle}>Atendidas</span>
          <strong style={{ fontSize: "1.6rem" }}>{counts.atendidas}</strong>
        </div>
        <div className={sharedStyles.panel} style={{ padding: 16 }}>
          <span className={sharedStyles.panelSubtitle}>Con resultado</span>
          <strong style={{ fontSize: "1.6rem" }}>{counts.conResultado}</strong>
        </div>
      </div>

      <div className={sharedStyles.toolbar} data-print-hide>
        <div className={sharedStyles.toolbarGroup}>
          <select
            className="select"
            style={{ width: "auto" }}
            aria-label="Filtrar reinspecciones por estado"
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as ReinspectionFilterStatus)
            }
          >
            <option value="">Todos los estados</option>
            <option value="pendiente">Pendientes</option>
            <option value="atendida">Atendidas</option>
          </select>
          <select
            className="select"
            style={{ width: "auto", minWidth: 220 }}
            aria-label="Filtrar reinspecciones por plan"
            value={planId}
            onChange={(event) => setPlanId(event.target.value)}
          >
            <option value="">Todos los planes</option>
            {plans.map((plan) => (
              <option key={plan.id} value={plan.id}>
                {plan.code} · {plan.lineName}
              </option>
            ))}
          </select>
        </div>
        <span className={styles.overviewHint}>
          <ClipboardList size={12} aria-hidden="true" /> {rows.length}{" "}
          solicitudes
        </span>
      </div>

      {query.isPending ? (
        <LoadingState label="Cargando reinspecciones…" />
      ) : null}
      {query.isError ? (
        <ErrorState
          message="No fue posible cargar las reinspecciones."
          onRetry={() => void query.refetch()}
        />
      ) : null}

      {query.isSuccess ? (
        <section className={sharedStyles.panel}>
          <div className={sharedStyles.panelHeader}>
            <div>
              <h2 className={sharedStyles.panelTitle}>
                Solicitudes de reinspección
              </h2>
              <p className={sharedStyles.panelSubtitle}>
                Datos obtenidos de GET /reinspections con alcance por rol.
              </p>
            </div>
            <Badge tone="neutral">{rows.length} filas</Badge>
          </div>
          <div className={sharedStyles.panelBody} style={{ paddingTop: 12 }}>
            <DataTable
              rows={rows}
              columns={columns}
              getRowId={(row) => row.id}
              caption="Reinspecciones registradas"
              initialSort={{ key: "date", direction: "desc" }}
              emptyMessage="No hay reinspecciones para los filtros seleccionados."
            />
          </div>
        </section>
      ) : null}

      <Note>
        El detalle usa GET /reinspections/:id y la resolución usa POST
        /reinspections/:id/resolve con resultado manual confirmado, corregido o
        descartado, según el contrato del backend. Las reinspecciones no se
        editan ni eliminan desde el frontend.
      </Note>

      <ReinspectionDetailModal
        open={Boolean(detailId)}
        reinspectionId={detailId}
        onClose={() => setDetailId(null)}
      />
      <ResolveReinspectionModal
        open={Boolean(resolving)}
        plan={null}
        reinspection={resolving}
        onClose={() => setResolving(null)}
      />

      <div className="print-only">
        <PrintFooter />
      </div>
    </div>
  );
}
