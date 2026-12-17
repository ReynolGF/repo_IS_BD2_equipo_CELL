# Componentes

Catálogo de los componentes React implementados, su responsabilidad, props y relaciones.
Todos los componentes son **function components** tipados con TypeScript y, salvo
`ErrorPage`/`NotFoundPage`/`StatusPage` (páginas completas), se renderizan dentro de
`AppShell`. Los componentes de dominio reciben datos ya normalizados (no llaman a la API
directamente salvo los que se indican como “contenedor” o “con datos”).

## 1. Resumen por capas

```mermaid
flowchart TB
    Root[__root.tsx<br/>ErrorPage / NotFoundPage] --> Login[LoginPage]
    Root --> AuthLayout[AuthenticatedLayout<br/>PermissionGate]
    AuthLayout --> Shell[AppShell]
    Shell --> SideNav[SideNavBar → NavListSection]
    Shell --> Topbar[Cabecera: búsqueda, NotificationsMenu, usuario, logout]
    Shell --> Palette[CommandPalette → CommandPaletteItem]
    Shell --> Page[Página de la ruta]
    Global[ToastViewport<br/>fuera del router] -.toasts.-> Shell
```

## 2. Componentes compartidos (`src/shared/components`)

| Componente | Props principales | Responsabilidad / notas |
|---|---|---|
| `Avatar` | `name`, `soft?`, `size?` | Iniciales calculadas con `initials`; decorativo (`aria-hidden`). |
| `Badge` | `children`, `tone?` (`neutral`/`info`/`success`/`warning`/`danger`/`primary`/`accent`), `dot?`, `className?` | Etiqueta visual base. |
| `BrandMark` | `compact?` | Marca MantenIA (icono Hexagon + Activity y texto). |
| `Button` | Extiende `ButtonHTMLAttributes<HTMLButtonElement>`: `variant?` (`primary`/`secondary`/`ghost`/`subtle`/`danger`/`success`), `size?` (`small`/`medium`/`large`), `iconOnly?`, `fullWidth?`, `icon?` | Botón base; `type` por defecto `"button"`. |
| `ConfirmDialog` | `open`, `title`, `description`, `note?`, `confirmLabel?`, `confirmingLabel?`, `loading?`, `error?`, `onConfirm`, `onClose` | Diálogo de confirmación sobre `Modal`; bloquea cierre mientras `loading`. |
| `DataTable<T>` | `rows`, `columns: Column<T>[]`, `getRowId`, `caption`, `initialSort?`, `emptyMessage?`, `className?`, `onRowClick?`, `onSortChange?` | Tabla accesible con orden local (`aria-sort`), fila interactiva por clic/Enter/Espacio (ignora clics en enlaces/botones/inputs), estado vacío y notificación de orden para PDF. `Column<T>`: `key`, `header`, `accessor`, `render?`, `sortable?`, `align?`, `width?`. |
| `DetailList` | `items: DetailItem[]` (`label`, `value`, `wide?`) | `<dl>` etiqueta/valor para modales de detalle. |
| `DetailModal` | `open`, `onClose`, `title`, `description?`, `loading?`, `loadingLabel?`, `error?`, `errorMessage?`, `onRetry?`, `footer?`, `children` | Modal de detalle con estados de carga/error; usado por todos los `*DetailModal`. |
| `DomainBadge` | — | Exporta `TaskTypeBadge({type})`, `CriticalityBadge({criticality})`, `EquipmentStatusBadge({status})`, `SystemStatusBadge` (alias), `InterventionResultBadge({result})`, `PlanStatusBadge({status})`. Traducen valores de dominio a etiquetas/tonos/iconos. |
| `EmptyState` | `title`, `description?`, `action?`, `icon?` | Estado vacío reutilizable. |
| `ErrorState` | `message`, `onRetry?` | Bloque de error con `role="alert"` y botón “Reintentar”. |
| `FormField` | `id`, `label`, `required?`, `error?`, `hint?`, `wide?`, `children` | Etiqueta + control + error (`role="alert"`) o ayuda. No inyecta `aria-describedby`; los formularios lo hacen manualmente cuando aplica. |
| `LineCheckboxGrid` | `lines`, `selectedIds`, `onToggle(lineId)`, `loading?` | Selección múltiple de líneas para formularios de personal. |
| `LoadingState` | `label?` | Indicador de carga `role="status"`. |
| `Modal` | `open`, `onClose`, `title`, `description?`, `children`, `footer?`, `wide?` | Portal a `document.body`; foco atrapado (Tab/Shift+Tab), Escape y clic en overlay cierran, bloquea scroll del body, restaura foco previo y enfoca `[data-autofocus="true"]` o el primer control. |
| `Note` | `children` | Nota contextual (alcance, aclaraciones sobre datos o reglas). |
| `PageHeader` | `eyebrow?`, `title`, `description?`, `actions?` | Cabecera estándar de página (`<h1>`). |
| `ProgressBar` | `value`, `label?`, `tone?` (`brand`/`success`/`warning`/`danger`) | Barra accesible `role="progressbar"` con valor limitado 0–100. |
| `RowActions` / `RowActionButton` | `children`, `className?` / `label`, `icon`, `tone?` (`default`/`danger`) + props de botón | Acciones compactas de fila/tarjeta; detienen la propagación del clic. |
| `SearchInput` | `value`, `onChange(value)`, `placeholder?`, `label`, `id?`, `autoFocus?` | Input `type="search"` con `aria-label`; `autoFocus` marca `data-autofocus` para `Modal`. |
| `Segmented<T>` | `value`, `options` (`value`, `label`, `icon?`), `onChange`, `label` | Grupo de botones excluyentes (`aria-pressed`). |
| `StatsRow` | `items: StatItem[]` (`label`, `value`, `icon`, `tone?`), `columns?: 3 \| 4` | Fila de indicadores de catálogo. |
| `StatusPage` | `code`, `codeCaption`, `badge`, `title`, `description`, `documentTitle`, `path?`, `supportRef?`, textos de diagnóstico, `icon`, `actions`, `variant?`, `compactCode?` | Página completa para 404/errores/sesión no disponible; incluye `<title>` propio. |
| `AreaChart`, `DonutChart`, `Sparkline` (`charts/`) | Props específicas de datos/etiquetas/color | Gráficos SVG sin dependencias externas; `AreaChart` usado en dashboard y sensores; `DonutChart` en el panel; `Sparkline` en `SensorHistoryCharts`. `DashboardCharts.tsx` y los gráficos de reportes usan SVG/CSS propios. |

