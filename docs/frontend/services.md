# Servicios y capa de acceso a datos

Este documento describe la capa de servicios del frontend (HTTP, repositorios, casos de
uso, mappers, estrategias PDF) y resume los servicios del backend que respaldan cada
operación.

## 1. Infraestructura HTTP del frontend

### 1.1 `HttpClient` (`src/shared/http/httpClient.ts`)

Cliente Axios configurado en `src/app/httpClient.ts` con
`sessionStorageTokenStorage`.

- **Base URL:** `env.VITE_API_URL` sin barra final (por defecto `http://localhost:8000`),
  validada en `shared/config/env.ts` con Zod (`http:`/`https:`).
- **Cabeceras:** `Content-Type: application/json` por defecto.
- **Autenticación:** si `auth = true` (valor por defecto en todos los métodos), lee el
  token de `TokenStorage` y añade `Authorization: Bearer <token>`; además envía
  `withCredentials: auth`.
- **Métodos:** `get<T>`, `getBlob` (respuesta `blob`, usada para PDFs), `post<T>`,
  `put<T>`, `patch<T>`, `delete<T>`.
- **Manejo de 401:** en peticiones autenticadas, limpia los tokens, llama a
  `onSessionExpired` (por defecto `window.dispatchEvent(new CustomEvent("mantenia:session-expired"))`)
  y lanza `SessionExpiredError`.
- **Traducción de errores de Axios:**
  - `ECONNABORTED`/`ETIMEDOUT` → `TimeoutError`.
  - Sin `response` → `NetworkError`.
  - Con `response` → `ApiError(status, message, body)`; el mensaje se extrae de
    `detail` (cadena), del primer elemento de `detail` (lista de validación de FastAPI) o
    de `message`.
  - `getBlob`: si el cuerpo de error llega como `Blob` (PDF), intenta parsearlo como JSON
    para extraer el mensaje.

### 1.2 `BaseHttpService` (`src/shared/http/BaseHttpService.ts`)

Clase abstracta de la que heredan los servicios. Expone `protected http: HttpClient` y
helpers que delegan en `HttpClient` y validan la respuesta con Zod mediante
`validateSchema`:

| Helper | Verbo | Devuelve |
|---|---|---|
| `getValidated(url, schema, auth = true)` | GET | `z.output<schema>` |
| `postValidated(url, body, schema, auth = true)` | POST | `z.output<schema>` |
| `patchValidated(...)` | PATCH | `z.output<schema>` |
| `putValidated(...)` | PUT | `z.output<schema>` |
| `getBlob(url, auth = true)` | GET blob | `AxiosResponse<Blob>` |
| `deleteRequest(url, auth = true)` | DELETE | `void` |

Si la respuesta no cumple el esquema, `validateSchema` lanza `ValidationError` con el
primer mensaje de Zod y los issues en `details`.

### 1.3 Validación de respuestas y entrada

- **Respuestas:** esquemas `*Api.schema.ts` / `*api.schema.ts` en
  `features/*/infrastructure/schemas` (Zod).
- **Entrada de casos de uso:** esquemas en `features/*/application/schemas` o
  `application/dto`, aplicados con `validateSchema` dentro de los casos de uso.
- **Formularios:** `validateForm(schema, input)` en componentes devuelve
  `{ success, data }` o `{ success: false, errors, message }`; `fieldError(errors, field)`
  lee el mensaje de un campo.

## 2. Composition roots y casos de uso

Cada feature exporta un objeto de casos de uso desde `features/<dominio>/composition.ts`:

```ts
export const lineUseCases = createLineUseCases(new LineService(httpClient));
```

