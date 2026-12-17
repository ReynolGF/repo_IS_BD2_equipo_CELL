# Hooks personalizados

El frontend organiza la lógica de React en hooks por feature y en `shared/hooks`,
`app/hooks` y `app/layout` (la mayoría son hooks de TanStack Query construidos sobre los
casos de uso de `composition.ts`). Ninguno de los hooks de consulta llama directamente a
Axios: todos pasan por `useCase → servicio → HttpClient`.

## 1. Hooks de infraestructura transversal

| Hook | Archivo | Qué hace | Dependencias | Efectos / notas |
|---|---|---|---|---|
| `useFormErrors` | `shared/hooks/useFormErrors.ts` | Estado de errores de formulario: `fieldErrors`, `setFieldErrors`, `formError`, `setFormError`, `clearFieldError(field)`. | `useState` | `clearFieldError` solo crea un objeto nuevo si el campo tenía error. |
| `useCrudDialogs<T>` | `app/hooks/useCrudDialogs.ts` | Estado y acciones de los diálogos CRUD (alta/edición, detalle, confirmación de borrado, `deleteError`, `isDeleting`). Recibe `remove(id)` y `successToast(item)`. | `useToastStore`, `getErrorMessage` | `confirmDelete` ejecuta la mutación de borrado, muestra toast de éxito y guarda el mensaje de error si falla. |
| `useAuthorization` | `features/auth/presentation/hooks/useAuthorization.ts` | Expone `session`, `user`, `role`, `hasPermission(permission, role?)` y `can(rule)`. | `useSessionStore`, `roleHasPermission`, `UserRule` | No es un Context de React pese a su nombre: lee el store de Zustand. `hasPermission` y `can` están memoizados con `useCallback`. |
| `useExecutionScope` | `features/execution/presentation/hooks/useExecutionScope.ts` | Deriva `ExecutionScope` (`role`, `lineIds`, `userName`, `operatorId?`) desde `useAuthorization`. | `useAuthorization` | Memoizado con `useMemo`; devuelve `null` sin usuario. |
| `useReportContext` | `features/reports/presentation/hooks/useReportContext.ts` | Construye `ReportFilter` (`days`, `lineId?`, `lineIds?`) y `enabled` (hay usuario). Añade `lineIds: user.lineIds` para técnico y operario; admin y jefe no lo añaden (ven todas las líneas). | `useAuthorization` | Memoiza el filtro con `useMemo`. |
| `useReportFilters` | `features/reports/presentation/hooks/useReportFilters.ts` | Estado local de filtros de reporte (`lineId`, `days`, `lineOptions`, `update`). `lineOptions` se limita a `user.lineIds` para técnico/operario (sin usuario no filtra). | `useState`, `useLines`, `useAuthorization`, `reportFilterPatchSchema` | Ignora parches inválidos o líneas fuera de `lineOptions`. |
| `useReportPage` | `features/reports/presentation/hooks/useReportPage.ts` | Flujo común de página de reporte: filtros, consulta, orden de tabla, exportación PDF por estrategia y `exportDisabled`. | `useReportFilters`, `useReportPdfExport`, `getPdfStrategy` | `handleExportPdf` construye las peticiones con el contexto y llama a `exportPdfs`. |
| `useReportPdfExport` | `features/reports/presentation/hooks/useReportPdfExport.ts` | Descarga PDFs generados por el backend (varias peticiones en serie). | `reportUseCases.exportReportPdf`, `useToastStore` | `exportingRef` evita concurrencia; descarga blobs con enlaces temporales (250 ms entre archivos, revocación a 30 s); toasts de éxito/error/info. |

## 2. Hooks de layout

| Hook | Archivo | Qué hace | Efectos / notas |
|---|---|---|---|
| Uso directo de `useUIStore` / `useToastStore` | `app/layout/AppShell.tsx`, `CommandPalette.tsx`, `NotificationsMenu.tsx`, `SideNavBar.tsx`, `ToastViewport.tsx` | Leen y modifican `sidebarOpen`, `commandOpen`, `toasts`. | `AppShell` añade listeners globales y temporizadores (ver [`components.md`](./components.md)). |
| `useLogout` | `features/auth/presentation/hooks/useLogout.ts` | Cierre de sesión y navegación a `/login`. | `authUseCases.logout`, `clearPrivateState`, `useNavigate`; estado `isPending`. |

## 3. Hooks de autenticación

