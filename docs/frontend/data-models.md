# Modelo de datos

Este documento integra el modelo relacional implementado en el backend
(`apps/backend/app/models/`, antes en `docs/modelo-de-datos.md`), los almacenes NoSQL
(MongoDB y Redis, antes en `docs/sensores-y-cache.md`) y los modelos de dominio/DTO del
frontend con sus mapeos.

## 1. Modelo relacional (PostgreSQL 16)

Los nombres del código están en inglés; el informe usaba español.

### 1.1 Glosario informe → código

| Informe | Tabla | Clase SQLAlchemy |
|---|---|---|
| USUARIO | `users` | `User` |
| TECNICO / OPERARIO / JEFE_PLANTA / ADMINISTRADOR | `technician` / `operator` / `plant_manager` / `administrator` | `Technician` / `Operator` / `PlantManager` / `Administrator` |
| LÍNEA_PRODUCCIÓN | `production_line` | `ProductionLine` |
| EQUIPO_SISTEMA | `equipment_system` | `EquipmentSystem` |
| PERTENECE_EQUIPO_LINEA | `equipment_line_membership` | `EquipmentLineMembership` |
| ASIGNADO (operario-línea) | `line_assignment` | `LineAssignment` |
| *(no estaba en el informe v3)* | `line_authorization` | `LineAuthorization` |
| TAREA | `task` | `Task` |
| PLAN | `plan` | `Plan` |
| PERTENECE_TAREA_PLAN | `task_plan_membership` | `TaskPlanMembership` |
| ASIGNACION_PLAN_OPERARIO | `plan_operator_assignment` | `PlanOperatorAssignment` |
| REVISION | `revision` | `Revision` |
| VALIDACION | `validation` | `Validation` |
| INTERVENCION | `intervention` | `Intervention` |
| REINSPECCION | `reinspection` | `Reinspection` |

### 1.2 Diagrama entidad-relación (simplificado)

```mermaid
erDiagram
    USERS ||--o| TECHNICIAN : "perfil"
    USERS ||--o| OPERATOR : "perfil"
    USERS ||--o| PLANT_MANAGER : "perfil"
    USERS ||--o| ADMINISTRATOR : "perfil"
    USERS {
      int id_user PK
      string name
      string email UK
      string occupation
      bool is_active
      string password_hash
    }
    TECHNICIAN ||--o{ TASK : "crea"
    TECHNICIAN ||--o{ PLAN : "crea"
    TECHNICIAN ||--o{ VALIDATION : "valida"
    TECHNICIAN ||--o{ LINE_AUTHORIZATION : "autorizado"
    TECHNICIAN ||--o{ REINSPECTION : "apoyo/resuelve"
    PRODUCTION_LINE ||--o{ EQUIPMENT_LINE_MEMBERSHIP : contiene
    EQUIPMENT_SYSTEM ||--o{ EQUIPMENT_LINE_MEMBERSHIP : pertenece
    PRODUCTION_LINE ||--o{ LINE_ASSIGNMENT : asigna
    OPERATOR ||--o{ LINE_ASSIGNMENT : asignado
    PRODUCTION_LINE ||--o{ LINE_AUTHORIZATION : autoriza
    PRODUCTION_LINE ||--o{ PLAN : "linea del plan"
    EQUIPMENT_SYSTEM ||--o{ TASK : "equipo de la tarea"
    TASK ||--o{ TASK_PLAN_MEMBERSHIP : incluida
    PLAN ||--o{ TASK_PLAN_MEMBERSHIP : contiene
    PLAN ||--o{ PLAN_OPERATOR_ASSIGNMENT : asignado
    OPERATOR ||--o{ PLAN_OPERATOR_ASSIGNMENT : ejecuta
    PLAN ||--o{ VALIDATION : validado
    PLAN ||--o{ REVISION : revisado
    PLAN ||--o{ INTERVENTION : registra
    OPERATOR ||--o{ INTERVENTION : registra
    TASK ||--o{ INTERVENTION : sobre
    INTERVENTION ||--o{ REINSPECTION : solicita
    OPERATOR ||--o{ REINSPECTION : solicita
```