## 3. Componentes de layout y aplicación (`src/app/layout`)

| Componente | Responsabilidad | Efectos / notas |
|---|---|---|
| `AppShell` | Layout autenticado: sidebar, tarjeta de planta, `SideNavBar`, tarjeta de usuario con `useLogout`, topbar con breadcrumb, botón de búsqueda, fecha, `NotificationsMenu`, usuario y `<main>` con `children` + `CommandPalette`. | `useEffect` de título/cierre de sidebar; listener `/`; intervalo de 60 s de expiración; listener `mantenia:session-expired`; si no hay `user` renderiza `SessionUnavailableState`. |
| `AuthenticatedLayout` | Aplica `PermissionGate` al permiso de la ruta activa y monta `AppShell`. | Usa `useMatches` y `staticData.permission`. |
| `SideNavBar` / `NavListSection` | Navegación por secciones con badges de pendientes. | `useDashboardSummary`; filtrado por `hasPermission`. |
| `CommandPalette` / `CommandPaletteItem` | Navegación rápida con búsqueda normalizada; oculta opciones sin permiso. | Usa `Modal` y `SearchInput`; `uiStore`. |
| `NotificationsMenu` | Panel de novedades: planes por revisar, hasta 3 equipos en riesgo/detenidos y reinspecciones abiertas. | `useDashboardSummary`; listeners de clic externo/Escape. |
| `PermissionGate` | Sustituye el contenido por `EmptyState` si falta el permiso. | — |
| `ToastViewport` | Renderiza los toasts globales con icono/tono/cierre. | Montado en `main.tsx`; `aria-live="polite"`. |

## 4. Componentes por feature