| Feature | Composition | Servicio instanciado | Casos de uso / métodos |
|---|---|---|---|
| auth | `features/auth/composition.ts` | `AuthService(httpClient, sessionStorageTokenStorage)` | `authUseCases.login(request)`, `logout()` |
| dashboard | `features/dashboard/composition.ts` | `DashboardService(httpClient)` | `dashboardUseCases.getSummary(scope)` |
| lines | `features/lines/composition.ts` | `LineService(httpClient)` | `getLines`, `getLine`, `createLine`, `updateLine`, `deleteLine` |
| systems | `features/systems/composition.ts` | `SystemService(httpClient)` | `getSystems`, `getSystem`, `createSystem`, `updateSystem`, `deleteSystem` |
| tasks | `features/tasks/composition.ts` | `TaskService(httpClient)` | `getTasks`, `getTask`, `createTask`, `updateTask`, `deleteTask` |
| shifts | `features/shifts/composition.ts` | `ShiftService(httpClient)` | `getShifts` |
| operators | `features/operators/composition.ts` | `OperatorService(httpClient)` | `getOperators`, `getOperator`, `createOperator`, `updateOperator`, `deleteOperator` |
| technicians | `features/technicians/composition.ts` | `TechnicianService(httpClient)` | `getTechnicians`, `getTechnician`, `createTechnician`, `updateTechnician`, `deleteTechnician` |
| plans | `features/plans/composition.ts` | `PlanService(httpClient)` | `getPlans`, `getPlan`, `generatePlan`, `validatePlan`, `reviewPlan`, `assignPlan` |
| execution | `features/execution/composition.ts` | `ExecutionService(httpClient)` | `listExecutionPlans`, `getOperatorOverview`, `completeExecutionPlan`, `recordIntervention`, `listPlanInterventions`, `requestInterventionReinspection`, `listCompatReinspections`, `getCompatReinspection`, `resolveReinspection`, `getSupportTechnicians` |
| sensores | `features/sensores/composition.ts` | `SensorService(httpClient)` + `SensorReadingService(httpClient)` | `sensorUseCases.getLiveSensors/getSensorSeries`; `sensorReadingUseCases.*` |
| reports | `features/reports/composition.ts` | `ReportService(httpClient)` (crea `ReportGateway`) | `getGeneratedPlans`, `getMostExecutedTasks`, `getValidatedPlans`, `getOperatorSeverity`, `getPlanPerformance`, `getCriticalityReinspection`, `exportReportPdf` |

Los casos de uso con validación Zod: líneas, sistemas, tareas, operarios, técnicos,
planes, ejecución (intervenciones/reinspecciones) y sensores. `dashboard`, `shifts` y
`reports` delegan principalmente la validación en los esquemas de respuesta
(`getValidated`) y en el filtro de reportes (`reportFilterSchema`).

## 3. Servicios del frontend en detalle

### 3.1 `AuthService` (`features/auth/infrastructure/services/authService.ts`)

Implementa `AuthRepository`:

1. `POST /auth/login` (sin Authorization) con `{ email, password }`; si responde 401
   lanza `InvalidCredentialsError`; valida `loginResponseSchema`.
2. Guarda `access_token` en `TokenStorage`.
3. `GET /auth/me` → valida `userApiSchema`.
4. `loadLineAccess(occupation)`:
   - técnico → `GET /technicians/me/authorizations` → `lineIds`, `generateLineIds`
     (`can_generate`), `validateLineIds` (`can_validate`);
   - operario → `GET /operators/me/lines` → `lineIds`;
   - jefe/admin → `GET /lines?limit=200` → `lineIds`.
   Si esta carga falla, devuelve `{ lineIds: [] }` sin invalidar la sesión.
5. Calcula `issuedAt`/`expiresAt` (`expires_in * 1000`) y devuelve `Session` con
   `loginMapper(me, access)`.
6. Si falla algo después de guardar el token, lo limpia (`clearTokens`).

`logout()` solo limpia el token local.

### 3.2 `DashboardService` (`features/dashboard/infrastructure/services/DashboardService.ts`)

Construye el resumen del panel agregando varias fuentes:

1. `loadPlans(scope)`: `GET /operators/me/plans` para operario (deduplicado por
   `id_plan`); `GET /plans?limit=200` para el resto.