> El diagrama es orientativo sobre las relaciones descritas en el modelo y los servicios;
> las columnas exactas y restricciones están en `apps/backend/app/models/*.py` y en la
> migración `alembic/versions/3f1c2a9d7b10_esquema_inicial.py` (y migraciones
> posteriores si existen).

### 1.3 Enumeraciones (`app/db/enums.py`)

| Enum | Valores | Notas de traducción a UI |
|---|---|---|
| `Occupation` | `technician`, `operator`, `plant_manager`, `administrator` | `plant_manager`→`boss`; `administrator`→`admin`. |
| `Shift` | `morning`, `afternoon`, `night` | Etiquetas `Mañana`, `Tarde`, `Noche`. |
| `OperationalStatus` | `operational`, `under_maintenance`, `faulty`, `stopped` | UI: `operational`→`operative`; `under_maintenance`/`faulty`→`in-risk`; `stopped`→`stoped` (grafía del código frontend). |
| `TaskType` | `preventive`, `corrective`, `predictive` | Igual en UI. |
| `Criticality` | `low`, `medium`, `high` | Igual en UI. |
| `PlanStatus` | `generated`, `validated`, `approved`, `rejected`, `in_execution`, `completed` | UI: `borrador`, `pendiente-revision`, `aprobado`, `rechazado`, `en-ejecucion`, `completado`; `asignado` es derivado en UI. |
| `InterventionResult` | `fulfilled`, `partial`, `unfulfilled` | UI: `conforme`, `con-observaciones`, `no-ejecutada`. |
| `DecisionRevision` | `approve`, `request_new_plan` | UI: `aprobar`, `rechazar`. |
| `ReinspectionStatus` | `pending`, `attended` | UI: `pendiente`, `atendida` (únicos estados; la UI ya no define `cerrada`). |
| `ManualResult` | `confirmed`, `corrected`, `discarded` | Igual en UI. |
| `SensorType` | `temperature`, `vibration`, `pressure` | Solo MongoDB; igual en UI. |

### 1.4 Borrados y baja lógica

- Todas las claves foráneas usan `ON DELETE RESTRICT`: no se puede borrar una fila
  mientras otra la referencie. PostgreSQL lanza error de FK → SQLAlchemy `IntegrityError`
  → el servicio responde 409.
- **Los usuarios no se eliminan.** `technician.id_user`, `operator.id_user`,
  `plant_manager.id_user` y `administrator.id_user` son `NOT NULL`, `UNIQUE` y
  `ON DELETE RESTRICT`. La baja se hace con `users.is_active = FALSE`.
  - No existen subtipos huérfanos; los reportes pueden hacer `JOIN` con `users`.
  - El correo de un usuario dado de baja sigue ocupado.
  - La API no ofrece endpoint para eliminar usuarios.
- Dependencias que bloquean el borrado (ejemplos con técnico): tareas creadas, planes
  creados, validaciones, reinspecciones como apoyo o resueltas, autorizaciones en líneas.
  Basta una dependencia para bloquear.
- Las tablas puente (`task_plan_membership`, `equipment_line_membership`,
  `line_assignment`, `line_authorization`, `plan_operator_assignment`) sí se pueden
  borrar explícitamente si nada las referencia (por ejemplo, `DELETE
  /lines/{id}/operators/{id}`, `DELETE /lines/{id}/equipment/{id}`, `DELETE
  /lines/{id}/authorizations/{id}`, quitar asignación de plan).
- `ON UPDATE CASCADE` se conserva en las FK que lo tenían (poco relevante con PK
  autoincrementales).

Reglas de baja (`users.is_active`): login 403, tokens previos 401, sin permisos nuevos,
excluido de listas de candidatos, reportes históricos no filtran por `is_active`; si es
operario, se desasignan planes no finalizados y líneas; un admin no puede desactivarse;
el correo permanece ocupado.

