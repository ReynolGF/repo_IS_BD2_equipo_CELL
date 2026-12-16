# Informe de auditoría, cambios y validaciones

## 1. Resumen ejecutivo

Se auditó el frontend `apps/frontend/gestion-planes-mantenimiento` (React 19 +
TypeScript + Vite + TanStack Router/Query + Zustand + Zod) y se integró su documentación
con la documentación existente del backend (`docs/`). El resultado es esta carpeta
`doc/` con 15 documentos temáticos y un documento unificado, más JSDoc/TSDoc añadido a
todos los archivos fuente del frontend en una primera fase.

En una **segunda fase de alineación**, solicitada a partir de los hallazgos principales,
se modificó únicamente la UI, su lógica de presentación/adaptación y las pruebas del
frontend para que la interfaz se comporte como el backend real en los puntos donde estaba
desalineada: permisos y alcance por rol en reportes y sensores, simulación de sensores
opt-in, asignación de planes en estados permitidos con operarios activos y fecha local,
autorizaciones por línea en técnicos, reinspecciones solo `pendiente`/`atendida`, filtrado
por todas las líneas de un equipo, carga de reportes compatible con cada rol y textos
coherentes con las reglas reales. **No se modificó nada de `apps/backend/**`** ni de la
documentación histórica `docs/**`, no se añadieron dependencias y se actualizó toda la
documentación de `doc/` (incluido el documento unificado).

**Estado de validación del frontend tras la alineación:** `oxlint` sin errores, `tsc -b`
sin errores, `vitest run` **56/56 archivos y 853/853 pruebas**, `vite build` exitoso.

**Conclusión:** la arquitectura por features/capas sigue bien aplicada y las conexiones
entre rutas, páginas, hooks, casos de uso, servicios y contratos de API son coherentes.
Los hallazgos N-01 a N-08, R-05, R-07 y R-08 quedaron resueltos; el resto de mejoras
recomendadas (rendimiento N+1, topes de 200, duplicación de esquemas, CI, etc.) se mantiene
como hoja de ruta documentada en §4 y §7.

## 2. Alcance y metodología

1. Inventario completo de archivos (frontend, backend, docs, configuración, CI, Docker).
2. Lectura del `package.json`, configuración Vite/Vitest/TS/Oxlint, punto de entrada,
   router y árbol generado.
3. Lectura de las 12 features del frontend (domain/application/infrastructure/presentation
   y composition), de `shared/*`, `app/*`, rutas y archivos de prueba.
4. Lectura de los routers, servicios, modelos y documentación del backend relevantes para
   validar contratos, roles y reglas de negocio.
5. Verificación automatizada de:
   - exportaciones sin documentar antes de la auditoría (821 exportaciones, 683 sin
     JSDoc/TSDoc según heurística);
   - archivos sin importadores (ninguno muerto; `routePermission.ts` se importa por efecto
     secundario y las rutas las referencia `routeTree.gen.ts`);
   - ciclos de importación (0 ciclos) e imports locales no resueltos (solo
     `./routeTree.gen`, generado por el plugin);
   - diferencias de `git diff` para confirmar que en la primera fase solo se añadieron
     comentarios en `src/`.
6. Ejecución de lint, typecheck, pruebas y build antes (baseline) y después de la
   documentación (fase 1) y tras la alineación (fase 2).
7. **Fase 2 (alineación):** contraste de cada hallazgo con el código del backend
   (permisos en routers/dependencias, servicios de reportes, `AuthorizationPolicy`,
   planes/reinspecciones, sensores) y ajuste de la UI y sus pruebas sin tocar
   `apps/backend/**`; actualización de `doc/`.

No se ejecutaron pruebas ni herramientas del backend (Python/Docker) en esta auditoría;
las afirmaciones sobre el backend provienen de la lectura de su código y de la
documentación previa del equipo (`docs/`).

## 3. Verificación de conexiones entre módulos

