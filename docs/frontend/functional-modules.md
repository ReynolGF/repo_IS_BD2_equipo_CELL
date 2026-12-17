# Módulos funcionales

Documentación funcional de cada módulo implementado. Para cada uno se indica: qué
problema resuelve, dónde vive (ruta/página), componentes, hooks, servicios/endpoints,
datos de entrada/salida y relación con otros módulos. Se integran además las reglas de
negocio y alcance de las fases 2–7 del backend (`docs/*.md`).

## Mapa de módulos

```mermaid
flowchart LR
    AUTH[Autenticación y sesión] --> DASH[Panel de operación]
    AUTH --> PLANS[Planes]
    AUTH --> EXEC[Ejecución y reinspecciones]
    AUTH --> CAT[Catálogos: tareas, líneas,<br/>sistemas, técnicos, operarios, turnos]
    AUTH --> SENS[Sensores]
    AUTH --> REP[Reportes]
    LINES[Líneas] --> SYSTEMS[Sistemas/equipos]
    LINES --> TASKS[Tareas]
    TASKS --> PLANS
    SYSTEMS --> SENS
    TECHS[Técnicos] --> PLANS
    OPS[Operarios] --> EXEC
    OPS --> SHIFTS[Turnos]
    PLANS --> EXEC
    EXEC --> REP
    SENS --> DASH
    PLANS --> DASH
    EXEC --> DASH
```

---

## 1. Autenticación y sesión

**Problema:** permitir el acceso solo a usuarios autorizados, mantener la sesión mientras
la pestaña sigue abierta y cerrar sesión ante expiración o 401.

- **Dónde:** `/login` (`LoginPage`); guardas en `_authenticated.tsx` y `login.tsx`;
  `AppShell`; `HttpClient`.
- **Componentes:** `LoginPage`, `LoginBrandPanel`, `SessionUnavailableState`,
  `AppShell`, `PermissionGate`.
- **Hooks:** `useLogin`, `useLogout`, `useAuthorization`, `useSessionStore`.
- **Servicios:** `authUseCases` → `AuthService` (`POST /auth/login`, `GET /auth/me`,
  `GET /technicians/me/authorizations` | `GET /operators/me/lines` | `GET /lines?limit=200`).
- **Datos:** credenciales `{email, password}`; salida `Session` con usuario, rol, líneas
  visibles/permisos por línea y `expiresAt`.
- **Resultado:** token en `sessionStorage`, sesión persistida, usuario redirigido a `/`.
- **Relaciones:** alimenta `useAuthorization` para toda la UI; las líneas de la sesión
  filtran vistas (generación de planes, líneas, panel, ejecución).
- **Detalle completo:** [`authentication.md`](./authentication.md).

---

## 2. Panel de operación (`/`)

**Problema:** dar una lectura única del estado operativo: planes activos, pendientes de
revisión, cumplimiento, equipos en riesgo, reinspecciones, actividad reciente y estado por
línea.

- **Dónde:** `/` (`DashboardPage`), tarjeta de usuario, notificaciones y badges laterales.
- **Componentes:** `DashboardHero`, `DashboardKpiGrid`, `DashboardCharts`,
  `DashboardPriorityPlansPanel`, `DashboardEquipmentAlertsPanel`, `DashboardLinesPanel`,
  `DashboardRecentInterventionsPanel`, `DashboardBottomStrip`, `SystemDetailModal`,
  `LineDetailModal`.
- **Hooks:** `useDashboardSummary` (`dashboardKeys.summary`), `useDashboardGreeting`,
  `useSystem`, `useLine`.