### 1.5 Reglas que no puede imponer la base de datos (viven en servicios)

- `plan.id_creator_technician` debe tener `can_generate = TRUE` (la FK solo exige que la
  fila exista en `line_authorization`).
- Quien valida un plan debe tener `can_validate = TRUE` en la línea.
- Las tareas de un plan deben pertenecer a equipos que cubra la línea.
- Un operario solo recibe planes de líneas en las que está asignado y solo registra
  intervenciones de planes que tiene asignados.
- `total_task_count` debe coincidir con el número de tareas del plan y debe haber al menos
  una.
- Transiciones válidas de estado del plan (`plan_states.py`).
- Restricciones de porcentajes (suma redondeada 99-101), cobertura
  (`1 ≤ system_coverage ≤ total_task_count`), unicidad de tareas normalizada por
  equipo/tipo, y no duplicar dos asignaciones del mismo operario el mismo día.

### 1.6 Reglas de negocio con reflejo en datos

| Regla | Implementación |
|---|---|
| `cobertura_sistemas` = número de sistemas distintos | `plan.system_coverage`; `CHECK 1 ≤ system_coverage ≤ total_task_count`. UI lo muestra como `% = round(system_coverage / total_task_count * 100)`. |
| Porcentajes por tipo | `plan.preventive_percentage`, `corrective_percentage`, `predictive_percentage` enteros; suma 99-101 (CHECK/validación). |
| Doble asignación de plan | PK `(id_operator, assignment_date)` en `plan_operator_assignment`; 409 con el otro plan. |
| Duplicados de tarea | Normalización de texto por equipo y tipo (`app/core/text.py`); restricción única `uq_task_equipment_type_desc` como defensa. |
| Una validación por plan | Solo en estado `generated`; una revisión solo en `validated`. |
| Plan rechazado | Estado `rejected` final; se desasigna a operarios; tareas y revisión siguen consultables. |
| Reinspección | Sin dos pendientes por intervención; la resolución no modifica la intervención original. |
| Historial de estados operativos | Solo se guarda el estado vigente (`equipment_system.operational_status`, `status_date`); el histórico de sensores está en MongoDB. |

### 1.7 Migraciones (Alembic)

Desde `apps/backend`, con PostgreSQL levantado (`docker compose up -d postgres`):

```bash
alembic revision --autogenerate -m "describe el cambio"   # revisar el archivo antes de aplicarlo
alembic upgrade head                                       # aplica migraciones (también lo hace el contenedor api al arrancar)
alembic downgrade base                                     # deshace todo (solo en desarrollo; borra datos)
alembic current                                            # versión aplicada
alembic check                                              # falla si modelos y migraciones difieren
```

Regla del equipo: **todo cambio en `app/models/` va acompañado de su migración en el mismo
PR.** La prueba `tests/integration/test_migrations.py` compara el esquema generado por la
migración inicial con los modelos. La primera migración es
`3f1c2a9d7b10_esquema_inicial.py`.

## 2. Almacenes NoSQL

### 2.1 MongoDB 7 — lecturas de sensores

- Base `MONGO_DB_NAME` (por defecto `mantenimiento`), URL `MONGO_DB_URL`.
- **Colección `sensor_readings` (time-series, solo adición; nunca se borra):**

```json
{
  "measured_at": "2026-11-01T10:00:00Z",
  "meta": { "id_equipment": 12, "sensor_type": "temperature" },
  "value": 70.5
}
```

- Se crea con `timeseries={timeField:"measured_at", metaField:"meta", granularity:"minutes"}`
  la primera vez que se guarda un lote (idempotente). Granularidad ajustable en
  `TIMESERIES_OPTIONS` (`app/repositories/sensors.py`).
- Índice compuesto `ix_reading_equipment_sensor_moment` sobre
  `(meta.id_equipment, meta.sensor_type, measured_at)` (requiere MongoDB 5.0+; el
  proyecto usa `mongo:7`).