| Comprobación | Resultado | Evidencia / observaciones |
|---|---|---|
| Imports apuntan a archivos existentes | OK | `tsc -b` y escaneo de imports locales: 0 imports locales sin resolver (salvo `routeTree.gen` generado). |
| Exportaciones coinciden con imports | OK | `tsc -b` sin errores; no hay exports huérfanos. |
| Componentes reciben props correctas | OK | `tsc -b` (props tipadas) y 853 pruebas de componentes/hooks en verde. |
| Hooks usados correctamente | OK | `oxlint` con `react/rules-of-hooks: error` sin avisos; hooks de datos siempre dentro de `QueryClientProvider` (o `createTestQueryClient` en pruebas). |
| Servicios llamados desde los lugares correctos | OK | Páginas → hooks → casos de uso → servicios → `HttpClient`; no hay llamadas directas a Axios fuera de `shared/http` y servicios. |
| Rutas apuntan a páginas existentes | OK | `routes/-routes.test.ts` y `routes/-routePages.test.tsx`; todas las rutas del árbol montan componentes existentes. |
| Providers envuelven a los componentes que los necesitan | OK | `QueryClientProvider` en `main.tsx`; `RouterProvider`; `ExecutionProvider` en `ExecutionPage`; `ReadingsProvider` en `SensorsReadingsPage`; `ToastViewport` global. |
| Tipos compatibles entre módulos | OK | `tsc -b` sin errores; `verbatimModuleSyntax` obliga a imports de tipo explícitos. |
| Respuestas del backend procesadas correctamente | OK con salvedades | Todas las respuestas pasan por Zod; los reportes usan ahora los JSON del backend cuando el rol no puede leer planes y el detalle de validaciones para el reporte 03; quedan aproximaciones documentadas (campos ausentes en algunos JSON para técnico/operario, topes de paginación). |
| Formularios conectados con su validación | OK | Todos los formularios usan `validateForm` + esquema Zod y muestran errores por campo/general; los casos de uso revalidan con `validateSchema`. |
| Carga/actualización/eliminación conectadas | OK con salvedades | CRUD de catálogos completo; en planes no hay edición/borrado (no existe en backend); en operarios/técnicos la “eliminación” es baja lógica; los técnicos sincronizan autorizaciones por línea; en reportes y panel hay consultas derivadas. |
| Dependencias circulares | OK | 0 ciclos detectados en el grafo de imports de `src/`. |
| Componentes/servicios importantes desconectados | OK | No se encontraron archivos muertos; `GET /tasks` del backend no se usa (decisión documentada); algunos endpoints del backend no tienen UI (§4.4). |
| Pruebas | OK | 56 archivos / 853 pruebas en verde. |
| Lint / tipos / build | OK | `oxlint` 0 avisos, `tsc -b` 0 errores, `vite build` exitoso. |

## 4. Hallazgos

Los hallazgos se detectaron en la auditoría inicial (fase 1, solo documentación). La
columna **Estado** refleja la situación tras la fase 2 de alineación de la UI con el
backend.

### 4.1 Correcciones necesarias (errores o riesgos reales)