2. `loadLines(scope)`: `GET /lines?limit=200`; para roles distintos de admin/jefe filtra
   las líneas a `scope.lineIds` (técnico: autorizadas; operario: asignadas), de modo que
   las métricas y alertas del panel solo reflejan líneas visibles.
3. `loadOpenReinspections()`: `GET /reinspections?status=pending&limit=1` (lee `total`;
   si falla devuelve 0).
4. `loadTotalTasks(scope)`: `null` para operario; para el resto suma `total` de
   `GET /lines/{id}/tasks?limit=1` (para técnico filtra líneas por
   `GET /technicians/me/authorizations`).
5. `loadInterventions(plans)`: hasta 30 planes recientes en `approved`, `in_execution` o
   `completed`; `GET /plans/{id}/interventions` con `Promise.allSettled` (los fallos se
   omiten).
6. `DashboardMapper.toDomain` agrega KPIs, actividad de 7 días, pipeline, planes
   prioritarios, alertas, intervenciones recientes y estado por línea.

### 3.3 `LineService` (`features/lines/infrastructure/services/LineService.ts`)

- `getAllLines()`: `GET /lines?limit=200` + `loadLineStats()`.
- `getLineById(id)`: `GET /lines/{id}` + `loadLineStats()`.
- `loadLineStats()`: `GET /plans?limit=200`; si devuelve 403 (operario) usa
  `GET /operators/me/plans`. Cuenta planes activos (`approved`/`in_execution`) por línea y
  consulta `GET /plans/{id}/interventions` para planes en `approved`/`in_execution`/
  `completed`, calculando `cumplimiento = fulfilled / total` redondeado (0 % sin datos).
- `createLine`: `POST /lines` con `{ name, production_process }`.
- `updateLine`: `PATCH /lines/{id}` con solo los campos presentes (`name`,
  `production_process`).
- `deleteLine`: `DELETE /lines/{id}`.

### 3.4 `SystemService` (`features/systems/infrastructure/services/SystemService.ts`)

- `getAllSystems({ includeCriticality = true })`: `GET /equipment?limit=200` +
  `GET /lines?limit=200`; por cada equipo consulta `GET /equipment/{id}/readings?limit=300`
  si `includeCriticality`, toma la primera lectura (más reciente) de cada `sensor_type` y
  evalúa `evaluateSensorCriticality` (si falla o faltan magnitudes → `null`).
- `getSystemById(id)`: `GET /equipment/{id}` + líneas + criticidad.
- `createSystem`: `POST /equipment` y, si hay `lineId`, `PUT /lines/{lineId}/equipment/{id}`.
- `updateSystem`: `PATCH /equipment/{id}`; si se envía `lineId`, lee las líneas actuales
  del equipo y sincroniza (`""` quita de todas; una línea quita de las demás y asocia la
  destino).
- `deleteSystem`: `DELETE /equipment/{id}`.

### 3.5 `TaskService` (`features/tasks/infrastructure/services/TaskService.ts`)

- `getAllTasks()`: líneas visibles (`GET /lines?limit=200`), filtradas por
  `GET /technicians/me/authorizations` cuando el endpoint responde (para admin/jefe falla
  y no filtra); consulta `GET /lines/{id}/tasks?limit=200` por línea (ignora 403/404),
  deduplica por `id_task` y enriquece con métricas.
- `loadMetrics()`: `GET /plans?limit=200` y, por plan, `GET /plans/{id}` (para contar usos
  por tarea) y `GET /plans/{id}/interventions` (para contar ejecuciones); si no hay acceso
  a planes devuelve `null` (la UI muestra 0).
- `getTaskById(id)`: `GET /tasks/{id}` + línea del equipo + métricas.
- `createTask`: `POST /tasks` con `{ description, type, criticality_level, id_equipment }`.
- `updateTask`: `PATCH /tasks/{id}` con los campos presentes.
- `deleteTask`: `DELETE /tasks/{id}`.
- No usa `GET /tasks` (que en el backend lista solo las tareas propias del técnico).