- **Sin índice único** (las series temporales no lo admiten): la unicidad lógica
  `(id_equipment, sensor_type, measured_at)` la comprueba la aplicación antes de insertar
  (descarta repetidas del lote y existentes con una consulta `$in`). Dos lotes idénticos
  simultáneos podrían duplicar lecturas; los agregados las contarían dos veces.
- No se pueden modificar lecturas (histórico de solo adición).
- `id_equipment` es referencia lógica: la aplicación comprueba en PostgreSQL que el equipo
  exista (404 si no).
- **Colección `sensor_readings_rejected` (normal):** `{id_equipment, received_at, reason, raw}`.
- **Migración desde la versión anterior** (colección normal con índice único): si
  `sensor_readings` ya existe como colección normal, la API lo indica con un error; se
  migra con `python -m app.scripts.migrate_sensor_readings` (renombra la vieja a
  `sensor_readings_old`, crea la serie temporal y copia las lecturas; no borra nada).

**Validación por lectura (no por lote):** una lectura incorrecta no hace fallar el lote;
se guarda en `sensor_readings_rejected` y se cuenta en `rejected`.

| Regla | Detalle |
|---|---|
| Tipo | `temperature`, `vibration` o `pressure`. |
| Fecha y hora | ISO 8601 con zona horaria; no más de 5 min en el futuro; normalizada a UTC y recortada a milisegundos. |
| Valor | Número finito (no texto ni booleano) dentro del rango plausible. |
| Rangos | Temperatura −100 a 2000 °C; vibración 0 a 500 mm/s; presión 0 a 100 000 kPa. |
| Unidades | Los valores llegan ya convertidos a °C, mm/s y kPa. |
| Repetidas | Mismo equipo + sensor + instante: se ignoran y se cuentan en `duplicates`. |

### 2.2 Redis 7 — caché de estado operativo

- Fuente de verdad: PostgreSQL (`equipment_system.operational_status`, `status_date`).
- **Clave:** `equipment:status:{id_equipment}`; valor JSON
  `{id_equipment, operational_status, status_date}`; caducidad 300 s
  (`DEFAULT_TTL_SECONDS`).
- **Lectura (cache-aside):** si está en Redis se responde `source: "cache"`; si falta o
  expiró se lee de PostgreSQL, se guarda en Redis y se responde `source: "database"`.
- **Escritura:** `PUT /equipment/{id}/status` confirma en PostgreSQL y luego actualiza la
  caché; borrar un equipo invalida su clave.
- **Tolerancia a fallos:** si Redis no responde se registra advertencia y se continúa con
  PostgreSQL.
- **Límite conocido:** si alguien cambia la fila fuera de la API, la caché muestra el
  valor anterior hasta 5 minutos.
- `GET /lines/{id}/equipment-status` usa `MGET` y consulta PostgreSQL solo para las
  claves faltantes.

## 3. Modelos de dominio del frontend

Los modelos de dominio viven en `features/*/domain/**` y usan camelCase; los DTO de la
API usan snake_case.

### 3.1 Tipos compartidos (`shared/types/domain.ts`, `shared/types/ui.ts`)

| Tipo | Valores |
|---|---|
| `TaskType` | `preventive` \| `corrective` \| `predictive` |
| `Criticality` | `low` \| `medium` \| `high` |
| `EquipmentStatus` | `operative` \| `in-risk` \| `stoped` |
| `SensorMetric` | `temperature` \| `vibration` \| `pressure` |
| `InterventionResult` | `conforme` \| `con-observaciones` \| `no-ejecutada` |
| `PlanStatus` | `borrador` \| `pendiente-revision` \| `rechazado` \| `aprobado` \| `asignado` \| `en-ejecucion` \| `completado` |
| `BadgeTone` | `neutral` \| `info` \| `success` \| `warning` \| `danger` \| `primary` \| `accent` |