### 4.1 `auth`

| Componente | Props | Notas |
|---|---|---|
| `LoginPage` | - | Página pública; formulario con validación `loginRequestSchema`, cuentas demo que rellenan credenciales (`admin@demo.cell`, `jefe@demo.cell`, `tecnico1@demo.cell`, `operario1@demo.cell` / `demo-clave-1`), toast de éxito y navegación a `/`. |
| `LoginBrandPanel` | — | Panel de marca estático (features y métricas demostrativas). |
| `SessionUnavailableState` | — | Estado de sesión no restaurada sobre `StatusPage`. |

### 4.2 `dashboard`

| Componente | Props | Notas |
|---|---|---|
| `DashboardPage` | — | Página contenedora; estados de carga/error; abre `SystemDetailModal` y `LineDetailModal`. |
| `DashboardHero` | `summary`, `firstName`, `greeting`, `todayLabel` | Cabecera con anillo SVG de cumplimiento (rotulado “Cumplimiento”) y accesos según permisos; a sensores solo con `canReadSensors` (el operario ve “Ver estado operativo” → `/sensors/readings`). |
| `DashboardKpiGrid` | `summary` | Cuatro KPIs. |
| `DashboardCharts` | `activity`, `pipeline` | `AreaChart` + `DonutChart`. |
| `DashboardPriorityPlansPanel` | `plans` | Lista de planes prioritarios; enlace a detalle o ejecución según permiso. |
| `DashboardEquipmentAlertsPanel` | `alerts`, `onSelectEquipment(id)` | Alertas interactivas. |
| `DashboardLinesPanel` | `lines`, `onSelectLine(id)` | Líneas con cumplimiento y alertas. |
| `DashboardRecentInterventionsPanel` | `interventions` | Últimas intervenciones. |
| `DashboardBottomStrip` | `summary` | Totales y enlace “Abrir reportes” (disponible para todos los roles con `reports.view`). |

### 4.3 `plans`

| Componente | Props | Notas |
|---|---|---|
| `PlansPage` | `search`, `onSearchChange` | Página de listado (tablero/tabla), filtros locales, `GeneratePlanModal`. |
| `PlansRoutePage` | — | Conecta search params con `PlansPage`. |
| `PlanBoard` | `plans`, `statuses`, `statusFilter` | Columnas por estado (`PLAN_STATUS_ORDER`: borrador, pendiente-revisión, rechazado, aprobado, asignado, en-ejecución, completado). |
| `PlanCard` | `plan` | Tarjeta del tablero; enlaza a `/plans/$planId`. |
| `PlanTable` | `plans`, `isFetching`, `onOpenPlan` | Tabla de planes con `DataTable`. |
| `GeneratePlanModal` | `open`, `onClose`, `onCreated?` | Formulario de generación; solo líneas en `generateLineIds ?? []`. Botón “Generar plan”; el toast aclara que queda en borrador pendiente de validación. |
| `PlanDetailPage` | `planId` | Detalle del plan; acciones según permisos/estado; modales de validar, revisar y asignar; `TaskDetailModal`. |
| `PlanDetailRoutePage` | — | Valida `planId` con `planIdSchema`. |
| `PlanHero` | `plan`, `completedTasks`, `canViewAssignments` | Cabecera del detalle. |
| `PlanParametersPanel` | `plan` | Mezcla solicitada, cobertura % y total. |
| `PlanTasksPanel` | `plan`, `canViewAssignments`, `onSelectTask(taskId)` | Tabla de tareas del plan; columna “Responsables” con todos los operarios asignados al plan (o “Sin asignar”). |
| `PlanReviewsPanel` | `reviews`, `latestReview`, `planStatus` | Historial de revisiones y aviso de rechazo. |
| `PlanAssignmentPanel` | `plan`, `canAssignPlan`, `onAssign` | Operarios asignados con insignia “Asignado” (sin conteos de tareas inventados) y botón de asignar. |
| `ValidatePlanModal` | `open`, `plan`, `onClose` | Validación técnica (solo `borrador` y línea autorizada). |
| `ReviewPlanModal` | `open`, `plan`, `onClose` | Aprobar o pedir nuevo plan con criterios. |
| `AssignPlanModal` | `open`, `plan`, `onClose` | Selección de operarios activos compatibles con la línea del plan (los de otras líneas se listan como no disponibles); envía la fecha local (`localDateString`) y permite asignar desde `aprobado`, `asignado` o `en-ejecucion`; aclara que el backend asigna el plan, no reparte tareas. |