### 3.6 `ShiftService` (`features/shifts/infrastructure/services/ShiftService.ts`)

No existe `/shifts` en el backend: el turno es `operator.shift`.

1. `GET /lines?limit=200`.
2. `GET /lines/{id}/operators` por línea (tolera errores por rol) y
   `GET /users?occupation=operator&limit=200` (solo admin; si falla devuelve `[]`).
3. Agrupa por `id_operator` en `records` (nombre, turno, líneas).
4. Métricas por operario: `GET /plans?limit=200` (si falla `[]`); por cada plan:
   `GET /plans/{id}`, `/interventions`, `/assignments` (errores → `null`/`[]`);
   `GET /reinspections?limit=200&offset=…` paginado hasta 50 páginas.
   - Planes activos: planes `approved`/`in_execution` asignados al operario.
   - Cumplimiento: tareas distintas del plan con intervención del operario / total de
     tareas de sus planes asignados.
   - Reinspecciones: conteo por `id_operator` en reinspecciones.
5. `ShiftMapper.fromRecords` genera un `Shift` por turno con al menos un operario
   (orden alfabético, promedio de cumplimiento, unión de planes activos y líneas).

### 3.7 `OperatorService` (`features/operators/infrastructure/services/OperatorService.ts`)

- `loadSources()`: intenta `GET /users?occupation=operator&limit=200`; si responde 403
  (jefe), recorre `GET /lines?limit=200` y `GET /lines/{id}/operators` para reconstruir
  operarios (sin email ni edad). Para admin, añade líneas con
  `GET /operators/{id_operator}/lines`.
- `getAllOperators()`: planes (`GET /plans?limit=200`), asignaciones por plan
  (`GET /plans/{id}/assignments`), reinspecciones (`GET /reinspections?limit=200`,
  primera página) y cumplimiento por operario leyendo detalle e intervenciones de los
  planes asignados.
- `createOperator`: `POST /users` con `occupation: "operator"` y asigna líneas con
  `PUT /lines/{lineId}/operators/{id_operator}`.
- `updateOperator`: busca el usuario en `/users?occupation=operator&limit=200`, aplica
  `PATCH /users/{id_user}` y sincroniza líneas añadiendo o eliminando asignaciones.
- `deleteOperator`: baja lógica `PATCH /users/{id_user}` `{ is_active: false }`.
- `getOperatorById`: filtra la lista completa de `getAllOperators()`.

### 3.8 `TechnicianService` (`features/technicians/infrastructure/services/TechnicianService.ts`)

- `getAllTechnicians()`: `GET /users?occupation=technician&limit=200`, líneas, planes,
  tareas por línea (`GET /lines/{id}/tasks?limit=200`) y autorizaciones por técnico
  (`GET /technicians/{id_technician}/authorizations`).
- `createTechnician`: `POST /users` con `occupation: "technician"` y `PUT
  /lines/{id_line}/authorizations/{id_technician}` por cada autorización por línea
  (`authorizations: [{lineId, canGenerate, canValidate}]`); si solo llega el DTO agregado
  (`lineIds` + `canGenerate`/`canValidate`) lo aplica a todas las líneas.
- `updateTechnician`: busca usuario en `/users`, `PATCH /users/{id_user}` y sincroniza
  autorizaciones por línea: `syncAuthorizationEntries` compara las actuales con las
  deseadas y solo hace `PUT` en líneas nuevas o con permisos distintos y `DELETE` en las
  retiradas (no reescribe las que no cambian).
- `deleteTechnician`: baja lógica `PATCH /users/{id_user}` `{ is_active: false }`.
- `getTechnicianById`: filtra `getAllTechnicians()`.

### 3.9 `PlanService` (`features/plans/infrastructure/services/PlanService.ts`)