Mapas de etiquetas: `TASK_TYPE_LABELS`, `CRITICALITY_LABELS`, `EQUIPMENT_STATUS_LABELS`,
`SENSOR_METRIC_LABELS`, `INTERVENTION_RESULT_LABELS`, `PLAN_STATUS_LABELS`,
`PLAN_STATUS_TONES`.

### 3.2 Modelos por feature

| Feature | Modelo de dominio | Campos principales | Origen / mapeo |
|---|---|---|---|
| auth | `Session`, `SessionUser` | `user{id,name,email,role,lineIds,generateLineIds?,validateLineIds?,technicianId?,operatorId?}`, `issuedAt`, `expiresAt` | `loginMapper(UserAPI, LineAccess)` |
| dashboard | `DashboardSummary` | KPIs (`activePlans`, `pendingReview`, `inExecution`, `compliance`, `equipmentAtRisk`, `openReinspections`, `totalTasks`, `totalEquipment`), `activity[]`, `pipeline[]`, `priorityPlans[]`, `equipmentAlerts[]`, `recentInterventions[]`, `lines[]` | `DashboardMapper.toDomain` |
| lines | `Line`, `LineSystemSummary` | `id`, `name`, `process`, `equipment[]`, `equipmentCount`, `atRiskCount`, `activePlans`, `compliance` | `LineMapper.toDomain(api, activePlans, compliance)` |
| systems | `System` | `id`, `name`, `description`, `lineId`, `lineName`, `lineIds[]`, `lineNames[]`, `criticality`, `status`, `statusUpdatedAt` | `SystemMapper.toDomain(api, lines, criticality)` |
| tasks | `Task` | `id`, `title(null)`, `description`, `systemId`, `systemName`, `lineId`, `lineName`, `type`, `criticality`, `createdById`, `createdByName`, `duration(null)`, `timesExecuted`, `createdAt(null)`, `usageCount` | `TaskMapper.toDomain` |
| operators | `Operator` | `id`, `name`, `email`, `isActive`, `age`, `shiftId`, `shiftName`, `lineIds[]`, `lineNames[]`, `compliance`, `assignedPlans`, `reinspections` | `OperatorMapper.toDomain` |
| technicians | `Technician`, `TechnicianLineAuthorization` | `id`, `name`, `specialty`, `email`, `isActive`, `lineIds[]`, `lineNames[]`, `authorizations[{lineId, lineName, canGenerate, canValidate}]`, `canGenerate`/`canValidate` (agregados `every`, compatibilidad), `activePlans`, `createdTasks` | `TechnicianMapper.toDomain` |
| shifts | `Shift` | `id`, `name`, `operators[{id,name,compliance}]`, `lineNames[]`, `activePlans`, `averageCompliance`, `reinspections` | `ShiftMapper.fromRecords` |
| plans | `Plan`, `PlanTask`, `PlanReview`, `PlanValidation`, `PlanAssignedOperator` | `id`, `code`, `lineId`, `lineName`, `createdAt`, `createdByName`, `status`, `criticality`, `parameters{preventiveShare, correctiveShare, predictiveShare, systemCoverage(% ), totalTasks}`, `progress`, `tasks[]`, `reviews[]`, `assignedOperators[]`, `validations[]` | `PlanMapper.toDomain(detail, interventions, assignments)` |
| execution | `ExecutionPlan`, `ExecutionTask`, `ExecutionIntervention`, `ExecutionReinspection`, `OperatorLinePlans`, `OperatorLine`, `SupportTechnician` | Plan: `id`, `code`, `lineName`, `status` (`asignado`/`en-ejecucion`/`completado`), `progress`, `tasks[]`, `operators[]`, `reinspections[]`; tarea: `completed`, `assigneeId?`, `result?`, `notes?`, `completedAt?`; reinspección: `status` (`pendiente`/`atendida`), `manualResult?`, `supportTechnicianName?`, `resolverTechnicianName?`, `createdAt`, `closedAt?` | `ExecutionMapper` |
| sensores | `SensorSeries`, `LiveSensorSnapshot`, `SystemReading`, `RejectedReading`, `ReadingStatsRow`, `SystemOperationalStatus`, `IngestReadingInput/Result` | Ver §3.3 | `SensorService` / `SensorReadingService` (mappers locales) |
| reports | `GeneratedPlanReport`, `ExecutedTaskReport`, `ValidatedPlanReport`, `OperatorSeverityReport`, `PlanPerformanceReport`, `CriticalityReinspectionReport`, `ReportFilter` y sus filas | `ReportFilter { lineId?, lineIds?, days }`: `lineIds` acota las líneas visibles para técnico/operario (lo añade `useReportContext`). Ver `features/reports/domain/entities/reports.ts` y [`functional-modules.md`](./functional-modules.md#12-reportes-reports) | Módulos `infrastructure/reports/*` y reportes JSON del backend |

### 3.3 Modelos de sensores

```ts
SensorSeries { id, systemId, systemName, systemCode: null, lineId, lineName, metric, unit, threshold, points[{timestamp: Date, value}] }
LiveSensorSnapshot { timestamp: Date, systems: [{ systemId, metrics: Partial<Record<SensorMetric, LiveSensorReading>> }] }
LiveSensorReading { seriesId, value, unit, threshold, status: "normal"|"warning"|"critical", updatedAt: Date }
SystemReading { idSystem, sensorType, measuredAt: Date, value }
RejectedReading { idSystem, receivedAt: Date, reason, raw }
ReadingStatsRow { idSystem, sensorType, periodStart: Date|null, count, min, max, avg }
SystemOperationalStatus { idSystem, operationalStatus, statusDate: Date, source: "database"|"cache" }
IngestReadingInput { sensor_type, measured_at, value }
IngestReadingsResult { accepted, duplicates, rejected }
```

Umbrales de UI (definidos en frontend, no expuestos por el backend):
`SENSOR_METRIC_THRESHOLDS = { temperature: 75, vibration: 4.5, pressure: 700 }` y estados:

| Métrica | Normal | Warning | Critical |
|---|---|---|---|
| Temperatura (°C) | < 75 | 75–89 | ≥ 90 |
| Vibración (mm/s) | < 4.5 | 4.5–7.1 | > 7.1 |
| Presión (kPa) | 500–700 | 400–500 o 700–800 | < 400 o > 800 |

La misma regla se usa en `calculateCriticality.ts` para la criticidad de equipos (la mayor
de las tres urgencias; `null` si falta alguna lectura).

### 3.4 Crítica de entidades

Las entidades de reportes (`features/reports/domain/entities/reports.ts`) son el modelo
de dominio más extenso (filas, gráficos, resúmenes, secciones por línea, brechas,
correlaciones). Se construyen a partir de las respuestas del backend (reportes JSON
`line-plans`, `lines-comparison`, `top-tasks`, `operator-performance`,
`criticality-performance`, `top-non-compliance`, `reinspection-vs-shift` según el rol, y
datos base de planes/intervenciones para admin/jefe), siempre acotadas por
`ReportFilter.lineIds` cuando el rol no ve todas las líneas. Se describen en
[`functional-modules.md`](./functional-modules.md#12-reportes-reports).

## 4. Compatibilidad y validación

- Las respuestas de la API se validan con Zod (`*Api.schema.ts` / `*api.schema.ts`); un
  cambio de contrato en el backend que añada campos obligatorios, cambie tipos o elimine
  campos usados produce `ValidationError` en el frontend.
- Los esquemas Zod del frontend duplican parte del contrato (por ejemplo `UserAPI`,
  `PlanDetailAPI`, `ReinspectionAPI`, `Report`); deben mantenerse alineados con
  `apps/backend/app/schemas/*.py` y `/openapi.json`.
- Los formularios validan con esquemas propios (`application/schemas`) que reflejan las
  reglas del backend (longitudes, porcentajes 99-101, cobertura ≤ total, notas y motivos
  obligatorios, etc.).