| Hook | Archivo | Qué hace | Dependencias | Efectos / notas |
|---|---|---|---|---|
| `useLogin` | `features/auth/presentation/hooks/useLogin.ts` | `useMutation` de `authUseCases.login`. | `authUseCases`, `useSessionStore` | En `onSuccess` guarda la sesión en `sessionStore` (persistida en `sessionStorage`). |
| `useLogout` | `features/auth/presentation/hooks/useLogout.ts` | Ejecuta logout, limpia estado privado y navega. | `authUseCases`, `clearPrivateState`, `useNavigate` | `clearPrivateState` borra token, sesión y caché de consultas. |
| `useAuthorization` | `features/auth/presentation/hooks/useAuthorization.ts` | Autorización de UI. | `useSessionStore` | Ver §1. |

## 4. Hooks de panel (`dashboard`)

| Hook | Archivo | Clave de caché | Notas |
|---|---|---|---|
| `useDashboardSummary` | `features/dashboard/presentation/hooks/useDashboardSummary.ts` | `dashboardKeys.summary(role ?? "guest", lineIds, operatorId)` | Habilita solo con rol; lanza error si no hay rol. Compartido por `DashboardPage`, `SideNavBar` y `NotificationsMenu`. |
| `useDashboardGreeting` | `features/dashboard/presentation/hooks/useDashboardGreeting.ts` | — | Calcula saludo (`Buenos días/tardes/noches`) y fecha de hoy una sola vez con `useState(() => new Date())`. |

## 5. Hooks CRUD (`createCrudHooks`)

`shared/query/createCrudHooks.ts` genera:

- `useList(...args)`: `useQuery` con `queryKey: keys.list(...args)`, `queryFn: list(...args)` y `enabled` opcional (`listEnabled`).
- `useDetail(id)`: `useQuery` habilitado solo si `id` es truthy; si no, lanza `"Identificador no disponible."`.
- `useCreate()`, `useUpdate()`, `useRemove()`: `useMutation` que al tener éxito invalida `keys.all` + `invalidate` mediante `invalidateKeys`.

Instancias registradas:

| Feature | Hooks exportados | Archivo | `keys.all` | Invalidaciones adicionales |
|---|---|---|---|---|
| Líneas | `useLines()`, `useLine(id)`, `useCreateLine()`, `useUpdateLine()`, `useDeleteLine()` | `features/lines/presentation/hooks/lineHooks.ts` | `["lines"]` | `dashboardKeys.all` |
| Sistemas | `useSystems(enabled = true, includeCriticality = true)`, `useSystem(id)`, `useCreateSystem()`, `useUpdateSystem()`, `useDeleteSystem()` | `features/systems/presentation/hooks/systemHooks.ts` | `["systems"]` (lista separada por `includeCriticality`) | `dashboardKeys.all` |
| Tareas | `useTasks()`, `useTask(id)`, `useCreateTask()`, `useUpdateTask()`, `useDeleteTask()` | `features/tasks/presentation/hooks/taskHooks.ts` | `["tasks"]` | `dashboardKeys.all`, `reportKeys.all` |
| Operarios | `useOperators()`, `useOperator(id)`, `useCreateOperator()`, `useUpdateOperator()`, `useDeleteOperator()` | `features/operators/presentation/hooks/operatorHooks.ts` | `["operators"]` | `shiftKeys.all`, `executionKeys.all`, `dashboardKeys.all` |
| Técnicos | `useTechnicians()`, `useTechnician(id)`, `useCreateTechnician()`, `useUpdateTechnician()`, `useDeleteTechnician()` | `features/technicians/presentation/hooks/technicianHooks.ts` | `["technicians"]` | `dashboardKeys.all` |

**Detalle de `useSystems`:** `list` usa `systemKeys.list(includeCriticality)` y
`listEnabled` recibe el primer argumento (`enabled`). `SystemsPage` pasa
`canReadSensorCriticality` como segundo argumento para no pedir lecturas de sensores a
roles sin permiso; `TaskFormModal` y `SystemFormModal` reutilizan `useSystems(true, false)`.

**Detalle de `remove`:** en operarios y técnicos `remove` no borra físicamente: el
servicio hace una baja lógica (`PATCH /users/{id}` con `is_active: false`).

## 6. Hooks de planes (`features/plans/presentation/hooks/planHooks.ts`)

| Hook | Tipo | Clave | Notas |
|---|---|---|---|
| `usePlans()` | Consulta | `planKeys.list()` | Devuelve `Plan[]` enriquecidos (el servicio hace N+1). |
| `usePlan(planId)` | Consulta | `planKeys.detail(planId)` | `enabled: Boolean(planId)`. |
| `usePlanMutation(mutationFn)` | Fábrica interna | — | `onSuccess`: `setQueryData(planKeys.detail(plan.id), plan)` e invalida `planKeys.all` y `dashboardKeys.all`. |
| `useGeneratePlan()` | Mutación | — | `generatePlan(dto)`. |
| `useValidatePlan()` | Mutación | — | `validatePlan(dto)`. |
| `useReviewPlan()` | Mutación | — | `reviewPlan(dto)`. |
| `useAssignPlan()` | Mutación | — | `assignPlan(dto)`; en asignación múltiple se invoca una vez por operario. |