| ID | Hallazgo | Ubicación | Causa | Impacto | Estado y resolución |
|---|---|---|---|---|---|
| N-01 | **Simulación automática de sensores escribe datos reales**: al abrir `/sensors` o `/sensors/readings` con rol técnico/admin se envían lecturas simuladas de todos los sistemas cada segundo a MongoDB. | `features/sensores/presentation/hooks/useSensorAutoSimulation.ts`, `SensorsPage.tsx`, `useReadingsWorkspace.ts` | Funcionalidad de demo pensada para alimentar las gráficas en vivo. | Contamina el histórico real, distorsiona estadísticas/criticidad/reportes y genera una petición por sistema y segundo. | **Resuelto.** `useSensorAutoSimulation(enabled = false)` es opt-in; solo técnico/admin ven el botón “Simular lecturas”/“Detener simulación” y las lecturas se envían únicamente mientras esté activo. `useReadingsWorkspace(simulationEnabled = false)` propaga el estado. |
| N-02 | **El reporte 03 (validaciones) falla para no administradores por diseño de datos**: `ValidatedPlansReport` carga técnicos con `GET /users?occupation=technician` (solo admin) y el resto de reportes dependen de `/plans` y `/plans/{id}` que el operario no puede leer. | `features/reports/infrastructure/services/ReportGateway.ts`, `reports/validatedPlansReport.ts` | El frontend restringía `/reports` a admin (`reports.view`), por lo que no se manifestaba. | Al habilitar `reports.view` a jefe/técnico/operario, los reportes fallarían o saldrían vacíos. | **Resuelto.** El reporte 03 deriva de `validations` del detalle de cada plan accesible (`GET /plans` o `GET /operators/me/plans` para operario) y ya no usa `/users?occupation=technician` ni `validated-plans` JSON; 02/04 usan `top-tasks`/`operator-performance` JSON como respaldo para el operario; 06 usa los tres JSON del backend (`criticality-performance`, `top-non-compliance`, `reinspection-vs-shift`) cuando hay `filter.lineIds` (técnico/operario). |
| N-03 | **Asignación de planes desde la UI queda bloqueada tras la primera asignación**: `PlanMapper` convierte `approved` + operarios asignados en estado visual `asignado`; `canPlanAction("assign")` solo permite asignar desde `aprobado`. | `features/plans/infrastructure/mappers/PlanMapper.ts`, `features/plans/domain/state/planWorkflow.ts`, `PlanDetailPage.tsx` | El modelo visual con `asignado` no coincidía con el backend, que mantiene `approved` hasta la primera intervención y permite asignar en `approved` o `in_execution`. | El administrador no podía añadir un segundo operario ni reasignar desde la UI aunque el backend lo permita. Además, `PlanAssignmentPanel`/`PlanTasksPanel` solo mostraban responsable con un único operario (`assigneeId`). | **Resuelto.** `PLAN_TRANSITIONS` permite `assign` desde `aprobado`, `asignado` y `en-ejecucion`; `PlanAssignmentPanel` muestra la insignia “Asignado” sin conteos inventados y `PlanTasksPanel` muestra en “Responsables” todos los operarios asignados al plan. |
| N-04 | **`AssignPlanModal` ofrece operarios inactivos y usa fecha UTC**: no filtraba `operator.isActive` y calculaba `assignmentDate` con `new Date().toISOString().slice(0,10)`. | `features/plans/presentation/components/AssignPlanModal.tsx` | Filtro solo por `lineIds`; fecha tomada en UTC. | El backend rechaza operarios inactivos (422) y la fecha puede ser distinta a la local cerca de medianoche. | **Resuelto.** Filtra operarios activos, marca los de otras líneas como no disponibles, calcula la fecha local con `localDateString()` (`shared/utils/formatLocalDate.ts`) y el texto aclara que el backend solo asigna el plan. |
| N-05 | **Pérdida de permisos por línea al editar técnicos**: `TechnicianMapper` reducía las autorizaciones a `canGenerate = every(...)` / `canValidate = every(...)` y `syncAuthorizations` aplicaba el mismo par booleano a todas las líneas. | `features/technicians/infrastructure/mappers/TechnicianAPI.ts`, `TechnicianService.ts`, `TechnicianFormModal.tsx` | El modelo `Technician` no conservaba autorizaciones por línea. | Un técnico con `can_generate` en una línea y `can_validate` en otra perdía esa granularidad al guardar; el formulario mostraba ambos checks marcados por defecto. | **Resuelto.** `Technician.authorizations` (`lineId`, `lineName`, `canGenerate`, `canValidate`) modela los permisos reales; `TechnicianFormModal` tiene casillas independientes por línea (“Autorizar/Generar/Validar <Línea>”); `TechnicianDetailModal` los muestra; `TechnicianService.syncAuthorizationEntries` solo hace `PUT`/`DELETE` en líneas nuevas, cambiadas o retiradas. El DTO agregado se mantiene por compatibilidad. |
| N-06 | **El estado `cerrada` de reinspección no existe en el backend**: la UI definía `cerrada`, `ReinspectionAction = "resolve" \| "close"`, `canReinspectionAction("close")` y un filtro `cerrada` que `listCompatReinspections` cortaba devolviendo `[]`. | `features/execution/domain/entities/executionPlan.ts`, `executionWorkflow.ts`, `ExecutionService.ts`, `executionLabels.ts` | Evolución histórica del modelo de reinspecciones. | Estado muerto y filtro sin sentido; riesgo de asumir un cierre de reinspección que el backend no implementa. | **Resuelto.** Eliminados `cerrada`/`close` de entidades, workflow, servicio, etiquetas y UI; estados `pendiente`/`atendida` y transición única `resolve` (`pendiente → atendida`); una reinspección está abierta solo en `pendiente`. |
| N-07 | **Filtro/visibilidad de líneas en sensores y panel**: `SensorService.getHistory` y `useReadingsWorkspace` usaban solo la primera línea del equipo (`system.lineId`); `DashboardService.loadLines()` no filtraba por `scope.lineIds`. | `features/sensores/infrastructure/services/sensorService.ts`, `useReadingsWorkspace.ts`, `features/dashboard/infrastructure/services/DashboardService.ts`, `DashboardPage.tsx` | El backend permite equipos en varias líneas (`line_ids`) pero el frontend los reducía a la primera. | Equipos multi-línea no aparecían en sus líneas secundarias; el panel de un técnico mostraba todas las líneas (con métricas vacías en las ajenas). | **Resuelto.** `SensorService.getHistory`, `useReadingsWorkspace` (`lineSystems`) y las opciones de línea de `SystemsPage`/`SensorsPage` usan todos los `lineIds` del equipo (con compatibilidad con `lineId` primario); `DashboardService` filtra líneas y alertas por `scope.lineIds` salvo admin/jefe. |
| N-08 | **Acceso de UI desalineado con el backend en reportes y sensores**: `/reports` solo admin aunque el backend permite a todos los roles con alcance por línea; `/sensors` y `/sensors/readings` excluían al operario aunque el backend le permite consultar el estado operativo. | `shared/domain/auth/permissions.ts`, `routes/_authenticated/reports.tsx`, `routes/_authenticated/sensors/index.tsx`, `docs/reportes.md`, `docs/sensores-y-cache.md` | Matriz de permisos de UI más restrictiva que el backend. | Funcionalidades disponibles en la API no accesibles desde la SPA. | **Resuelto.** `reports.view` concedido a admin/jefe/técnico/operario y `sensors.view` al operario; `SensorsPage` redirige al operario a `/sensors/readings` donde solo ve estado operativo; los enlaces de lecturas/criticidad se condicionan a `canReadSensors`/`canReadSensorCriticality` (el operario ve “Ver estado operativo”); los reportes acotan líneas por rol. |

### 4.2 Mejoras recomendadas (rendimiento, mantenibilidad, UX)