### 4.4 `execution`

| Componente | Props | Notas |
|---|---|---|
| `ExecutionPage` | `search`, `onSearchChange` | Envuelve en `ExecutionProvider`; vista operario o vista general. |
| `ExecutionRoutePage` | — | Conecta search params con `ExecutionPage`. |
| `OperatorOverviewPanel` | `plans`, `lines`, `onSelectPlan` | Líneas y planes del operario. |
| `ExecutionPlanList` | `plans`, `selectedPlan`, `onSelectPlan` | Vista del operario: selector, hero, tareas, reinspecciones del plan, `InterventionForm` y `PlanInterventionsPanel`. |
| `InterventionForm` | `plan`, `task`, `onRecorded?` | Registro de intervención; se bloquea si el plan está completado o la tarea ya es `conforme`. |
| `PlanInterventionsPanel` | `planId`, `planCode?`, `allowReinspectionRequest?` | Historial de intervenciones y solicitud de reinspección de intervenciones propias. |
| `InterventionReinspectionModal` | `open`, `planId`, `intervention`, `onClose` | Solicitud de reinspección con técnico de apoyo opcional. |
| `ExecutionOverviewTable` | `plans`, `canViewOperators`, `canClosePlans`, `isCompleting`, `onComplete`, `onOpenPlan` | Tabla general (técnico/jefe/admin) con cierre de plan. |
| `ActiveReinspectionsPanel` | `plans`, `canResolveReinspection`, `onResolve` | Reinspecciones abiertas (`pendiente`) en la vista general; cualquier técnico con permiso puede resolver (sin restricción por `userName`). |
| `ReinspectionsPage` | — | Página `/execution/reinspections` con filtros, contadores, tabla y modales. |
| `ReinspectionDetailModal` | `open`, `reinspectionId`, `onClose` | Detalle bajo demanda (`GET /reinspections/{id}`). |
| `ResolveReinspectionModal` | `open`, `plan`, `reinspection`, `onClose` | Registro del resultado manual. |

### 4.5 `sensores`