## 7. Hooks de ejecución (`features/execution/presentation/hooks/`)

| Hook | Tipo | Clave / mutation | Side effects / invalidaciones |
|---|---|---|---|
| `useExecutionPlans()` | Consulta | `executionKeys.list(scope)` | Habilitado con `scope`. |
| `useOperatorOverview()` | Consulta | `executionKeys.operatorOverview(operatorId)` | Habilitado solo si `can(isOperator)`. |
| `usePlanInterventions(planId)` | Consulta | `executionKeys.planInterventions(planId, scope)` | Habilitado con `scope` y `planId`. |
| `useSupportTechnicians(planId)` | Consulta | `executionKeys.supportTechnicians(planId, scope)` | Habilitado con `scope` y `planId`. |
| `useCompatReinspections(filters)` | Consulta | `executionKeys.compatReinspections(filters, scope)` | Habilitado con `scope`. |
| `useCompatReinspection(reinspectionId)` | Consulta | `executionKeys.compatReinspection(reinspectionId, scope)` | Habilitado con `scope` e id. |
| `useCompletePlan()` | Mutación | `completeExecutionPlan(user, planId)` | Invalida `executionKeys.all`, `planKeys.all`, `reportKeys.all`. |
| `useRecordIntervention()` | Mutación | `recordIntervention(user, request)` | Invalida `executionKeys.all`, `planKeys.all`, `reportKeys.all`. |
| `useRequestInterventionReinspection()` | Mutación | `requestInterventionReinspection(user, request)` | Invalida `executionKeys.all`, `reportKeys.all`. |
| `useResolveReinspection()` | Mutación | `resolveReinspection(user, request)` | Invalida `executionKeys.all`, `reportKeys.all`. |

Estado local de la página de ejecución (no es un hook de datos):

- `ExecutionProvider` usa `useReducer(executionReducer, undefined, createInitialExecutionState)`.
- `useExecutionState()` y `useExecutionDispatch()` leen los contextos
  `ExecutionStateContext`/`ExecutionDispatchContext` y lanzan un error si se usan fuera
  del proveedor.
- `useEffect` en `ExecutionContent` despacha `task/synced` cuando cambia el plan
  seleccionado o la tarea seleccionada.

## 8. Hooks de sensores (`features/sensores/presentation/hooks/`)