| ID | Hallazgo | Ubicación | Estado / recomendación |
|---|---|---|---|
| R-01 | **Patrón N+1 generalizado**: planes, líneas, tareas, operarios, técnicos, turnos, ejecución y reportes consultan detalle/intervenciones/asignaciones por cada plan. | `PlanService`, `LineService`, `TaskService`, `OperatorService`, `TechnicianService`, `ShiftService`, `ExecutionService`, `ReportGateway` | **Pendiente.** Usar los filtros y paginación del backend (`/plans?id_line=&status=&limit=&offset=`), añadir endpoints de agregados o cargar en paralelo con límite de concurrencia; cachear catálogos estables con `staleTime` mayor. El reporte 03 añade una lectura de detalle por plan (ver §5.2 de `api-integration.md`). |
| R-02 | **Topes silenciosos de 200 elementos** en listados de líneas, planes, equipos, usuarios y tareas, y filtros/paginación en cliente. | Servicios citados; páginas de catálogos y planes | **Pendiente.** Paginar en servidor o implementar `getAllPages` (ya existe en `ExecutionService`/`ReportGateway`) en el resto de servicios; mostrar el total real. |
| R-03 | **Reportes recalculados en el cliente** (02, 04, 06 y partes de 01/03/05) con muchos fetch y lógica duplicada del backend. | `features/reports/infrastructure/reports/*` | **Parcial.** El reporte 03 deriva del detalle de planes; 02/04/06 usan los JSON del backend según rol; admin/jefe siguen calculando 02/04/06 desde datos base. Migrar del todo a los JSON o unificar una sola fuente de verdad. |
| R-04 | **Duplicación de esquemas y lógica de carga** entre features: `operatorLinePlansSchema`, `planDetailSchema`, `interventionSchema` reaparecen en varios `*Api.schema.ts`; `loadLines`/`loadAllPlanSummaries` repetidos. | `features/*/infrastructure/schemas`, `features/*/services` | **Pendiente.** Extraer esquemas y clientes de recursos compartidos a `shared/` o a un módulo `api/` común. |
| R-05 | **Textos de UI desactualizados/imprecisos**: “Sesión JWT · acceso 8 h”; toast “quedó en revisión” al generar; badge “Aprobaciones” para validaciones técnicas; hint de tareas “solo equipos de líneas autorizadas”; notas de planes/detalle “demostración”/“pendientes de confirmación”; texto de asignación “las tareas se distribuyen de forma equilibrada”; “Datos calculados por el backend” en el índice de reportes. | `LoginPage.tsx`, `GeneratePlanModal.tsx`, `ValidatedPlansPage.tsx`, `TaskFormModal.tsx`, `PlansPage.tsx`, `PlanDetailPage.tsx`, `AssignPlanModal.tsx`, `ReportsIndexPage.tsx`, `Dashboard*` | **Resuelto.** Textos corregidos: login “vigencia definida por el servidor”; botón “Generar plan” y toast “borrador pendiente de validación”; insignia “Validaciones”; hint “Se listan todos los equipos registrados…”; notas de planes/detalle/panel alineadas con reglas reales; asignación aclara que solo se asigna el plan y usa fecha local; índice y páginas de reportes describen la fuente y alcance por rol; “Cumplimiento” sin “demo/demostrativo”. |
| R-06 | **Candidatos a técnico de apoyo aproximados**: se derivan de creadores de tareas y validadores del plan, no de autorizaciones de la línea; pueden incluir técnicos no autorizados o inactivos. | `ExecutionMapper.supportTechniciansFromDetail` | **Pendiente.** Exponer en backend un endpoint de técnicos autorizados por línea (o usar `GET /lines/{id}/authorizations`) y filtrar activos. |
| R-07 | **Restricción extra en `ActiveReinspectionsPanel`**: ocultaba “Registrar resultado” si había técnico de apoyo con otro nombre, aunque el backend permite resolver a cualquier técnico autorizado de la línea. | `ActiveReinspectionsPanel.tsx` | **Resuelto.** Eliminada la prop/restricción `userName`; cualquier técnico con `execution.resolveReinspection` puede resolver una reinspección pendiente, igual que en `ReinspectionsPage`. |
| R-08 | **Validación de UI de `planWorkflow`**: `isLineAuthorizedForValidation` caía a `user.lineIds` si `validateLineIds` no estaba presente, lo que podía mostrar el botón de validar en líneas no autorizadas para validar. | `features/plans/domain/state/planWorkflow.ts` | **Resuelto.** Usa `validateLineIds ?? []`; sin `validateLineIds` no se asume autorización de validación. `GeneratePlanModal` usa igualmente `generateLineIds ?? []`. |
| R-09 | **Carga innecesaria de criticidad** para roles sin acceso en `useSystem`/`SystemDetailModal`. | `SystemService.getSystemById`, `SystemDetailModal.tsx` | **Parcial.** `SystemsPage` solo pide criticidad con `canReadSensorCriticality` y los enlaces a lecturas se condicionan a `canReadSensors`; `useSystem`/`getSystemById` siguen consultando criticidad al abrir el detalle (403 absorbido → `null`). |
| R-10 | **`PlanService.validatePlan`/`reviewPlan` envían propiedades `undefined`** en el cuerpo; `updateSystem`/`updateOperator`/`updateTechnician` podrían omitir campos vacíos. | `PlanService.ts`, servicios de catálogos | **Parcial.** `validatePlan`/`reviewPlan` ya construyen el payload solo con campos definidos; queda revisar `updateSystem`/`updateOperator`. |
| R-11 | **Calidad de datos**: `OperatorService.loadReinspections` solo lee la primera página de 200; `TechnicianService` no pagina; `/lines?limit=200` etc. | Servicios | **Pendiente.** Reutilizar paginación completa; validar totales. |
| R-12 | **Configuración del repositorio**: `package.json` en la raíz declara solo `axios` (duplicado con el frontend) y no hay CI de frontend; `docker-compose.yml` no incluye frontend. | raíz, `.github/workflows/backend-ci.yml` | **Pendiente.** Eliminar el `package.json`/lock de la raíz o convertirlo en workspace; añadir workflow de frontend (`npm ci`, `lint`, `typecheck`, `test`, `build`) y, si se desea, Dockerfile/servicio del frontend. |
| R-13 | **`useSensorAutoSimulation` se invoca en dos sitios** (`SensorsPage` y `useReadingsWorkspace`), lo que duplicaría el bucle si ambos componentes coexistieran. | `SensorsPage.tsx`, `useReadingsWorkspace.ts` | **Parcial.** Ambos puntos usan ahora `enabled` explícito con `false` por defecto y botón opt-in; sigue habiendo dos puntos de activación en páginas distintas. Mover la activación a un único punto si se unifican vistas. |
| R-14 | **Duplicación de textos/etiquetas de estado**: `STATUS_ACCENT` repetido en `PlanBoard` y `PlanCard`; etiquetas de turno en `ShiftAPI` y `OperatorAPI`; `OperatorComplianceChart`/`EquipmentSeverityChart` recalculan máximos/ticks con lógica propia. | archivos citados | **Pendiente.** Centralizar en mapas compartidos (`shared/types/domain.ts` o utilidades de gráficos). |