- `getAllPlans()`: `GET /plans?limit=200` y `getPlanById` por cada plan.
- `getPlanById(id)`: en paralelo `GET /plans/{id}`, `GET /plans/{id}/interventions`
  (fallo → `[]`) y `GET /plans/{id}/assignments` (fallo → `null`). `PlanMapper.toDomain` deriva
  `asignado` con `is_assigned` del plan (aunque las asignaciones sean `null`) o con las asignaciones visibles.
- `generatePlan`: `POST /plans/generate` con `id_line`, `criticality_level`, porcentajes,
  `system_coverage`, `total_task_count` y opcionales `id_origin_revision`, `task_ids`,
  `strategy`; recarga el detalle.
- `validatePlan`: `POST /plans/{id}/validate` con `{ observations }` (solo se incluye si
  está definido).
- `reviewPlan`: `POST /plans/{id}/review` con `decision` (`approve`/`request_new_plan`) y
  `observations`/`new_generation_criteria` solo si están definidos (payload limpio).
- `assignPlan`: `POST /plans/{id}/assignments` con `id_operator`, `assignment_date`.

### 3.10 `ExecutionService` (`features/execution/infrastructure/services/ExecutionService.ts`)

Implementa `ExecutionRepository` sin endpoints `/execution/*`:

| Método | Endpoints | Notas |
|---|---|---|
| `list(scope)` | operario: `GET /operators/me/plans`, `GET /plans/{id}`, `GET /plans/{id}/interventions`; otros: `GET /plans` paginado (filtra `approved`/`in_execution`/`completed`), detalle, intervenciones y asignaciones (solo admin/jefe); `GET /reinspections` paginado | Adjunta todas las reinspecciones a cada plan por `id_plan`. |
| `completePlan(planId)` | `POST /plans/{id}/complete`, luego intervenciones, asignaciones y reinspecciones del plan | Devuelve el plan completado mapeado. |
| `recordIntervention` | `POST /plans/{planId}/interventions` `{ id_task, result, observations }` | `result` mapeado con `resultToBackend`. |
| `listPlanInterventions(scope, planId)` | `GET /plans/{id}` + `/interventions` | Enriquece con referencia de plan. |
| `requestInterventionReinspection` | `POST /interventions/{id}/reinspections` `{ reason, id_additional_technician? }` | Respuesta mapeada sin `planRef`. |
| `listCompatReinspections(scope, filters)` | `GET /reinspections?status=&id_plan=` paginado + mapa de referencias de plan | Solo estados `pendiente`→`pending` y `atendida`→`attended` (se eliminó `cerrada`); `pendiente` es el único estado abierto. |
| `getCompatReinspection(scope, id)` | `GET /reinspections/{id}` + referencias de plan | |
| `resolveCompatReinspection` | `POST /reinspections/{id}/resolve` `{ manual_result }` | |
| `getOperatorPlans` / `getOperatorLines` | `GET /operators/me/plans`, `GET /operators/me/lines` | |
| `getSupportTechnicians(scope, planId)` | `GET /plans/{id}` | Candidatos = creadores de tareas + validadores del plan. |

`getAllPages` pagina con `limit=200` y `offset` hasta 50 páginas o hasta alcanzar
`total`.

### 3.11 `SensorService` y `SensorReadingService`

**`SensorService` (`features/sensores/infrastructure/services/sensorService.ts`)**

- `getHistory(query, scope)`: `GET /equipment?limit=200` + `GET /lines?limit=200` para
  referencias; filtra por alcance (`scope.allLines` o intersección con `scope.lineIds`),
  `systemId` y `lineId` (comprueba `system.lineIds.includes(lineId)` o
  `system.lineId === lineId`, por lo que incluye equipos multi-línea en cualquiera de sus
  líneas); consulta
  `GET /equipment/{id}/readings?sensor_type=<metric>&date_from=<ISO>&limit=1000`
  por sistema; devuelve series con ≥ 1 punto, puntos ordenados, unidad y umbral
  (`SENSOR_METRIC_THRESHOLDS`).