| Hook | Tipo | Clave / mutation | Notas y side effects |
|---|---|---|---|
| `useSensorSeries(input)` | Consulta | `sensorKeys.history(query, scope)` | `staleTime: 15 s`, `refetchInterval: 30 s`; habilitado con usuario. |
| `useLiveSensors(input)` | Consulta | `sensorKeys.live(query, scope)` | `staleTime: 0`, `refetchInterval: 1000`, sin refetch en segundo plano, `retry: 1`. En cada respuesta llama a `liveHistoryStore.record(filterKey, systemId, snapshot)`. |
| `useLiveSensorHistory()` | Store externo | — | `useSyncExternalStore(liveHistoryStore.subscribe, getSnapshot, getSnapshot)`. |
| `useSensorAutoSimulation(enabled = false)` | Efecto | — | **Opt-in:** solo con `enabled === true` y `canManageSensors` inicia un bucle `setTimeout` de 1 s que envía lecturas simuladas de todos los sistemas al backend con `Promise.allSettled`; se detiene al desmontar o al pasar `enabled` a `false`. Por defecto no consulta sistemas ni ingiere. |
| `useSystemReadings(systemId, query, { enabled, live })` | Consulta | `sensorReadingKeys.system(systemId, query)` | `refetchInterval: live ? 1000 : false`. |
| `useIngestReadings()` | Mutación | `ingestReadings(systemId, readings)` | Invalida `sensorReadingKeys.all`, `sensorKeys.all`, `systemKeys.all`. |
| `useRejectedReadings(systemId, options)` | Consulta | `sensorReadingKeys.rejected(systemId, query)` | `enabled` configurable. |
| `useSystemReadingStats(systemId, query, enabled)` | Consulta | `sensorReadingKeys.statsSystem(systemId, query)` | Habilitado con `systemId && enabled`. |
| `useLineReadingStats(lineId, query, enabled)` | Consulta | `sensorReadingKeys.statsLine(lineId, query)` | Habilitado con `lineId && enabled`. |
| `useSystemStatus(systemId, enabled)` | Consulta | `sensorReadingKeys.statusSystem(systemId)` | `GET /equipment/{id}/status`. |
| `useLineSystemStatus(lineId, enabled)` | Consulta | `sensorReadingKeys.statusLine(lineId)` | `GET /lines/{id}/equipment-status`. |
| `useUpdateSystemStatus()` | Mutación | `updateSystemOperationalStatus(systemId, status)` | Invalida `sensorReadingKeys.statusAll`, `systemKeys.all`, `sensorKeys.all`, `dashboardKeys.all`. |
| `useReadingsWorkspace(simulationEnabled = false)` | Hook orquestador | — | Sincroniza reducer, consultas y acciones de la página `/sensors/readings`; propaga `simulationEnabled` a `useSensorAutoSimulation` y calcula `lineSystems` con todos los `lineIds` del equipo. Ver [`functional-modules.md`](./functional-modules.md#11-sensores-sensors-sensorsreadings). |

Estado local de lecturas: `ReadingsProvider` con `useReducer(readingsReducer, undefined,
createInitialReadingsState)`; `useReadingsState()` y `useReadingsDispatch()` validan el
contexto.

## 9. Hooks de reportes (`features/reports/presentation/hooks/reportHooks.ts`)

| Hook | Reporte | Clave |
|---|---|---|
| `useGeneratedPlansReport(lineId, days)` | 01 planes generados | `reportKeys.generatedPlans(filter)` |
| `useMostExecutedTasksReport(lineId, days)` | 02 tareas más ejecutadas | `reportKeys.mostExecutedTasks(filter)` |
| `useValidatedPlansReport(lineId, days)` | 03 planes validados | `reportKeys.validatedPlans(filter)` |
| `useOperatorSeverityReport(lineId, days)` | 04 desempeño de operarios | `reportKeys.operatorSeverity(filter)` |
| `usePlanPerformanceReport(lineId, days)` | 05 desempeño por plan | `reportKeys.planPerformance(filter)` |
| `useCriticalityReinspectionReport(lineId, days)` | 06 criticidad y reinspecciones | `reportKeys.criticalityReinspection(filter)` |

Todos usan `useReportContext(lineId, days)` (filtro memoizado con `lineIds` para técnico/operario + `enabled: Boolean(user)`); la clave de cada reporte incluye el filtro completo (`days`, `lineId?`, `lineIds?`), por lo que el alcance forma parte de la caché.

## 10. Resumen de claves de caché e invalidaciones

| Dominio | `all` | Consultas | Invalidado por |
|---|---|---|---|
| Dashboard | `["dashboard"]` | `summary(role, lines, operatorId)` | Mutaciones de líneas, sistemas, tareas, operarios, técnicos, planes, ejecución y estado operativo |
| Líneas | `["lines"]` | `list()`, `detail(id)` | CRUD de líneas |
| Sistemas | `["systems"]` | `list(includeCriticality)`, `detail(id)` | CRUD de sistemas, ingesta y estado operativo |
| Tareas | `["tasks"]` | `list()`, `detail(id)` | CRUD de tareas |
| Operarios | `["operators"]` | `list()`, `detail(id)` | CRUD/baja de operarios |
| Técnicos | `["technicians"]` | `list()`, `detail(id)` | CRUD/baja de técnicos |
| Turnos | `["shifts"]` | — (clave `all`) | Mutaciones de operarios |
| Planes | `["plans"]` | `list()`, `detail(id)` | CRUD de planes, ejecución (intervención/cierre) |
| Ejecución | `["execution"]` | `list(scope)`, `operatorOverview`, `planInterventions`, `supportTechnicians`, `compatReinspections`, `compatReinspection` | Mutaciones de operarios, ejecución |
| Reportes | `["reports"]` | una por reporte con el filtro | Mutaciones de tareas, ejecución |
| Sensores | `["sensors"]` | `live(query, scope)`, `history(query, scope)` | Ingesta y cambio de estado |
| Lecturas | `["sensor-readings"]` | `status*`, `statsSystem`, `statsLine`, `rejected`, `system` | Ingesta y cambio de estado |

Las claves incluyen el alcance (`role`, `operatorId`, `lineIds`) en dashboard, ejecución,
sensores y reportes, lo que evita reutilizar caché de un usuario con otro rol tras un
cambio de sesión; además `clearPrivateState()` ejecuta `queryClient.clear()` al cerrar
sesión.