- **Servicios:** `dashboardUseCases.getSummary(scope)` → `DashboardService` +
  `DashboardMapper` (ver [`services.md`](./services.md#32-dashboardservice)).
- **Datos:** planes (`/plans?limit=200` o `/operators/me/plans`), líneas
  (`/lines?limit=200`), reinspecciones pendientes, total de tareas por línea,
  intervenciones de hasta 30 planes recientes.
- **Salida:** `DashboardSummary` en pantalla; modales de detalle de equipo/línea; enlaces
  contextuales.
- **Relaciones:** se refresca por invalidación tras mutaciones de catálogos, planes,
  ejecución y estado operativo; comparte consulta con `SideNavBar` y `NotificationsMenu`.
- **Notas:** el backend no tiene endpoint de panel; el cumplimiento es el porcentaje de
  intervenciones `fulfilled` sobre registradas (la UI lo rotula “Cumplimiento” y explica
  la fórmula en la nota). Para roles distintos de admin/jefe, `DashboardService` filtra
  las líneas del panel a `scope.lineIds` (técnico: líneas autorizadas; operario: líneas
  asignadas). `totalTasks` es `null` para operarios.

---

## 3. Planes de mantenimiento (`/plans`, `/plans/$planId`)

**Problema:** generar planes automáticos de mantenimiento por línea, validarlos
técnicamente, revisarlos (aprobar o pedir plan nuevo), asignarlos a operarios y
consultarlos con trazabilidad.

- **Dónde:** `/plans` (`PlansRoutePage` → `PlansPage`), `/plans/$planId`
  (`PlanDetailRoutePage` → `PlanDetailPage`).
- **Componentes:** `PlansPage`, `PlanBoard`, `PlanCard`, `PlanTable`, `GeneratePlanModal`,
  `PlanDetailPage`, `PlanHero`, `PlanParametersPanel`, `PlanTasksPanel`,
  `PlanReviewsPanel`, `PlanAssignmentPanel`, `ValidatePlanModal`, `ReviewPlanModal`,
  `AssignPlanModal`, `TaskDetailModal`.
- **Hooks:** `usePlans`, `usePlan`, `useGeneratePlan`, `useValidatePlan`, `useReviewPlan`,
  `useAssignPlan`, `useLines`, `useOperators` (en asignación), `useSystems(true, false)`
  (en generación vía `useLines`), `useAuthorization`.
- **Servicios:** `planUseCases` → `PlanService`; `planWorkflow.canPlanAction` /
  `canReviewPlan`.
- **Datos y resultados por acción:**

| Acción | Entrada | Endpoint | Resultado |
|---|---|---|---|
| Listar | search params `view/q/status/line` | `GET /plans?limit=200` + detalle/intervenciones/asignaciones por plan | Tablero o tabla filtrada en cliente |
| Generar | línea autorizada, criticidad, total (1-500), cobertura (≤ total), porcentajes con suma redondeada 99-101 | `POST /plans/generate` | Plan en `borrador` (`generated`); navegación al detalle |
| Validar | `observations?` ≤ 1000 | `POST /plans/{id}/validate` | Plan `pendiente-revision` (`validated`) |
| Revisar | `aprobar` o `rechazar` + criterios obligatorios al rechazar | `POST /plans/{id}/review` | `aprobado` (`approved`) o `rechazado` (`rejected`) |
| Asignar | uno o varios operarios **activos** de la línea; fecha local actual (`localDateString`) | `POST /plans/{id}/assignments` (una por operario) | Plan con asignaciones → estado visual `asignado`; permitido desde `aprobado`, `asignado` y `en-ejecucion` |

- **Reglas de negocio del backend (Fase 4, `docs/planes.md`):**
  - Estados y transiciones únicas en `app/services/plan_states.py`:
    `generated→validated→approved|rejected`, `approved→in_execution→completed`;
    `rejected` y `completed` finales. Transición no permitida → 409.
  - Generación (`POST /plans/generate`): solo técnico con `can_generate` en la línea;
    parámetros `id_line`, `criticality_level` (preferencia, no filtro), porcentajes
    (redondeo entero, suma 99-101), `system_coverage` (número exacto de equipos),
    `total_task_count` (≤ 500), `task_ids?`, `id_origin_revision?`, `strategy?`
    (`proximity` por defecto o `most_critical`).
  - Generador determinista (`app/generators/`): candidatas de equipos de la línea (o
    `task_ids`), tipo 0 % nunca se usa, orden por estrategia, elige exactamente
    `system_coverage` equipos, cada equipo aporta su mejor tarea y se completa con el tipo
    más rezagado; si no se puede → 422 sin guardar; transacción única.
  - Validación: una sola por plan, solo en `generated`, por técnico con `can_validate`
    en la línea (el creador puede validar si tiene permiso).
  - Revisión: solo jefe de planta, solo plan `validated`; una revisión por plan.
    Rechazar desasigna operarios, conserva el plan como registro y exige
    `new_generation_criteria`; el plan nuevo se genera con `id_origin_revision` (máximo un
    plan por revisión, misma línea).
  - No existen endpoints para añadir/quitar tareas a un plan: quedan fijas al generarlo.
  - Operario: no usa `GET /plans`; consulta sus planes con `GET /operators/me/plans`.
- **Relaciones:** un plan consume tareas del catálogo y líneas; habilita ejecución
  (asignaciones → intervenciones → cierre) y alimenta panel y reportes.
- **Alineación de UI con el backend:**
  - La acción `assign` está permitida en `aprobado`, `asignado` y `en-ejecucion`
    (`PLAN_TRANSITIONS`), por lo que se pueden añadir operarios o reasignar mientras el
    backend lo permita (si el plan ya no es asignable, el modal muestra “El plan ya no
    está aprobado o en ejecución para asignación.”).
  - `AssignPlanModal` ofrece solo operarios activos de la línea, muestra los de otras
    líneas como no disponibles, usa la fecha local del navegador y aclara que el backend
    asigna el plan (no reparte tareas).
  - `PlanAssignmentPanel` muestra la insignia “Asignado” (sin conteos de tareas
    inventados) y `PlanTasksPanel` muestra en “Responsables” todos los operarios asignados
    al plan (el backend no asigna tareas individuales).
  - `GeneratePlanModal` usa `generateLineIds ?? []`, el botón se rotula “Generar plan” y
    el toast indica que queda como borrador pendiente de validación.
  - `isLineAuthorizedForValidation` usa `validateLineIds ?? []` (no cae a `lineIds`).
- **Limitaciones de UI:** no expone `taskIds`, `strategy` ni `originRevisionId` en el
  formulario; la validación usa `validateLineIds` de la sesión, así que sin ese campo no
  se habilita el botón de validar.

---

## 4. Catálogo de tareas (`/tasks`)

**Problema:** mantener las tareas de mantenimiento clasificadas por equipo, tipo y
criticidad, con autoría y uso en planes.

- **Dónde:** `/tasks` (`TasksPage`).
- **Componentes:** `TasksPage` (`DataTable`), `TaskFormModal`, `TaskDetailModal`.
- **Hooks:** `useTasks`, `useTask`, `useCreateTask`, `useUpdateTask`, `useDeleteTask`,
  `useSystems(true, false)` (selector de equipo), `useAuthorization`.
- **Servicios:** `taskUseCases` → `TaskService` (`GET /lines/{id}/tasks`, `GET /tasks/{id}`,
  `POST/PATCH/DELETE /tasks`, métricas con `/plans`).
- **Datos:** descripción (3-500), equipo, tipo (`preventive`/`corrective`/`predictive`),
  criticidad (`low`/`medium`/`high`). Salida: `Task` con línea, usos en planes y
  ejecuciones.
- **Reglas del backend (Fase 3):** cualquier técnico activo crea tareas sobre cualquier
  equipo (no requiere autorización de línea); `GET /tasks` devuelve solo las propias;
  `GET /lines/{id}/tasks` devuelve las de los equipos de la línea para técnicos
  autorizados, jefe y admin; editar/eliminar solo el creador; borrado solo si no está en
  planes (409); anti-duplicados por texto normalizado (equipo + tipo + descripción en
  minúsculas sin tildes y con espacios colapsados) → 409 con el id existente; la
  restricción única `uq_task_equipment_type_desc` es la última defensa.
- **Relaciones:** las tareas alimentan la generación de planes y los reportes de tareas
  ejecutadas/incumplimiento; el creador se conserva para reportes.
- **Limitaciones de UI:** la tabla muestra acciones solo si `task.createdById ===
  user.technicianId`; el selector de equipo del formulario lista todos los equipos
  visibles y el hint aclara que el backend permite crear tareas sobre cualquier equipo
  (coherente con la regla real; antes decía que solo mostraba equipos de líneas
  autorizadas).

---

## 5. Líneas de producción (`/lines`)

**Problema:** consultar y administrar las líneas, su proceso productivo, los equipos que
cubren, su estado y el cumplimiento de sus planes.

- **Dónde:** `/lines` (`LinesPage`).
- **Componentes:** `LinesPage` (tarjetas), `LineDetailModal`, `LineFormModal`.
- **Hooks:** `useLines`, `useLine`, `useCreateLine`, `useUpdateLine`, `useDeleteLine`,
  `useCrudDialogs`, `useAuthorization` (`canAccessLine`, `lines.manage`).
- **Servicios:** `lineUseCases` → `LineService` (`/lines*`, `/plans`, `/operators/me/plans`,
  `/plans/{id}/interventions`).
- **Datos:** nombre (1-150), proceso (1-255), equipos asociados; salida: tarjetas con
  número de equipos, en riesgo, planes activos y cumplimiento; búsqueda local.
- **Reglas del backend (Fase 3):** solo el administrador crea/modifica/elimina líneas,
  asocia equipos y asigna operarios; todos los autenticados consultan; `DELETE /lines/{id}`
  responde 409 si tiene equipos, autorizaciones, operarios o planes; `GET /lines` incluye
  los equipos de cada línea.
- **Relaciones:** una línea agrupa equipos, autorizaciones de técnicos, operarios
  asignados, planes y lecturas de sensores.
- **Limitaciones de UI:** `LineService` no pagina más de 200 líneas/planes; el modal de
  línea solo edita nombre y proceso (la asociación de equipos se hace desde el formulario
  de sistemas, que deja al equipo en una sola línea).

---

## 6. Sistemas y equipos (`/systems`)

**Problema:** consultar el estado operativo de cada equipo, su criticidad calculada a
partir de sensores y su pertenencia a líneas; administrarlos (admin).

- **Dónde:** `/systems` (`SystemsPage`); también `SystemDetailModal` desde el panel y
  sensores.
- **Componentes:** `SystemsPage`, `SystemCard`, `SystemFormModal`, `SystemDetailModal`.
- **Hooks:** `useSystems(enabled, includeCriticality)`, `useSystem`, `useCreateSystem`,
  `useUpdateSystem`, `useDeleteSystem`, `useLines`.
- **Servicios:** `systemUseCases` → `SystemService` (`/equipment*`, `/lines?limit=200`,
  `/lines/{id}/equipment/{id}`, `/equipment/{id}/readings?limit=300`).
- **Datos:** nombre (1-150), descripción (≤ 500), línea opcional; salida: tarjetas con
  estado, criticidad (`low`/`medium`/`high`/`null`), líneas y frescura del estado.
- **Reglas del backend (Fase 3/6):** admin crea/edita/elimina y asocia equipos; estado
  operativo (`operational`/`under_maintenance`/`faulty`/`stopped`) lo cambian técnicos y
  administradores por `PUT /equipment/{id}/status` (actualiza fecha solo si cambia;
  refresca Redis); borrado solo sin líneas ni tareas (409); un equipo puede pertenecer a
  varias líneas en el backend.
- **Criticidad (frontend):** `SystemService.loadCriticality` toma la última lectura de
  cada magnitud y aplica `evaluateSensorCriticality` (temperatura ≥ 90 alta, 75-89 media;
  vibración > 7.1 alta, 4.5-7.1 media; presión fuera de 400-800 alta, 400-500/700-800
  media; si falta una magnitud → `null`). Es una regla de UI, no una columna del backend.
- **Relaciones:** los equipos reciben tareas y lecturas de sensores; aparecen en el panel
  y en el filtro de tareas/planes.
- **Limitaciones de UI:** al editar la línea de un equipo se reemplaza su pertenencia por
  una sola línea (se quita de las demás); `useSystem` consulta criticidad incluso para
  roles sin acceso (se absorbe el error).

---

## 7. Operarios (`/operators`)

**Problema:** administrar las cuentas de operarios, su turno, líneas asignadas y baja
lógica; consultar su cumplimiento, planes activos y reinspecciones.

- **Dónde:** `/operators` (`OperatorsPage`).
- **Componentes:** `OperatorsPage` (`DataTable`), `OperatorFormModal`,
  `OperatorDetailModal`.
- **Hooks:** `useOperators`, `useOperator`, `useCreateOperator`, `useUpdateOperator`,
  `useDeleteOperator`, `useLines`.
- **Servicios:** `operatorUseCases` → `OperatorService` (`/users`, `/lines/{id}/operators`,
  `/operators/{id}/lines`, `/plans*`, `/reinspections`).
- **Datos:** nombre, email, contraseña (8-128; vacía al editar = no cambiar), edad
  (1-120), turno (`morning`/`afternoon`/`night`), líneas (`lineIds`), `isActive`.
- **Reglas del backend (Fases 2–3):** solo admin gestiona; el perfil operario exige edad y
  turno; baja lógica vía `is_active=false` que desasigna planes no finalizados y líneas;
  no se puede asignar un operario inactivo a líneas (422); solo se asigna a planes de sus
  líneas.
- **Cálculo de métricas (frontend):** planes activos (`approved`/`in_execution`)
  asignados; cumplimiento = tareas distintas con intervención del operario / tareas de
  sus planes asignados; reinspecciones solicitadas. El jefe ve la lista reconstruida desde
  líneas (sin email/edad) porque `/users` es solo admin.
- **Relaciones:** los operarios se asignan a líneas (formulario), a planes
  (`AssignPlanModal`) y ejecutan intervenciones; alimentan turnos, panel y reportes.
- **Limitaciones:** `getOperatorById` carga toda la lista; `/reinspections?limit=200` sin
  paginar; N+1 por plan.

---

## 8. Técnicos (`/technicians`)

**Problema:** administrar técnicos, su especialidad y autorizaciones por línea
(`can_generate`, `can_validate`); consultar planes activos y tareas creadas.

- **Dónde:** `/technicians` (`TechnicianPage`).
- **Componentes:** `TechnicianPage` (`DataTable`), `TechnicianFormModal`,
  `TechnicianDetailModal`.
- **Hooks:** `useTechnicians`, `useTechnician`, `useCreateTechnician`,
  `useUpdateTechnician`, `useDeleteTechnician`, `useLines`.
- **Servicios:** `technicianUseCases` → `TechnicianService` (`/users`, `/lines/{id}/authorizations/{id}`,
  `/technicians/{id}/authorizations`, `/plans`, `/lines/{id}/tasks`).
- **Datos:** nombre, email, especialidad, contraseña, `isActive`, `authorizations`
  (`Array<{lineId, lineName, canGenerate, canValidate}>`, espejo de `line_authorization`)
  y derivados agregados `lineIds`, `lineNames`, `canGenerate`, `canValidate`. Validación:
  por cada línea autorizada debe haber al menos un permiso (generar o validar).
- **Formulario (`TechnicianFormModal`):** por cada línea muestra la casilla
  “Autorizar <Línea>” y, al activarla, “Generar en <Línea>” y “Validar en <Línea>”
  independientes; `createTechnician`/`updateTechnician` envían `authorizations` (el DTO
  agregado `lineIds/canGenerate/canValidate` sigue aceptándose por compatibilidad).
  `TechnicianDetailModal` muestra los permisos por línea.
- **Servicio (`TechnicianService`):** `syncAuthorizationEntries` compara las
  autorizaciones actuales con las deseadas y solo hace `PUT`/`DELETE` en las líneas que
  cambian (no reescribe autorizaciones intactas).
- **Reglas del backend (Fases 2–4):** solo admin gestiona usuarios; el perfil técnico
  exige especialidad; la autorización por línea se guarda en `line_authorization`; un
  técnico inactivo no genera ni valida; no se puede quitar autorización a un técnico que
  ya creó planes en la línea (409).
- **Relaciones:** sus permisos por línea habilitan generación/validación de planes y
  resolución de reinspecciones; sus tareas alimentan planes y reportes.
- **Limitaciones:** la ruta es solo admin; los campos agregados `canGenerate`/`canValidate`
  se conservan para listados/resúmenes (`every` sobre las líneas; `true` si no hay líneas).

---

## 9. Turnos (`/shifts`)

**Problema:** visualizar operarios agrupados por turno (`morning`/`afternoon`/`night`),
líneas asociadas, cumplimiento promedio, planes activos y reinspecciones.

- **Dónde:** `/shifts` (`ShiftsPage`).
- **Componentes:** `ShiftsPage` (tarjetas), `ShiftDetailModal`.
- **Hooks:** `useShifts` (`shiftKeys.all`).
- **Servicios:** `shiftUseCases.getShifts()` → `ShiftService` + `ShiftMapper`
  (`/lines`, `/lines/{id}/operators`, `/users?occupation=operator` [admin],
  `/plans?limit=200` + detalle/intervenciones/asignaciones por plan, `/reinspections` paginado).
- **Datos/salida:** `Shift` con operarios, líneas, planes activos, promedio de
  cumplimiento y reinspecciones.
- **Reglas:** **no existe entidad Turno ni endpoints `/shifts` en el backend**; es una
  vista derivada del atributo `operator.shift`. Sin alta/edición/eliminación de turnos.
- **Relaciones:** comparte operarios y métricas con `/operators` y el reporte 06
  (brecha de reinspección frente al promedio del turno).
- **Limitaciones:** el jefe solo ve operarios asignados a líneas (no los no asignados);
  N+1 de peticiones por plan; tope de 200 planes.

---

## 10. Ejecución de planes y reinspecciones (`/execution`, `/execution/reinspections`)

**Problema:** que el operario consulte sus planes asignados, registre intervenciones y
solicite reinspecciones; que jefe/técnico/admin hagan seguimiento y cierren planes; que
un técnico autorizado resuelva reinspecciones.

- **Dónde:** `/execution` (`ExecutionRoutePage` → `ExecutionPage`),
  `/execution/reinspections` (`ReinspectionsPage`).
- **Componentes:** `ExecutionPage`, `ExecutionPlanList`, `InterventionForm`,
  `PlanInterventionsPanel`, `InterventionReinspectionModal`, `OperatorOverviewPanel`,
  `ExecutionOverviewTable`, `ActiveReinspectionsPanel`, `ReinspectionsPage`,
  `ReinspectionDetailModal`, `ResolveReinspectionModal`.
- **Hooks:** `useExecutionPlans`, `useOperatorOverview`, `usePlanInterventions`,
  `useSupportTechnicians`, `useCompatReinspections`, `useCompatReinspection`,
  `useCompletePlan`, `useRecordIntervention`, `useRequestInterventionReinspection`,
  `useResolveReinspection`, `useExecutionScope`, `useExecutionState`,
  `useExecutionDispatch`.
- **Servicios:** `executionUseCases` → `ExecutionService`; reglas de UI
  `executionWorkflow.canExecuteAction` / `canReinspectionAction`.
- **Flujos del operario:**
  1. Selecciona plan (por URL `plan`, primer plan no completado o el primero).
  2. Ve tareas y selecciona una (reducer `task/selected`; `task/synced` mantiene/avanza).
  3. Registra intervención con resultado (`conforme`, `con-observaciones`,
     `no-ejecutada`) y notas obligatorias (1-1000) → `POST /plans/{id}/interventions`.
     La primera intervención pasa el plan a `in_execution` en el backend.
  4. El formulario se bloquea si el plan está `completado` o la tarea ya tiene una
     intervención `conforme`; en otro caso permite nuevas intervenciones (el backend admite
     varias por tarea).
  5. El historial muestra sus intervenciones (el backend filtra solo las suyas al
     operario) y permite “Solicitar reinspección” sobre las propias:
     `POST /interventions/{id}/reinspections` con motivo (8-1000) y técnico de apoyo
     opcional.
  6. “Cerrar plan” aparece si `canExecuteAction("complete", status)` (solo
     `en-ejecucion`) → `POST /plans/{id}/complete`.
- **Vista general (técnico/jefe/admin):** tabla de planes en `approved`, `in_execution` o
  `completed` con operarios (admin/jefe), avance, estado, reinspecciones y cierre (jefe y
  admin; operario solo en su vista); panel de reinspecciones activas con resolución para
  técnicos.
- **Página de reinspecciones:** filtros por estado (`pendiente`/`atendida`) y plan;
  contadores; detalle (`GET /reinspections/{id}`); resolución por técnico con resultado
  manual (`confirmed`/`corrected`/`discarded`). Una reinspección está abierta solo
  mientras está `pendiente` (`REINSPECTION_TRANSITIONS` tiene una única transición
  `resolve`: `pendiente → atendida`). `ActiveReinspectionsPanel` permite resolver
  cualquier reinspección pendiente a cualquier técnico con
  `execution.resolveReinspection` (sin restricción por nombre de técnico de apoyo).
- **Reglas del backend (Fase 5, `docs/ejecucion-y-reinspecciones.md`):**
  - Solo admin asigna planes; operario activo de la línea; un plan por operario/día (409);
    idempotente; no se quitan asignaciones de planes finalizados (409).
  - Intervención solo del operario asignado (403), tarea del plan (422), plan
    `approved`/`in_execution` (409), fecha/hora del servidor.
  - Cierre explícito desde `in_execution` por operario asignado, jefe o admin.
  - Reinspección solo de intervenciones propias; sin dos pendientes por intervención
    (409); técnico de apoyo activo y autorizado en la línea (422); cualquier técnico
    autorizado en la línea puede resolver; resolver registra técnico, fecha y resultado
    manual sin modificar la intervención original.
  - RF20: no registrar nada no equivale a incumplimiento; no se crean intervenciones
    automáticas.
- **Relaciones:** los planes aprobados y asignados entran aquí; las intervenciones
  alimentan cumplimiento en panel/líneas/operarios/turnos y reportes; las reinspecciones
  alimentan panel y reporte 06.
- **Limitaciones de UI:** candidatos de apoyo aproximados; la UI de ejecución no permite
  desasignar operarios. El estado `cerrada`/acción `close` se eliminó: la UI solo conoce
  `pendiente` y `atendida`, como el backend.

---

## 11. Sensores (`/sensors`, `/sensors/readings`)

**Problema:** monitorear en vivo temperatura, vibración y presión, consultar histórico y
tendencias, revisar lecturas crudas/rechazadas/estadísticas, gestionar el estado operativo
y probar la ingesta de lotes.

### 11.1 Página `/sensors` (monitoreo en vivo e histórico)

- **Componentes:** `SensorsPage`, `SensorFilters`, `SensorKpis`, `LiveMonitoringPanel`,
  `SensorHistoryCharts`, `SensorHistoryTable`, `SystemDetailModal`.
- **Hooks:** `useSystems(true, false)`, `useLiveSensors` (1 s), `useSensorSeries` (30 s),
  `useLiveSensorHistory`, `useSensorAutoSimulation`.
- **Servicios:** `sensorUseCases.getLiveSensors/getSensorSeries` →
  `SensorService` (`/equipment?limit=200`, `/lines?limit=200`,
  `/equipment/{id}/readings?...`).
- **Datos/salida:** serie en vivo del sistema enfocado (temperatura, vibración, presión)
  con estado `normal`/`warning`/`critical`; gráfica de los últimos 60 puntos en memoria;
  histórico agregado por instante (promedio entre sistemas) para la ventana (`1h`, `6h`,
  `24h`, `7d`, `30d`) y métrica; tabla de resumen por sistema (última, promedio, máximo,
  umbral, estado); lista de estado operativo de hasta 6 sistemas con sparkline.
- **Comportamiento en vivo:** `useLiveSensors` consulta cada segundo; si no hay sistema
  enfocado el servicio devuelve una instantánea vacía. El sistema enfocado se elige entre
  el selector local, `search.system` o el primero disponible de la línea filtrada. El
  filtro de línea usa todos los `lineIds` del equipo (no solo `lineId` primario).
- **Simulación opt-in:** `useSensorAutoSimulation(enabled = false)` no hace nada por
  defecto. Solo técnicos y administradores (`canManageSensors`) ven el botón “Simular
  lecturas” / “Detener simulación”; al pulsarlo se envían lecturas simuladas reales al
  backend cada segundo para todos los sistemas mientras permanezca activo. El estado es
  local del componente (se detiene al desmontar o recargar).
- **Acceso por rol:** `SensorsPage` redirige al operario (sin lecturas) a
  `/sensors/readings`; las opciones de línea del filtro se construyen con todas las
  líneas de cada sistema.

### 11.2 Página `/sensors/readings` (lecturas y estado)

- **Componentes:** `ReadingsFilters`, `LiveReadingsPanel`, `SystemStatusPanel`,
  `LineSystemsStatusPanel`, `RawReadingsPanel`, `ReadingStatsPanel` (sistema y línea),
  `IngestReadingsPanel`, `RejectedReadingsPanel`.
- **Hooks/estado:** `useReadingsWorkspace` (orquestador), `ReadingsProvider`
  (reducer+context), `useSystemReadings`, `useRejectedReadings`,
  `useSystemReadingStats`, `useLineReadingStats`, `useSystemStatus`,
  `useLineSystemStatus`, `useUpdateSystemStatus`, `useIngestReadings`,
  `useSensorAutoSimulation`.
- **Servicios:** `sensorReadingUseCases` → `SensorReadingService`.
- **Capacidades por permiso:**
  - `canRead` (técnico, jefe, admin): lecturas en vivo (si “Tiempo real” activo), lecturas
    crudas paginadas (20/50/100, filtro por tipo de sensor), estadísticas por sistema y
    por línea con granularidad (`none`/`hour`/`day`).
  - `canManage` (técnico, admin): cambio de estado operativo e ingesta manual de lotes +
    lecturas rechazadas, y botón “Simular lecturas” (opt-in).
  - Todos los que acceden ven estado del sistema y de la línea. El operario accede a
    `/sensors/readings` (redirigido desde `/sensors`) y solo ve los paneles de estado
    operativo (`SystemStatusPanel`, `LineSystemsStatusPanel`), sin lecturas crudas,
    históricos ni estadísticas (el backend también se los deniega).
  - El estado de línea/sistema en `useReadingsWorkspace` incluye los equipos cuya lista
    `lineIds` contiene la línea seleccionada.
- **Ingesta manual:** el borrador permite tipo de sensor, fecha/hora local (`datetime-local`,
  convertida a ISO UTC) y valor; `ingestReadingSchema` valida rango plausible y fecha no
  futura (> 5 min); se agregan lecturas al lote (máx. 1000), se pueden quitar o limpiar y
  enviar con `POST /equipment/{id}/readings`; el resultado muestra aceptadas, duplicadas y
  rechazadas y limpia el lote.
- **Reglas del backend (Fase 6, `docs/sensores-y-cache.md`):** ver
  [`data-models.md`](./data-models.md#2-almacenes-nosql) para validación, rangos,
  duplicados, time-series y caché Redis. Roles backend: ingesta técnico/admin; lectura y
  estadísticas técnico/jefe/admin; estado vigente cualquier autenticado.
- **Relaciones:** las lecturas determinan la criticidad de equipos en `/systems` y se
  muestran en el panel; el estado operativo se refleja en panel, líneas, sistemas y
  reportes.
- **Limitaciones:** el histórico se trunca a 1000 lecturas por sistema; la simulación,
  aunque sea opt-in, sigue escribiendo lecturas reales en MongoDB mientras esté activa y
  debe usarse solo para pruebas/demo.

---

## 12. Reportes (`/reports/*`)

**Problema:** responder las consultas de gestión (RF25–RF34): planes generados, tareas más
ejecutadas, planes validados por revisor, desempeño de operarios, desempeño/equilibrio por
plan y criticidad/cumplimiento/reinspecciones, con filtros de línea y periodo (30/90/365
días) y exportación PDF.

- **Dónde:** `/reports` (índice) y seis páginas: `/reports/generated-plans`,
  `/reports/most-executed-tasks`, `/reports/validated-plans`,
  `/reports/operator-performance`, `/reports/plan-performance`,
  `/reports/criticality-reinspections`.
- **Componentes:** `ReportsIndexPage`, `ReportLayout`, `ReportPageTemplate`,
  `ReportSummary`, `ReportChartCard`, `HorizontalBarSummary`, `EquipmentSeverityChart`,
  `OperatorComplianceChart`, `PlanPerformance`, `SystemSeverityChart`,
  `ReportPieChart`, `ReinspectionReport` y las seis páginas.
- **Hooks:** `useReportPage`, `useReportFilters`, `useReportContext`,
  `useReportPdfExport`, y un hook de consulta por reporte (`reportHooks.ts`).
- **Servicios:** `reportUseCases` → `ReportService` → `ReportGateway` +
  `infrastructure/reports/*` + estrategias PDF + `useLines` para filtros.
- **Acceso:** la UI exige `reports.view`, concedido a **todos los roles**. El alcance de
  líneas se replica con `ReportFilter.lineIds` (`useReportContext` lo añade para técnico
  y operario con `user.lineIds`; admin y jefe no lo llevan y ven todas) y
  `useReportFilters` limita las opciones de línea a `user.lineIds` para esos roles. El
  `ReportGateway.resolveLines(lineId, allowedLineIds?)` filtra las líneas a las
  permitidas y devuelve `[]` si la línea pedida queda fuera del alcance (sin llamar a
  endpoints que responderían 403).

| # | Reporte | Fuente de datos | Salida | Exportación PDF |
|---|---|---|---|---|
| 01 | Planes generados por línea | `/reports/line-plans` por línea visible + `/reports/lines-comparison` (equilibrio y sistemas); corte por fecha de creación en cliente | Tabla (código, línea, estado, criticidad, creador, fecha, tareas, distribución, sistemas, equilibrio), barras por línea, resumen | `line-plans` por línea |
| 02 | Tareas más ejecutadas | Con acceso a `/plans`: planes finales + detalle + intervenciones (top 100 por línea, corte por fecha). Si `loadAllPlanSummaries` falla (operario → 403), usa el reporte JSON `top-tasks` por línea visible (`limit: 100`), sin códigos de plan ni última ejecución | Ranking (ejecuciones, cumplidas, % cumplimiento, criticidad, tipo, sistema, línea, creador, planes, última ejecución), ejecuciones por equipo/criticidad, resumen | `top-tasks` por línea (limit 100) |
| 03 | Planes validados por revisor | Detecta `validations` del detalle (`GET /plans/{id}`) de cada plan accesible (`GET /plans` o, para operario, `GET /operators/me/plans`); sin `GET /users?occupation=technician` ni `/reports/validated-plans` en JSON; filtro por línea y fecha de validación en cliente | Tabla con plan enlazado, línea, creador, criticidad, revisor, fecha, observaciones, estado; barras por revisor; resumen | `validated-plans` por revisor presente |
| 04 | Desempeño de operarios | Con acceso a `/plans`: planes finales + detalle + intervenciones + asignaciones (corte por fecha). Si falla (operario), usa `GET /operators/me/plans` + `operator-performance` JSON por plan; `operatorId` usa el nombre y `taskCompliance` queda `null` | Tabla por plan/operario/criticidad (intervenciones, cumplidas, cumplimiento, tareas cumplidas), barras por criticidad, resumen | `operator-performance` por plan presente |
| 05 | Desempeño por plan | `/reports/lines-comparison` (acotado por líneas visibles) + detalle de cada plan; corte por fecha de creación | Tarjetas por plan (estado, creador, cobertura, motivos de desequilibrio, tareas por sistema/criticidad, pastel por tipo y por sistema) + tabla plan-sistema; si el rol no puede leer el detalle de un plan (operario), se muestran los totales por sistema del reporte sin desglose de criticidad ni fecha de creación | `lines-comparison` |
| 06 | Criticidad, cumplimiento y reinspecciones | Admin y jefe (sin `lineIds`): planes finales + intervenciones + reinspecciones + operarios de línea + turnos (`/users?occupation=operator` solo admin). Técnico y operario (con `lineIds`): reportes JSON `criticality-performance`, `top-non-compliance` y `reinspection-vs-shift` del backend (que ya aplican visibilidad por rol y línea) | Por línea: cumplimiento global, Pearson, bullets por criticidad, barras por tipo, top 10 incumplimiento, brecha de reinspección vs promedio de turno; resumen | `criticality-performance`, `top-non-compliance`, `reinspection-vs-shift` |

- **Reglas del backend (Fase 7, `docs/reportes.md`):** ver
  [`api-integration.md`](./api-integration.md#47-reportes-fase-7). El backend calcula
  ocho reportes con visibilidad por rol y `format=json|pdf`; el frontend consume los JSON
  `line-plans`, `lines-comparison`, `top-tasks`, `operator-performance`,
  `criticality-performance`, `top-non-compliance` y `reinspection-vs-shift` según el rol
  (los tres últimos siempre para técnico/operario y en el PDF de todos), y los ocho en
  PDF. El reporte 03 y los caminos de admin/jefe para 02/04/06 se calculan en cliente con
  datos base. Todas las páginas muestran una nota de alcance indicando la fuente y el
  alcance del rol; el índice enlaza los seis reportes para todos los roles.
- **Exportación PDF (`useReportPdfExport`):** ejecuta las peticiones de la estrategia en
  serie, descarga cada PDF con enlace temporal y toast de resultado; si no hay datos
  avisa “Sin datos para exportar”. El orden activo de la tabla se traduce a `sort_by`/
  `order` con `pdfSortParams` cuando la columna está mapeada.
- **Relaciones:** consume planes, tareas, intervenciones, reinspecciones, operarios,
  turnos y líneas; es la vista de analítica del sistema.
- **Limitaciones:** cálculo costoso en cliente para admin/jefe (N+1 y varios listados de
  200); `days` no se envía al backend (se filtra en cliente); el PDF de validaciones se
  pide por revisor y puede generar varios archivos; para el operario, los respaldos JSON
  no incluyen importes/fechas de plan ni `taskCompliance` (limitaciones de los contratos
  del backend).

---

## 13. Navegación rápida, notificaciones y shell

- **Command Palette (`/`):** búsqueda normalizada de secciones; navegación filtrada por
  permisos. No busca entidades del backend.
- **Notificaciones:** derivadas de `useDashboardSummary` (planes `validated`, equipos en
  riesgo/detenidos, reinspecciones pendientes); enlaces a `/plans`, `/systems` y
  `/execution`.
- **Badges laterales:** `pendingReview` en Planes y `openReinspections` en Ejecución.
- **Toasts:** resultados de mutaciones y avisos de sesión; se montan fuera del router en
  `main.tsx`.
- **Título del documento:** `AppShell` lo actualiza con `getPageTitle(pathname)`.

---

## 14. Estado de fases del backend (integrado de `docs/pendientes-fases-0-4.md`)

| Fase | Alcance | Estado documentado |
|---|---|---|
| 0–1 | Infraestructura Docker, configuración, CI, esquema inicial, Alembic | Implementado; migración y pruebas de integración pendientes de ejecutar contra BD real; falta script seed (F1-11) y actualizar informe (F1-10). |
| 2 | Seguridad, usuarios, roles, autorización por línea (RF35–RF37) | Implementado; pendientes: revocar tokens, límite de intentos de login, recuperar contraseña, flujo de login/401/403 en frontend (ya resuelto en el frontend actual). |
| 3 | Líneas, equipos, tareas (RF1–RF8, RF41) | Implementado; pendientes: detección de duplicados por similitud, historial de estados operativos, `SECRET_KEY` segura fuera de desarrollo. |
| 4 | Generación, validación y revisión de planes (RF9–RF16) | Implementado; decisiones de validación/revisión y estrategia marcadas como propuestas en docs (implementadas en código). |
| 5 | Asignación, ejecución y reinspecciones (RF17–RF24) | Implementado; decisiones confirmadas; pruebas de integración pendientes contra PostgreSQL real. |
| 6 | Sensores MongoDB y estado operativo con Redis (RF38–RF42) | Implementado; pendientes: autenticación por clave API para sensores, agregados precalculados si crece el volumen, pruebas de integración con servicios reales. |
| 7 | Reportes y consultas (RF25–RF34) | Implementado; pendientes: confirmar decisiones propias de reportes, agregados precalculados, pruebas de integración. |
| 8 | Cierre | Pendiente según la documentación previa. |

> Esta tabla refleja lo indicado en la documentación previa del equipo; en esta auditoría
> no se ejecutaron las pruebas de integración del backend (requieren Docker/PostgreSQL/
> MongoDB/Redis). Solo se ejecutaron las validaciones del frontend indicadas en
> [`audit-report.md`](./audit-report.md).