- `getLive(query)`: si no hay `systemId` devuelve `{ timestamp: new Date(), systems: [] }`;
  si hay, `GET /equipment/{id}/readings?limit=100`, toma la lectura más reciente por tipo
  y calcula estado con `sensorMetricStatus`.
- `loadSystemReferences()`: resuelve `line_ids` a nombres con `/lines`.

**`SensorReadingService` (`features/sensores/infrastructure/services/sensorReadingService.ts`)**

| Método | Endpoint | Respuesta mapeada |
|---|---|---|
| `listSystemReadings(id, query)` | `GET /equipment/{id}/readings?sensor_type&date_from&date_to&limit&offset` | `SystemReadingsPage` (fechas `Date`) |
| `listRejectedReadings(id, query)` | `GET /equipment/{id}/readings/rejected?limit&offset` | `RejectedReadingsPage` |
| `getSystemReadingStats(id, query)` | `GET /equipment/{id}/readings/stats?sensor_type&date_from&date_to&granularity` | `ReadingStatsRow[]` |
| `getLineReadingStats(id, query)` | `GET /lines/{id}/readings/stats?...` | `ReadingStatsRow[]` |
| `getSystemOperationalStatus(id)` | `GET /equipment/{id}/status` | `SystemOperationalStatus` (incluye `source`) |
| `updateSystemOperationalStatus(id, status)` | `PUT /equipment/{id}/status` `{ operational_status }` y luego `GET .../status` | `SystemOperationalStatus` |
| `listLineSystemStatus(lineId)` | `GET /lines/{id}/equipment-status` | `SystemOperationalStatus[]` |
| `ingestReadings(id, readings)` | `POST /equipment/{id}/readings` `{ readings }` | `{ accepted, duplicates, rejected }` |

### 3.12 Servicios de reportes

**`ReportService`** (`features/reports/infrastructure/services/ReportService.ts`) es una
fachada que crea un `ReportGateway` y delega cada reporte en su módulo:

| Método | Módulo | Estrategia de cálculo |
|---|---|---|
| `getReportPdf(options)` | `ReportGateway.getReportPdf` | `GET /reports/{kind}?format=pdf` (+ `id_line`/`id_plan`/`id_technician`/`only_final`/`limit`/`sort_by`/`order`); nombre desde `Content-Disposition` o `reporte-{slug}.pdf`. |
| `getGeneratedPlans(filter)` | `reports/generatedPlansReport.ts` | `resolveLines(lineId, filter.lineIds)` + `line-plans` por línea visible + `lines-comparison` (equilibrio y sistemas); filtra por fecha de creación en cliente. |
| `getMostExecutedTasks(filter)` | `reports/executedTasksReport.ts` | con acceso a `/plans`: planes finales + detalles + intervenciones (100 tareas por línea, corte por días); si `loadAllPlanSummaries` falla (operario): `top-tasks` JSON por línea visible (`limit: 100`). |
| `getValidatedPlans(filter)` | `reports/validatedPlansReport.ts` | planes accesibles (`GET /plans` o `GET /operators/me/plans` si falla) + detalle de cada uno; deriva filas de `validations`; sin `/users?occupation=technician` ni `validated-plans` JSON; devuelve vacío si no hay líneas visibles. |
| `getOperatorSeverity(filter)` | `reports/operatorSeverityReport.ts` | con acceso a `/plans`: planes finales + intervenciones + asignaciones; si falla: `loadOperatorPlanSummaries()` + `operator-performance` JSON por plan. |
| `getPlanPerformance(filter)` | `reports/planPerformanceReport.ts` | `lines-comparison` (líneas visibles) + detalle de cada plan (si falla el detalle, totales por sistema sin desglose); tarjetas por plan y filas plan-sistema. |
| `getCriticalityReinspection(filter)` | `reports/criticalityReinspectionReport.ts` + `reinspectionAccumulator.ts` | admin/jefe sin `lineIds`: planes finales + intervenciones + reinspecciones + operarios de línea + turnos (Pearson, top 10, brecha por turno); técnico/operario con `filter.lineIds`: `criticality-performance`, `top-non-compliance` y `reinspection-vs-shift` JSON. |