| Componente | Props | Notas |
|---|---|---|
| `SensorsPage` | `search`, `onSearchChange` | Página `/sensors`; si el rol no lee sensores (`canReadSensors`, p. ej. operario) redirige a `/sensors/readings`; monitoreo en vivo e histórico con filtros por todos los `lineIds` del equipo; botón “Simular lecturas”/“Detener simulación” (opt-in) solo si `canManageSensors`. |
| `SensorsRoutePage` | — | Conecta search params. |
| `SensorFilters` | `search`, `lineOptions`, `systemOptions`, `onSearchChange` | Línea, sistema, ventana y métrica (`Segmented`). |
| `SensorKpis` | `focusedSystemName`, `focusedLiveSystem`, `liveRowsCount`, `liveAlerts`, `liveIsError`, `updatedLabel` | KPIs de últimas lecturas. |
| `LiveMonitoringPanel` | `systemOptions`, `selectedSystemId`, `onSelectSystem`, `focusedLiveSystem`, `liveScopeLabel`, `updatedLabel`, estados de consulta, `onRetry`, `liveHistory` | Tres gráficos en vivo (últimos 60 puntos). |
| `SensorHistoryCharts` | `metric`, `range`, `chartTitle`, `unit`, `chartData`, `metricSeries`, `systemStatus`, `isFetching` | Gráfico histórico agregado + estado operativo con sparklines. |
| `SensorHistoryTable` | `series`, `metric`, `unit`, `onSelectSystem` | Resumen histórico por sistema. |
| `SensorsReadingsPage` | — | Página `/sensors/readings`; envuelve `ReadingsProvider` y compone `ReadingsFilters`, `LiveReadingsPanel`, `SystemStatusPanel`, `LineSystemsStatusPanel`, `RawReadingsPanel`, `ReadingStatsPanel` (x2), `IngestReadingsPanel`, `RejectedReadingsPanel`. Para el operario solo se muestran los paneles de estado; el botón de simulación (opt-in, estado local) solo aparece si `canManageSensors` y se pasa a `useReadingsWorkspace(simulation)`. |
| `ReadingsFilters` | `lines`, `lineSystems`, `selectedSystem`, `canRead` | Filtros del workspace de lecturas. |
| `LiveReadingsPanel` | `items`, `isPending`, `isError`, `onRetry`, `liveTimestamp` | Última lectura por métrica. |
| `RawReadingsPanel` | `selectedSystemName`, `isPending`, `isError`, `onRetry`, `page` | Tabla paginada de lecturas crudas. |
| `ReadingStatsPanel` | `title`, `scopeName`, `caption`, `emptyMessage`, `errorMessage`, `rows`, `isPending`, `isError`, `onRetry`, `systemName(id)` | Tabla de estadísticas reutilizable. |
| `IngestReadingsPanel` | `isSubmitting`, `onAddToBatch`, `onIngest` | Constructor de lote y envío. |
| `RejectedReadingsPanel` | `data`, `isPending`, `isError`, `onRetry` | Tabla de lecturas rechazadas. |
| `SystemStatusPanel` | `selectedSystem`, `isPending`, `isError`, `data`, `onRetry`, `canManage`, `isUpdating`, `onUpdateStatus` | Estado operativo + cambio para técnico/admin. |
| `LineSystemsStatusPanel` | `items`, `isPending`, `isError`, `onRetry`, `systems` | Estados de todos los sistemas de la línea. |

### 4.6 `reports`

| Componente | Props | Notas |
|---|---|---|
| `ReportsIndexPage` | — | Índice de los seis reportes, disponible para todos los roles; indica que el alcance de líneas depende del rol. |
| `GeneratedPlansPage`, `MostExecutedTasksPage`, `ValidatedPlansPage`, `OperatorPerformancePage`, `PlanPerformancePage`, `CriticalityReinspectionsPage` | — | Páginas de reporte; usan `useReportPage` + `ReportPageTemplate`. |
| `ReportLayout` | `title`, `description`, `reportLabel`, `lineId`, `days`, `lineOptions`, `onFilterChange`, `filterControls?`, `disclaimer`, `onExportPdf`, `isExporting?`, `exportDisabled?`, `children` | Cabecera, filtros de línea/periodo, botón PDF y nota. |
| `ReportPageTemplate<TReport>` | `filters`, `reportQuery`, `report`, `onExportPdf`, `isExporting`, `exportDisabled`, textos, `filterControls?`, `children(report)` | Carga/error + contenido. |
| `ReportSummary` | `items` | Tarjetas de resumen. |
| `ReportChartCard` | `title`, `subtitle?`, `action?`, `children` | Tarjeta de gráfico. |
| `HorizontalBarSummary` | `data`, `ariaLabel`, `title?`, `caption?` | Barras horizontales de planes/validaciones. |
| `EquipmentSeverityChart` | `equipment`, `title?` | Barras horizontales agrupadas por equipo y criticidad. |
| `OperatorComplianceChart` | `criticality`, `operators` | Barras verticales 0–100 % por operario. |
| `PlanPerformance` | `plans` | Tarjetas por plan con `SystemSeverityChart` y dos `ReportPieChart`. |
| `SystemSeverityChart` | `systems`, `title?` | Barras verticales por sistema y criticidad; `null` si faltan conteos. |
| `ReportPieChart` | `data`, `ariaLabel`, `size?`, `showLegend?` | Pastel SVG accesible. |
| `ReinspectionReport` | `lines` | Tarjetas por línea con bullet chart de criticidad, barras por tipo, tabla top 10 de incumplimiento y brecha por turno. |

### 4.7 Componentes de catálogos CRUD

