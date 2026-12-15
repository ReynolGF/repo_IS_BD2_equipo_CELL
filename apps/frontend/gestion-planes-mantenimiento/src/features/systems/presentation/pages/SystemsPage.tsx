import { Link } from "@tanstack/react-router";
import {
  Activity,
  ArrowUpRight,
  Boxes,
  Download,
  FilterX,
  ShieldAlert,
  TriangleAlert,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Badge } from "#/shared/components/Badge";
import { Button } from "#/shared/components/Button";
import {
  CriticalityBadge,
  EquipmentStatusBadge,
} from "#/shared/components/DomainBadge";
import { PageHeader } from "#/shared/components/PageHeader";
import { Note } from "#/shared/components/Note";
import { PrintFooter, PrintHeader } from "#/shared/components/PrintHeader";
import { SearchInput } from "#/shared/components/SearchInput";
import { ErrorState, LoadingState } from "#/shared/components/States";
import { formatRelative } from "#/shared/utils/formatRelative";
import { useSystems } from "../hooks/useSystems";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/systems.module.css";

export function SystemsPage() {
  const systemsQuery = useSystems();
  const [query, setQuery] = useState("");
  const [line, setLine] = useState("");
  const [status, setStatus] = useState("");
  const [criticality, setCriticality] = useState("");

  const systems = systemsQuery.data ?? [];

  const lineOptions = useMemo(
    () => [
      ...new Map(systems.map((item) => [item.lineId, item.lineName])).entries(),
    ],
    [systems],
  );
  const hasCriticality = systems.some((item) => item.criticality !== null);
  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return systems.filter((item) => {
      const matchesSearch =
        !search ||
        [item.name, item.code ?? "", item.lineName]
          .join(" ")
          .toLowerCase()
          .includes(search);
      return (
        matchesSearch &&
        (!line || item.lineId === line) &&
        (!status || item.status === status) &&
        (!criticality || item.criticality === criticality)
      );
    });
  }, [systems, query, line, status, criticality]);

  const atRisk = systems.filter((item) => item.status === "in-risk").length;
  const stopped = systems.filter((item) => item.status === "stoped").length;
  const highCriticality = systems.filter(
    (item) => item.criticality === "high",
  ).length;
  const hasFilters = Boolean(query || line || status || criticality);

  return (
    <div className={sharedStyles.page}>
      <PrintHeader
        title="Sistemas y equipos"
        subtitle={`${filtered.length} elementos visibles`}
        filters={[
          line
            ? `Línea: ${lineOptions.find(([id]) => id === line)?.[1] ?? line}`
            : "",
          status ? `Estado: ${status}` : "",
          criticality ? `Criticidad: ${criticality}` : "",
        ].filter(Boolean)}
      />
      <PageHeader
        eyebrow="Sistemas y equipos"
        title="El estado operativo de cada elemento"
        description="Tarjetas por sistema/equipo con línea, criticidad y frescura del estado. Abre las lecturas de sensores acotadas al equipo."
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
            <Boxes size={18} aria-hidden="true" />
          </span>
          <div>
            <strong>{systems.length}</strong>
            <span>Sistemas y equipos</span>
          </div>
        </div>
        <div className={styles.stat}>
          <span className={`${styles.statIcon} ${styles.statWarning}`}>
            <TriangleAlert size={18} aria-hidden="true" />
          </span>
          <div>
            <strong>{atRisk}</strong>
            <span>En riesgo</span>
          </div>
        </div>
        <div className={styles.stat}>
          <span className={`${styles.statIcon} ${styles.statDanger}`}>
            <Activity size={18} aria-hidden="true" />
          </span>
          <div>
            <strong>{stopped}</strong>
            <span>Detenidos</span>
          </div>
        </div>
        <div className={styles.stat}>
          <span className={styles.statIcon}>
            <ShieldAlert size={18} aria-hidden="true" />
          </span>
          <div>
            <strong>{hasCriticality ? highCriticality : "N/D"}</strong>
            <span>
              {hasCriticality
                ? "Criticidad alta"
                : "Criticidad no disponible"}
            </span>
          </div>
        </div>
      </div>

      <div className={sharedStyles.toolbar} data-print-hide>
        <div className={sharedStyles.toolbarGroup}>
          <SearchInput
            value={query}
            onChange={setQuery}
            label="Buscar equipos"
            placeholder="Buscar por nombre, código o línea…"
          />
          <select
            className="select"
            style={{ width: "auto" }}
            aria-label="Filtrar por línea"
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
          <select
            className="select"
            style={{ width: "auto" }}
            aria-label="Filtrar por estado operativo"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="">Todos los estados</option>
            <option value="operative">Operativo</option>
            <option value="in-risk">En riesgo</option>
            <option value="stoped">Detenido</option>
          </select>
          <select
            className="select"
            style={{ width: "auto" }}
            aria-label="Filtrar por criticidad"
            value={criticality}
            onChange={(event) => setCriticality(event.target.value)}
            disabled={!hasCriticality}
          >
            {hasCriticality ? (
              <>
                <option value="">Toda criticidad</option>
                <option value="high">Alta</option>
                <option value="medium">Media</option>
                <option value="low">Baja</option>
              </>
            ) : (
              <option value="">Criticidad no brindada por el backend</option>
            )}
          </select>
          {hasFilters ? (
            <Button
              variant="ghost"
              size="small"
              icon={<FilterX size={14} aria-hidden="true" />}
              onClick={() => {
                setQuery("");
                setLine("");
                setStatus("");
                setCriticality("");
              }}
            >
              Limpiar
            </Button>
          ) : null}
        </div>
        <Badge tone="neutral">
          {filtered.length} de {systems.length}
        </Badge>
      </div>

      {systemsQuery.isPending ? (
        <LoadingState label="Cargando equipos…" />
      ) : null}
      {systemsQuery.isError ? (
        <ErrorState
          message="No fue posible cargar los sistemas y equipos."
          onRetry={() => void systemsQuery.refetch()}
        />
      ) : null}

      {systemsQuery.isSuccess ? (
        filtered.length === 0 ? (
          <div className={sharedStyles.panel}>
            <div className={sharedStyles.emptyState}>
              <p className={sharedStyles.emptyTitle}>
                Sin equipos para esos filtros
              </p>
              <p className={sharedStyles.emptyText}>
                Limpia los filtros o busca otro nombre de equipo.
              </p>
            </div>
          </div>
        ) : (
          <div className={styles.equipmentGrid}>
            {filtered.map((item) => (
              <article
                key={item.id}
                className={[
                  styles.equipmentCard,
                  item.status === "in-risk" ? styles.cardWarning : undefined,
                  item.status === "stoped" ? styles.cardDanger : undefined,
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                <header className={styles.cardHeader}>
                  <div>
                    <span className={styles.code}>
                      {item.code ?? "Código no brindado por el backend"}
                    </span>
                    <h2>{item.name}</h2>
                    <p>{item.lineName}</p>
                  </div>
                  <EquipmentStatusBadge status={item.status} />
                </header>

                <div className={styles.cardMeta}>
                  <span>
                    <ShieldAlert size={13} aria-hidden="true" /> Criticidad
                  </span>
                  {item.criticality !== null ? (
                    <CriticalityBadge criticality={item.criticality} />
                  ) : (
                    <span className="hint">
                      {item.criticalityNote ??
                        "Criticidad no brindada por el backend"}
                    </span>
                  )}
                </div>

                <div className={styles.freshness}>
                  <span className={styles.pulseDot} aria-hidden="true" />
                  Estado actualizado {formatRelative(item.statusUpdatedAt)}
                </div>

                <Link
                  to="/sensors"
                  search={{
                    equipment: item.id,
                    line: "",
                    range: "24h",
                    metric: "vibracion",
                  }}
                  className={styles.sensorLink}
                  data-print-hide
                >
                  Ver lecturas de sensores
                  <ArrowUpRight size={14} aria-hidden="true" />
                </Link>
              </article>
            ))}
          </div>
        )
      ) : null}

      <Note>
        La definición, la fuente y la latencia objetivo del estado operativo
        están pendientes. En la demo se muestra la hora de frescura suministrada
        por el servicio; la UI no la calcula como estado oficial.
      </Note>

      <div className="print-only">
        <PrintFooter />
      </div>
    </div>
  );
}