**`ReportGateway`** (`features/reports/infrastructure/services/ReportGateway.ts`):
`resolveLines(lineId, allowedLineIds?)` limita las líneas a `allowedLineIds` y devuelve
`[]` si la línea pedida no está permitida (sin fallback a `{id, name:id}`);
`loadOperatorPlanSummaries()` lee y deduplica `GET /operators/me/plans` (planes del
operario); `loadAllPlanSummaries()` pagina `/plans`; `loadOperatorShifts()` (solo admin)
consulta `/users?occupation=operator` y se absorbe si falla; `loadTechnicians` ya no
existe. `fetchReport(kind, query)` valida la estructura genérica `Report` del backend.

**Estrategias PDF** (`features/reports/application/strategies/pdf/`): cada estrategia
implementa `buildRequests(context)` y decide qué peticiones PDF lanzar; se resuelven por
`PDF_STRATEGY_REGISTRY` con `getPdfStrategy(key)`:

| Reporte (`kind`) | Peticiones PDF |
|---|---|
| `generated-plans` | una `line-plans` por línea visible (`id_line` + orden) |
| `most-executed-tasks` | una `top-tasks` por línea (`limit=100` + orden) |
| `validated-plans` | una `validated-plans` por `reviewerId` único de las filas filtradas |
| `operator-performance` | una `operator-performance` por `planId` único de `report.rows` |
| `plan-performance` | una `lines-comparison` (`id_line?` + orden) |
| `criticality-reinspections` | `criticality-performance`, `top-non-compliance`, `reinspection-vs-shift` |

La traducción de orden visible a `sort_by`/`order` se hace con `pdfSortParams` y mapas por
reporte; las claves no mapeadas no ordenan.

## 4. Mappers y transformación de datos

| Mapper | Archivo | Transformaciones clave |
|---|---|---|
| `loginMapper` | `features/auth/infrastructure/mappers/loginMapper.ts` | `occupation` API → `role` UI (`administrator`→`admin`, `plant_manager`→`boss`); ids numéricos → string; `id_technician`/`id_operator` → `technicianId`/`operatorId`; adjunta `lineIds`, `generateLineIds`, `validateLineIds`. |
| `DashboardMapper` | `features/dashboard/infrastructure/mappers/DashboardMapper.ts` | Agrega planes/líneas/intervenciones/reinspecciones; mapea estados (`generated`→`borrador`, …), estados de equipo (`under_maintenance`/`faulty`→`in-risk`), resultados; calcula porcentajes, actividad de 7 días, alertas, planes prioritarios y resumen por línea. |
| `LineMapper` | `features/lines/infrastructure/mappers/LineAPI.ts` | `production_process`→`process`; estados de equipo; cuenta equipos y en riesgo; añade `activePlans`/`compliance` calculados. |
| `SystemMapper` | `features/systems/infrastructure/mappers/SystemAPI.ts` | `line_ids` → `lineIds`/`lineNames`; `lineId`/`lineName` = primera línea o “Sin línea asignada”; estado; `statusUpdatedAt` a `Date`. |
| `TaskMapper` | `features/tasks/infrastructure/mappers/TaskMapper.ts` | Tarea API → `Task`; `title=null`, `duration=null`, `createdAt=null`; resuelve línea por equipo; añade `usageCount`/`timesExecuted`. |
| `OperatorMapper` | `features/operators/infrastructure/mappers/OperatorAPI.ts` | Usuario operario + líneas + métricas → `Operator`; turno a etiqueta (`Mañana`/`Tarde`/`Noche`). |
| `TechnicianMapper` | `features/technicians/infrastructure/mappers/TechnicianAPI.ts` | Usuario + autorizaciones + líneas + métricas → `Technician`; construye `authorizations` por línea (`lineId`, `lineName`, `canGenerate`, `canValidate`) y mantiene `canGenerate`/`canValidate` agregados = `every` sobre autorizaciones (o `true` sin autorizaciones). |
| `PlanMapper` | `features/plans/infrastructure/mappers/PlanMapper.ts` | Detalle + intervenciones + asignaciones → `Plan`; estado derivado `asignado`; `progress`; última intervención por tarea; `systemCoverage` porcentual; ordena revisiones/validaciones. |
| `ExecutionMapper` | `features/execution/infrastructure/mappers/ExecutionMapper.ts` | Planes, intervenciones y reinspecciones API → entidades de ejecución; estado normalizado (`asignado`/`en-ejecucion`/`completado`); resultados; candidatos a técnicos de apoyo. |
| `ShiftMapper` (`ShiftAPI.ts`) | `features/shifts/infrastructure/mappers/ShiftAPI.ts` | Agrupa operarios por turno; promedio de cumplimiento; unión de planes activos; reinspecciones y líneas. |
| `SensorReadingService` (mappers locales) | `features/sensores/infrastructure/services/sensorReadingService.ts` | DTO → dominio (`mapReading`, `mapStats`, `mapStatus`, `mapRejected`); fechas a `Date`. |
| `SensorService` | `features/sensores/infrastructure/services/sensorService.ts` | Construye `SensorSeries`/`LiveSensorSnapshot` con referencias de sistema/línea y umbrales. |
| `reportUtils` + módulos de reportes | `features/reports/infrastructure/reports/*` | Normalización de filas genéricas, estados, criticidades, turnos, fechas y códigos de plan; cálculo de métricas y cortes por periodo. |