### 4.3 Observaciones de documentación previa del backend (verificadas contra el código)

| Observación | Evidencia |
|---|---|
| La clave de caché documentada en `docs/decisiones-backend.md` como `equipo:{id}` es en realidad `equipment:status:{id}` (como ya indica `docs/sensores-y-cache.md`). | `apps/backend/app/services/status_cache.py` (`KEY_PREFIX = "equipment:status:"`). |
| Las decisiones de validación/revisión de planes y estrategia figuran como “Propuesta” en `docs/planes.md`, pero están implementadas en el código (`plan_generation.py`, `plan_states.py`, `generatePlanSchema`). | Código backend y frontend. |
| `docs/seguridad-y-usuarios.md` lista como pendiente el “flujo de login y manejo de 401/403 en el frontend (F2-12)”; el frontend actual ya lo implementa (`AuthService`, `HttpClient`, `AppShell`, `LoginPage`). | `features/auth/*`, `shared/http/httpClient.ts`, `app/layout/AppShell.tsx`. |
| La documentación previa indica que las pruebas de integración y migraciones nunca se ejecutaron contra bases reales. No se contradice ni se verificó en esta auditoría (no se ejecutó Docker/Python). | `docs/pendientes-fases-0-4.md`, `docs/reportes.md`, `docs/ejecucion-y-reinspecciones.md`. |
| Las notas de UI sobre estados “demostrativos” y “pendientes de confirmación” quedaron obsoletas frente a las reglas ya acordadas en la documentación del backend y se corrigieron en la fase 2. | `PlansPage.tsx`, `PlanDetailPage.tsx`, `DashboardPage.tsx` vs `docs/planes.md` y `docs/decisiones-backend.md`. |
| La documentación previa describe la simulación de sensores como alimentación automática de gráficas; el backend no distingue lecturas simuladas de reales (todas se guardan en MongoDB), por lo que la UI la convirtió en opt-in explícita. | `docs/sensores-y-cache.md`, `useSensorAutoSimulation.ts`. |

### 4.4 Endpoints del backend sin uso en la interfaz (no son errores, sí brechas de alcance)