| Feature | Página | Tarjetas/Tabla | Formulario | Detalle |
|---|---|---|---|---|
| `lines` | `LinesPage` (tarjetas) | — | `LineFormModal` | `LineDetailModal` |
| `systems` | `SystemsPage` | `SystemCard` | `SystemFormModal` | `SystemDetailModal` |
| `tasks` | `TasksPage` (`DataTable`) | — | `TaskFormModal` | `TaskDetailModal` |
| `operators` | `OperatorsPage` (`DataTable`) | — | `OperatorFormModal` | `OperatorDetailModal` |
| `technicians` | `TechnicianPage` (`DataTable`) | — | `TechnicianFormModal` (casillas por línea: “Autorizar <Línea>”, “Generar en <Línea>”, “Validar en <Línea>”) | `TechnicianDetailModal` (permisos por línea) |
| `shifts` | `ShiftsPage` (tarjetas) | — | — (sin CRUD) | `ShiftDetailModal` |

Patrón común de los catálogos CRUD:

1. La página consulta la lista con su hook (`useLines`, `useSystems`, …), filtra en el
   cliente y muestra `LoadingState` / `ErrorState` / estado vacío.
2. `useCrudDialogs<T>` gestiona `formOpen`, `editingItem`, `detailId`, `deletingItem`,
   `deleteError`, `isDeleting`, `openCreate`, `openEdit`, `closeForm`, `openDetail`,
   `closeDetail`, `requestDelete`, `closeDelete`, `confirmDelete`.
3. El modal de formulario se monta solo cuando está abierto (`if (!open) return null;` y
   contenido interno separado para reiniciar el estado), valida con `validateForm` y un
   esquema Zod, muestra errores por campo con `FormField`, error general con
   `role="alert"`, y al guardar muestra toast y cierra.
4. El borrado pide confirmación con `ConfirmDialog` y muestra el error del backend (por
   ejemplo 409 por dependencias) sin cerrar el diálogo.

## 5. Jerarquía de composición por página (ejemplos)

```text
DashboardPage
├── DashboardHero
├── DashboardKpiGrid
├── DashboardCharts (AreaChart, DonutChart)
├── DashboardPriorityPlansPanel
├── DashboardEquipmentAlertsPanel ──▶ SystemDetailModal (useSystem)
├── DashboardLinesPanel ────────────▶ LineDetailModal (useLine)
├── DashboardRecentInterventionsPanel
├── DashboardBottomStrip
└── Note

PlanDetailPage
├── PageHeader (acciones Validar / Revisar / Asignar)
├── PlanHero
├── PlanTasksPanel ──▶ TaskDetailModal
├── PlanParametersPanel
├── PlanReviewsPanel
├── PlanAssignmentPanel
├── ValidatePlanModal / ReviewPlanModal / AssignPlanModal
└── Note

SensorsReadingsPage (ReadingsProvider)
├── ReadingsFilters
├── LiveReadingsPanel
├── SystemStatusPanel / LineSystemsStatusPanel
├── RawReadingsPanel
├── ReadingStatsPanel (sistema) / ReadingStatsPanel (línea)
├── IngestReadingsPanel / RejectedReadingsPanel   (solo canManage)
└── Note
```

## 6. Reutilización y accesibilidad

- **Reutilización:** `Modal` es la base de `ConfirmDialog`, `DetailModal` y todos los
  formularios modales; `DetailModal` + `DetailList` se reutilizan en los cinco detalles
  de catálogo; `DataTable` se usa en tareas, operarios, técnicos, planes, ejecución,
  intervenciones, lecturas, estadísticas y reportes; los badges de dominio y los gráficos
  de reportes concentran el lenguaje visual.
- **Accesibilidad:** diálogos con `role="dialog"`, `aria-modal`, `aria-labelledby`/
  `aria-describedby`, foco atrapado y restaurado; tablas con `<caption class="sr-only">`
  y `aria-sort`; gráficos con `role="img"` y resumen textual en `aria-label`; estados de
  carga/error con `role="status"`/`role="alert"`; formularios con `aria-invalid` y ayudas
  asociadas cuando el componente lo permite.
- **Estilos:** clases compartidas en `shared/styles/components.module.css` y módulos por
  feature; los componentes compartidos aceptan `className` cuando se necesita extensión.