## 5. Servicios del backend (resumen operativo)

Los servicios del backend viven en `apps/backend/app/services/` y son la autoridad de
negocio:

| Servicio | Responsabilidad | Consumido por endpoints |
|---|---|---|
| `auth`, `users`, `authorization_policy`, `line_authorizations` | Login JWT, hash bcrypt+SHA-256, usuarios y perfiles, baja lógica, autorización por línea (`can_generate`/`can_validate`). | `/auth/*`, `/users/*`, `/lines/{id}/authorizations`, `/technicians/*/authorizations` |
| `lines`, `line_assignments`, `equipment_status`, `status_cache` | CRUD de líneas y equipos, asociación equipo-línea, asignación operario-línea, estado operativo con caché Redis (`equipment:status:{id}`, TTL 300 s, tolerante a fallos). | `/lines*`, `/equipment*`, `/operators/*/lines` |
| `tasks` | CRUD de tareas con detección de duplicados por texto normalizado (409 con id existente). | `/tasks*`, `/lines/{id}/tasks` |
| `plan_generation`, `plan_balance`, `plan_states`, `plans`, `plan_assignments` | Generación determinista de planes con estrategias `proximity`/`most_critical`, validación de porcentajes y cobertura, transiciones de estado, validación/revisión, asignación de operarios con control de doble asignación. | `/plans*` |
| `plan_execution`, `reinspections` | Intervenciones (primera pasa a `in_execution`), cierre explícito, solicitud y resolución de reinspecciones. | `/plans/{id}/interventions`, `/plans/{id}/complete`, `/interventions/{id}/reinspections`, `/reinspections*` |
| `sensors`, `sensor_validation` | Ingesta y consulta de lecturas en MongoDB (time-series), validación por lectura (rangos, fechas, duplicados), estadísticas y lecturas rechazadas. | `/equipment/{id}/readings*`, `/lines/{id}/readings/stats` |
| `reports`, `report_pdf` | Ocho consultas de reportes (`line-plans`, `top-tasks`, `validated-plans`, `operator-performance`, `lines-comparison`, `criticality-performance`, `top-non-compliance`, `reinspection-vs-shift`) con visibilidad por rol, ordenamiento (`sort_by`/`order`) y render PDF con `reportlab`. | `/reports/*` |

El detalle de reglas, endpoints y estado de cada fase está integrado en
[`functional-modules.md`](./functional-modules.md) y [`api-integration.md`](./api-integration.md).