`POST /auth/change-password`; `GET /users` y `GET /users/{id}` para roles distintos de
técnicos/operarios; `GET /tasks`; filtros de `GET /plans`; `DELETE
/plans/{id}/assignments/{id_operator}/{fecha}`; `GET /lines/{id}/authorizations`;
`GET /health*`; gestión de jefes y administradores. Tras la alineación, los reportes JSON
`top-tasks`, `operator-performance`, `criticality-performance`, `top-non-compliance` y
`reinspection-vs-shift` **sí se consumen** (según rol) y `GET /reports/validated-plans`
en JSON dejó de usarse (solo PDF). Detalle en
[`api-integration.md`](./api-integration.md#3-endpoints-del-backend-sin-uso-en-el-frontend).

### 4.5 Fortalezas verificadas

- Separación consistente por capas y features; composition roots explícitos.
- Validación en frontera con Zod para respuestas de la API y entradas de casos de uso.
- Manejo centralizado de errores y del 401 con limpieza completa de estado privado.
- Accesibilidad cuidada en `Modal` (foco atrapado/restaurado), `DataTable` (`aria-sort`,
  filas navegables), gráficos con `aria-label` descriptivo y estados `role="status"`/
  `role="alert"`.
- Pruebas abundantes (853) con fábricas y helpers consistentes; cobertura configurada.
- Sin dependencias circulares ni código muerto; `oxlint` con reglas de hooks de React.
- Documentación JSDoc/TSDoc coherente con el comportamiento real tras la alineación.
- La UI replica el alcance por rol del backend (líneas visibles en panel, reportes,
  sensores, filtros de línea) y usa respaldos con endpoints permitidos para el operario.

## 5. Cambios realizados

### 5.1 Documentación fuente (JSDoc/TSDoc, fase 1)

- **Archivos modificados:** 383 archivos fuente del frontend en la fase 1 (todos los
  `.ts`/`.tsx` de `src/` excepto pruebas, `test/*`, `routeTree.gen.ts` generado y tipos de
  entorno, más `vite-env.d.ts`): encabezado de módulo y bloques JSDoc/TSDoc en las
  exportaciones (funciones, hooks, componentes, servicios, clases, mappers, esquemas,
  constantes e interfaces/tipos relevantes), ~1.076 bloques nuevos.
- **Calidad:** los comentarios se escribieron tras leer el código; en servicios, hooks,
  mappers y reglas de negocio incluyen parámetros, retorno, efectos secundarios,
  dependencias y limitaciones reales.
- **En la fase 2** se actualizaron además los JSDoc/TSDoc de los archivos cuya lógica
  cambió (simulación opt-in, alcance de reportes, autorizaciones por línea, workflow de
  planes, textos, etc.) para que sigan describiendo el comportamiento real.

### 5.2 Documentación nueva (`doc/`)

Se creó la carpeta `doc/` en la raíz del repositorio con:

| Archivo | Origen del contenido |
|---|---|
| `README.md` | Índice y visión general (nuevo; actualizado con la alineación y 853 pruebas). |
| `architecture.md` | Arquitectura frontend + decisiones y reglas del backend (`docs/decisiones-backend.md`, `planes.md`, etc.). |
| `project-structure.md` | Estructura de ambos proyectos (nuevo + inventario de `docs/`). |
| `routing.md` | Rutas, guards, permisos y search params (nuevo; matriz de acceso alineada). |
| `components.md` | Catálogo de componentes y jerarquías (nuevo). |
| `hooks.md` | Catálogo de hooks y claves de caché (nuevo). |
| `services.md` | Servicios frontend + resumen de servicios backend (nuevo). |
| `state-management.md` | Zustand, TanStack Query, context/reducer, URL y store externo (nuevo). |
| `api-integration.md` | Contrato HTTP, endpoints usados, inventario backend integrado de `docs/*.md`, brechas (nuevo + docs previos; §2.12 y §5 actualizadas). |
| `authentication.md` | Auth frontend + `docs/seguridad-y-usuarios.md` integrado (matriz de permisos alineada). |
| `data-models.md` | `docs/modelo-de-datos.md` + `docs/sensores-y-cache.md` + modelos frontend (nuevo `authorizations`, `ReportFilter.lineIds`, sin `cerrada`). |
| `functional-modules.md` | Funcionalidades frontend + reglas de fases 2–7 de `docs/*.md` + `docs/pendientes-fases-0-4.md` (secciones actualizadas con la alineación). |
| `data-flows.md` | Diagramas de secuencia/flujo (nuevo; flujos de reportes y simulación actualizados). |
| `dependencies.md` | `package.json`, `requirements*.txt`, `pyproject.toml`, compose, entorno y CI (sin cambios de dependencias). |
| `audit-report.md` | Este informe. |
| `documentacion-tecnica-unificada.md` | Concatenación de los documentos anteriores + anexo de los `docs/` originales del backend, regenerada tras la alineación. |

### 5.3 Alineación de la UI con el backend (fase 2)

Solo se modificaron archivos del frontend (`apps/frontend/gestion-planes-mantenimiento/src/**`)
y la documentación de `doc/`. Resumen por área:

- **Permisos y rutas:** `shared/domain/auth/permissions.ts` concede `reports.view` a los
  cuatro roles y `sensors.view` al operario. `SensorsPage` redirige a `/sensors/readings`
  si el rol no tiene `canReadSensors`. `SystemsPage`, `SystemDetailModal` y
  `DashboardHero` condicionan enlaces/acciones de sensores a `canReadSensors` y de
  criticidad a `canReadSensorCriticality`; el operario ve “Ver estado operativo”.
  `LoginPage` muestra “Sesión JWT · vigencia definida por el servidor”.
- **Sensores:** `useSensorAutoSimulation(enabled = false)` y botones “Simular lecturas”/
  “Detener simulación” solo para `canManageSensors` en `SensorsPage` y
  `SensorsReadingsPage`; `useReadingsWorkspace(simulationEnabled = false)`;
  `SensorService.getHistory` filtra por todos los `lineIds` del equipo (con
  compatibilidad con `lineId` primario); `useReadingsWorkspace` (`lineSystems`),
  `SensorsPage` y `SystemsPage` usan `lineIds` en filtros/opciones de línea.
- **Panel:** `DashboardService` filtra líneas y alertas por `scope.lineIds` salvo
  admin/jefe; textos de “Cumplimiento” (sin “demo/demostrativo”) en `DashboardHero`,
  `DashboardKpiGrid`, `DashboardLinesPanel`, `DashboardPage` y `DashboardMapper`.
- **Planes:** `planWorkflow.ts` permite `assign` desde `aprobado`, `asignado` y
  `en-ejecucion`; `isLineAuthorizedForValidation` usa `validateLineIds ?? []`.
  `AssignPlanModal` filtra operarios activos, calcula la fecha local con
  `localDateString()` (`shared/utils/formatLocalDate.ts`, nuevo), actualiza el texto y el
  mensaje de estado no asignable; `PlanAssignmentPanel` muestra “Asignado” sin conteos de
  tareas; `PlanTasksPanel` muestra “Responsables” con todos los operarios del plan;
  `GeneratePlanModal` usa `generateLineIds ?? []`, botón “Generar plan” y toast de
  borrador pendiente de validación; `PlanService.validatePlan`/`reviewPlan` omiten campos
  `undefined`; notas de `PlansPage` y `PlanDetailPage` actualizadas.
- **Ejecución y reinspecciones:** eliminados `cerrada`/`close` de
  `executionPlan.ts`, `executionWorkflow.ts`, `executionLabels.ts` y `ExecutionService.ts`;
  `REINSPECTION_TRANSITIONS` solo contiene `resolve`; `ActiveReinspectionsPanel` ya no
  restringe por `userName` y `ExecutionPage` adapta la llamada; textos de filtros
  (`pendiente` como abierto).
- **Técnicos:** `Technician` incluye `authorizations` (`TechnicianLineAuthorization`),
  `TechnicianRepository`/esquemas/mapper aceptan `authorizations`, `TechnicianService`
  implementa `syncAuthorizationEntries` (solo cambios por línea),
  `TechnicianFormModal` muestra casillas independientes por línea y
  `TechnicianDetailModal` los permisos por línea.
- **Reportes:** `ReportFilter.lineIds?` + esquema `reportFilter.schema.ts`;
  `useReportContext` añade `lineIds` para técnico/operario y `useReportFilters` limita
  `lineOptions` a sus líneas (sin usuario no filtra); `ReportGateway.resolveLines(lineId,
  allowedLineIds?)` acota líneas y devuelve `[]` fuera de alcance; se añadió
  `loadOperatorPlanSummaries()` (`GET /operators/me/plans`) y se eliminó
  `loadTechnicians`; `validatedPlansReport.ts` se reescribió para derivar de
  `validations` del detalle de planes; `executedTasksReport.ts` añade respaldo
  `top-tasks`; `operatorSeverityReport.ts` añade respaldo `operator-performance`;
  `criticalityReinspectionReport.ts` usa `criticality-performance`,
  `top-non-compliance` y `reinspection-vs-shift` cuando hay `filter.lineIds`;
  `ReportAPI`/`reportApi.schema.ts` ajustados; textos y notas de alcance actualizados en
  `ReportsIndexPage`, `ValidatedPlansPage`, `MostExecutedTasksPage`,
  `CriticalityReinspectionsPage` y `PlanPerformancePage`.
- **Otros textos y componentes:** hint de `TaskFormModal` (“Se listan todos los equipos
  registrados…”), insignia “Validaciones” en `ValidatedPlansPage`, y textos/etiquetas
  revisados en componentes de plan, panel y ejecución.
- **Pruebas (22 archivos actualizados):** expectativas de permisos y navegación,
  transiciones de plan y reinspección, textos nuevos, autorizaciones por línea en
  técnicos (formulario, detalle y sincronización), alcance de líneas en panel y reportes,
  simulación opt-in (por defecto no ingiere; con `enabled` sí), redirección del operario
  en sensores, carga por rol de reportes 02/04/06 y `localDateString`. Se añadieron 11
  pruebas nuevas (842 → 853).
- **Sin cambios en backend, `docs/` ni dependencias:** `git status` no muestra cambios en
  `apps/backend/**` ni en `docs/**`; `package.json`/lockfiles intactos.

### 5.4 Archivos que NO se modificaron

- `apps/backend/**`: intacto (ninguna regla, endpoint, esquema o migración tocada).
- `docs/**` (documentación previa del backend): intacta, conservada como fuente histórica.
- `package.json`, lockfiles, configuración Vite/TS/Oxlint/Vitest, `.env.example`,
  `docker-compose.yml`, `README.md` raíz y CI: intactos (sin dependencias nuevas; las
  mejoras de configuración se recomiendan en §4.2, no se aplicaron).
- `src/routeTree.gen.ts` y `dist/`: no editados a mano.

## 6. Validaciones ejecutadas

Directorio: `apps/frontend/gestion-planes-mantenimiento` (Windows, Node v24.21.0, npm
11.19.0).

| Comando | Momento | Resultado real | Observaciones |
|---|---|---|---|
| `npm run lint` (`oxlint`) | Baseline (fase 1) | **Exit 0**, sin avisos | — |
| `npm run typecheck` (`tsc -b`) | Baseline (fase 1) | **Exit 0** | — |
| `npm test` (`vitest run`) | Baseline (fase 1) | **Exit 0** — 56 archivos, 842 pruebas | — |
| `npm run build` (`tsc -b && vite build`) | Baseline (fase 1) | **Exit 0** | Aviso informativo `[PLUGIN_TIMINGS]` preexistente. |
| `npm run lint` | Tras alineación (fase 2) | **Exit 0**, sin avisos | — |
| `npm run typecheck` | Tras alineación (fase 2) | **Exit 0** | Incluye pruebas (`tsc -b`). |
| `npm test` (`vitest run`) | Tras alineación (fase 2) | **Exit 0** — **56 archivos, 853 pruebas aprobadas** (35,0 s en la última ejecución) | 11 pruebas nuevas; 0 fallos. |
| `npm run build` | Tras alineación (fase 2) | **Exit 0** — construido en 7,6 s | El aviso `[PLUGIN_TIMINGS]` persiste (preexistente). |
| Escaneo de imports/ciclos (script Node propio) | Fase 1 | 0 ciclos; 0 imports locales sin resolver (excepto `routeTree.gen` generado) | — |
| `git diff` filtrado (líneas añadidas no-comentario en `src/`) | Fase 1 | **0** | Confirmó que la fase 1 solo añadió comentarios. |
| `git status --short -- apps/backend docs` | Fase 2 | **Vacío** | Confirma que backend y `docs/` no se tocaron. |
| `git status --short -- apps/frontend/gestion-planes-mantenimiento` | Fase 2 | 407 entradas | 385 archivos de código fuente (384 modificados + `formatLocalDate.ts` nuevo) y 22 archivos de prueba. |

**Errores preexistentes:** ninguno en lint/typecheck/pruebas/build del frontend. El aviso
`[PLUGIN_TIMINGS]` de Vite/Rolldown es informativo y ya aparecía antes de los cambios.
**Errores introducidos:** ninguno detectado por las validaciones finales.

**No ejecutado:** pruebas, linter, mypy ni migraciones del backend (requieren Python
3.12, dependencias y Docker/PostgreSQL/MongoDB/Redis; no formaban parte del entorno de
esta auditoría). Tampoco se ejecutó `npm run test:coverage` (los umbrales están
configurados; la suite completa en modo normal sí se ejecutó).

## 7. Mejoras recomendadas (hoja de ruta sugerida)

1. **Corto plazo (alto impacto / bajo riesgo):**
   - Añadir workflow de CI para el frontend y limpiar el `package.json` raíz (R-12).
   - Completar la limpieza de payloads en `updateSystem`/`updateOperator` (R-10) y la
     carga condicionada de criticidad en `useSystem` (R-09).
   - Paginación completa y filtros en servidor (R-01, R-02, R-11).
2. **Medio plazo:**
   - Migrar del todo los reportes 02/04/06 de admin/jefe a los JSON del backend o a
     endpoints de agregados (R-03) y revisar que los JSON expongan los campos que hoy
     faltan para técnico/operario (`planCodes`, `lastExecutionAt`, `taskCompliance`).
   - Endpoint de técnicos autorizados por línea para apoyo (R-06).
   - Mover la activación de la simulación a un único punto si se unifican vistas (R-13).
3. **Largo plazo / calidad:**
   - Extraer esquemas/clientes compartidos y eliminar duplicaciones (R-04, R-14).
   - Revisar las decisiones de backend aún marcadas como propuestas y actualizar
     `docs/` o migrar su contenido a `doc/` como fuente única.

## 8. Limitaciones conocidas del proyecto (vigentes)

- Frontend: sin tests E2E ni pruebas contra backend real (todo con mocks/fábricas);
  cobertura no medida en esta ejecución; sin manejo de cambio de contraseña ni de
  recuperación; sin edición/borrado de planes desde la UI (el backend tampoco los expone);
  sin acciones para desasignar operarios de un plan o quitar equipos de una línea de
  forma individual (salvo editar el equipo); `msw` declarado pero no usado en las pruebas
  revisadas.
- Alineación: para técnico/operario algunos reportes usan los JSON del backend y muestran
  columnas vacías/`null` o desglose parcial porque esos contratos no exponen todos los
  campos del cálculo en cliente; `useSystem` sigue solicitando criticidad al abrir el
  detalle de un equipo; los candidatos a técnico de apoyo siguen siendo aproximados.
- Backend (según su documentación previa): sin revocación de tokens, sin límite de
  intentos de login, sin recuperación de contraseña, sin historial de estados operativos,
  sin agregados precalculados de sensores/reportes, `SECRET_KEY` por defecto de
  desarrollo, pruebas de integración/migración pendientes de ejecución contra servicios
  reales, y decisiones de reportes pendientes de confirmación por el equipo.

## 9. Conclusión

El frontend está conectado correctamente de extremo a extremo y es mantenible: la
frontera HTTP valida contratos, las rutas están protegidas y probadas, los estados
complejos usan reducers puros y las mutaciones invalidan caché de forma coherente. Tras la
fase de alineación, la UI refleja el comportamiento real del backend en permisos y alcance
por rol (reportes y sensores), simulación de sensores opt-in, asignación de planes,
autorizaciones por línea de técnicos, reinspecciones, equipos multi-línea y textos de
interfaz, sin modificar el backend ni añadir dependencias. La documentación de `doc/` y el
JSDoc/TSDoc permiten a un nuevo desarrollador localizar cada funcionalidad y entender sus
dependencias sin leer todo el código desde cero.
