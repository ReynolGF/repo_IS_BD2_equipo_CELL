# Gestión de estado

El frontend combina cinco mecanismos de estado, cada uno con un propósito acotado:

| Tipo de estado | Herramienta | Ejemplos |
|---|---|---|
| Estado remoto / caché | TanStack Query v5 | planes, líneas, equipos, sensores, reportes, panel |
| Estado global de cliente | Zustand v5 | sesión, toasts, UI del shell |
| Estado local de página compleja | React Context + `useReducer` | ejecución y lecturas de sensores |
| Estado en la URL | Search params de TanStack Router + Zod | filtros de `/plans`, `/sensors`, plan activo en `/execution` |
| Store externo mínimo | `useSyncExternalStore` | histórico en vivo de la gráfica de sensores |
| Estado local de componente | `useState` | filtros de texto, modales, formularios |

## 1. TanStack Query (estado del servidor)

### 1.1 Configuración global (`src/app/queryClient.ts`)

```ts
queries: {
  staleTime: 30_000,          // 30 s
  gcTime: 5 * 60_000,         // 5 min
  retry: 1,
  refetchOnWindowFocus: true, // revalida al volver a la pestaña
  refetchOnReconnect: true,   // revalida al recuperar la conexión
}
mutations: { retry: 0 }
```

`main.tsx` monta `<QueryClientProvider client={queryClient}>`, registra
`listenForCrossTabInvalidation(queryClient)` y `clearPrivateState()` llama a
`queryClient.clear()` al cerrar sesión o expirar. En pruebas se usa
`createTestQueryClient()` (`retry: false`, `gcTime: Infinity`, `staleTime: 0`).

**Sincronización entre pestañas (`src/shared/query/crossTabSync.ts`).** Cada pestaña tiene su
propio `QueryClient` y su propia sesión (`sessionStorage`). Por eso `invalidateKeys` emite las
familias de claves invalidadas por `BroadcastChannel` (`cell-query-sync`, solo nombres de claves,
nunca datos); la pestaña receptora invalida esas claves en su propio `QueryClient` y reconsulta
con su propio token. No se reemite el mensaje, así que no hay bucles. Si `BroadcastChannel` no
existe (jsdom), la emisión es un no-op.

### 1.2 Claves de caché (`src/shared/query/queryKeys.ts`)

Cada dominio expone `all` (prefijo de invalidación) y funciones con parámetros:

| Dominio | Claves |
|---|---|
| Dashboard | `all: ["dashboard"]`; `summary(role, lines, operatorId?)` |
| Líneas | `all: ["lines"]`; `list()`; `detail(id)` |
| Sistemas | `all: ["systems"]`; `list(includeCriticality)`; `detail(id)` |
| Tareas | `all: ["tasks"]`; `list()`; `detail(id)` |
| Operarios | `all: ["operators"]`; `list()`; `detail(id)` |
| Técnicos | `all: ["technicians"]`; `list()`; `detail(id)` |
| Turnos | `all: ["shifts"]` |
| Planes | `all: ["plans"]`; `list()`; `detail(id)` |
| Ejecución | `all: ["execution"]`; `list(scope)`; `operatorOverview(operatorId?)`; `planInterventions(planId, scope)`; `supportTechnicians(planId, scope)`; `compatReinspections(filters, scope)`; `compatReinspection(id, scope)` |
| Reportes | `all: ["reports"]`; una función por reporte con el filtro completo `{ lineId?, lineIds?, days }` (`lineIds` lo añade `useReportContext` para técnico/operario) |
| Sensores | `all: ["sensors"]`; `live(query, scope)`; `history(query, scope)` |
| Lecturas | `all: ["sensor-readings"]`; `statusAll`, `statusSystem(id)`, `statusLine(id)`, `statsSystem(id, query)`, `statsLine(id, query)`, `rejected(id, query)`, `system(id, query)` |

`ExecutionKeyScope` (`role`, `operatorId`, `lineIds`) se incluye en las claves de
ejecución, sensores y reportes para aislar la caché entre usuarios/roles y alcances de
línea.

### 1.3 Invalidaciones tras mutaciones

| Mutación | Invalida |
|---|---|
| CRUD líneas | `lineKeys.all`, `dashboardKeys.all` |
| CRUD sistemas | `systemKeys.all`, `dashboardKeys.all` |
| CRUD tareas | `taskKeys.all`, `dashboardKeys.all`, `reportKeys.all` |
| CRUD/baja operarios | `operatorKeys.all`, `shiftKeys.all`, `executionKeys.all`, `dashboardKeys.all` |
| CRUD/baja técnicos | `technicianKeys.all`, `dashboardKeys.all` |
| Generar/validar/revisar/asignar plan | `setQueryData(planKeys.detail(id), plan)` + invalida `planKeys.all`, `executionKeys.all`, `dashboardKeys.all`, `reportKeys.all`, `operatorKeys.all` |
| Cerrar plan | `executionKeys.all`, `planKeys.all`, `reportKeys.all`, `dashboardKeys.all`, `operatorKeys.all` |
| Registrar intervención | `executionKeys.all`, `planKeys.all`, `reportKeys.all`, `dashboardKeys.all`, `operatorKeys.all` |
| Solicitar/resolver reinspección | `executionKeys.all`, `reportKeys.all`, `dashboardKeys.all` |
| Ingesta de lecturas | `sensorReadingKeys.all`, `sensorKeys.all`, `systemKeys.all` |
| Cambiar estado operativo | `sensorReadingKeys.statusAll`, `systemKeys.all`, `sensorKeys.all`, `dashboardKeys.all` |

`createCrudHooks` (`shared/query/createCrudHooks.ts`) implementa el patrón para los cinco
catálogos; `invalidateKeys(queryClient, keys)` ejecuta
`queryClient.invalidateQueries({ queryKey })` en bloque (sin `await`) y avisa por
`BroadcastChannel` al resto de pestañas del mismo navegador.

### 1.4 Refresco automático

| Consulta | `refetchInterval` | `staleTime` | Notas |
|---|---|---|---|
| `useLiveSensors` | 1000 ms | 0 | sin refresco en segundo plano, `retry: 1` |
| `useSensorSeries` | 30 000 ms | 15 000 ms | histórico |
| `useSystemReadings` con `live: true` | 1000 ms | defecto | lecturas crudas en vivo |
| `useDashboardSummary`, resto | sin intervalo | 30 s global | se refrescan al invalidarse (propia pestaña o aviso `BroadcastChannel` de otra), al recuperar el foco o al reconectar |

## 2. Zustand

### 2.1 `useSessionStore` (`features/auth/presentation/store/sessionStore.ts`)

- Estado: `session: Session | null`, `setSession(session)`, `clearSession()`.
- Middleware `persist` con `createJSONStorage(() => sessionStorage)`, clave
  `"mantenia.session"`.
- `partialize` guarda solo `session`; `merge` valida el valor rehidratado con
  `sessionSchema` y deja `null` si no cumple.
- `getActiveSession()` (función fuera de React) valida sesión + token + expiración y
  limpia si algo falla; se usa en `beforeLoad` de rutas.

### 2.2 `useToastStore` (`app/state/toastStore.ts`)

- Estado: `toasts: ToastItem[]`, `push(toast)`, `dismiss(id)`.
- `push` crea un id `toast-<timestamp>-<random>`, añade el toast y programa su eliminación
  a los **5200 ms** con `window.setTimeout` (efecto secundario fuera de React).
- `ToastViewport` (montado en `main.tsx`) renderiza los toasts y permite cerrarlos.

### 2.3 `useUIStore` (`app/state/uiStore.ts`)

- Estado: `sidebarOpen`, `commandOpen`, `setSidebarOpen`, `setCommandOpen`.
- Lo usan `AppShell` (sidebar móvil y apertura de la paleta con `/`), `CommandPalette`,
  `NavListSection`/overlay de cierre.

## 3. Context + `useReducer`

### 3.1 Ejecución (`features/execution/presentation/state/`)

```mermaid
flowchart LR
    Page[ExecutionPage] --> Provider[ExecutionProvider<br/>useReducer]
    Provider --> StateCtx[ExecutionStateContext]
    Provider --> DispCtx[ExecutionDispatchContext]
    StateCtx --> Content[ExecutionContent]
    DispCtx --> Content
    Content --> List[ExecutionPlanList]
    List --> Form[InterventionForm]
    List --> Inter[PlanInterventionsPanel]
    Content --> Active[ActiveReinspectionsPanel]
    Content --> Modal[ResolveReinspectionModal]
```

- `ExecutionState`: `{ selectedTaskId: string; resolving: { plan, reinspection } | null }`.
- Acciones (`ExecutionAction`):
  - `task/selected` → selecciona una tarea (ignora si ya está seleccionada).
  - `task/synced` (plan) → si la tarea seleccionada no existe o ya está completada, elige
    la primera tarea no completada del plan (o la primera).
  - `task/advancedAfterRecorded` (plan, recordedTaskId) → tras registrar una intervención,
    avanza a la siguiente tarea no completada distinta de la registrada.
  - `resolving/started` (plan, reinspection) → abre el modal de resolución.
  - `resolving/cleared` → lo cierra.
- `ExecutionContext` separa estado y dispatch en dos contextos para reducir renders;
  `useExecutionState`/`useExecutionDispatch` lanzan error si se usan fuera del proveedor.

### 3.2 Lecturas de sensores (`features/sensores/presentation/state/`)

- `ReadingsState`: `lineId`, `systemId`, `sensorType` (`""` o tipo), `granularity`
  (`none`/`hour`/`day`), `limit` (50 por defecto), `offset`, `live` (true), `statusDraft`,
  borrador de ingesta (`draftType`, `draftMeasuredAt`, `draftValue`, `draftErrors`) y
  `batch` (lote de lecturas).
- Acciones: `lines/synced`, `line/selected`, `systems/synced` (mantiene el sistema actual
  si sigue en la línea; si no, elige el primero y reinicia `offset`), `system/selected`,
  `sensorType/selected`, `granularity/selected`, `limit/selected`, `offset/changed`,
  `live/toggled`, `statusDraft/changed`, `status/synced`, `draft/typeChanged` (cambia el
  valor por defecto del borrador), `draft/measuredAtChanged`, `draft/valueChanged`,
  `draft/errorCleared`, `draft/errorsSet`, `batch/added` (añade y limpia errores),
  `batch/removed`, `batch/cleared`.
- `ReadingsProvider` expone `ReadingsStateContext` y `ReadingsDispatchContext`;
  `useReadingsState`/`useReadingsDispatch` validan el contexto.
- La sincronización con datos remotos la hace `useReadingsWorkspace`: `useEffect` despacha
  `lines/synced` y `systems/synced`, y `status/synced` cuando llega el estado del sistema.

## 4. Estado en la URL (search params)

- `/plans`: `{ view, q, status, line }` (tablero/tabla, búsqueda, estado, línea). La
  página filtra en cliente sobre la lista ya cargada y actualiza la URL con
  `replace: true`.
- `/execution`: `{ plan }` (id del plan seleccionado). En la vista del operario, si no hay
  plan en la URL se elige el primer plan no completado (o el primero). Para los demás
  roles el parámetro no selecciona plan.
- `/sensors`: `{ system, line, range, metric }`; los filtros de línea/sistema/ventana/
  métrica viven en la URL y alimentan `useSensorSeries` y `useLiveSensors`.
- Persistencia: al recargar o compartir la URL se conservan los filtros; los esquemas
  `.catch(...)` garantizan valores válidos.

## 5. Stores externos y estado derivado

- **`liveHistoryStore`** (`features/sensores/presentation/state/liveHistoryStore.ts`):
  clase con `points: LiveChartPoint[]` (máximo 60), `filterKey`, `listeners`, métodos
  `subscribe`, `getSnapshot` y `record(filterKey, systemId, snapshot)`. Si cambia el
  `filterKey`, reinicia el buffer; si el timestamp es igual al último, ignora;
  `useLiveSensorHistory` lo expone con `useSyncExternalStore`.
- **Estado derivado en mappers/render:** `DashboardMapper` transforma respuestas en
  `DashboardSummary`; `PlanMapper` deriva `progress` y el estado `asignado`;
  `ExecutionMapper` deriva progreso y estado de ejecución; las páginas calculan filtros,
  conteos y agregados con `useMemo`/funciones puras (`filtered`, `stats`, `chartData`).

## 6. Flujo de sesión y limpieza de estado

```mermaid
stateDiagram-v2
    [*] --> Anonimo
    Anonimo --> Autenticado: login OK (setSession + token)
    Autenticado --> Autenticado: navegación / consultas con caché
    Autenticado --> Anonimo: logout() (clearPrivateState)
    Autenticado --> Anonimo: expiresAt vencido (AppShell cada 60 s)
    Autenticado --> Anonimo: 401 en petición (HttpClient → evento session-expired)
    Anonimo --> Anonimo: recarga con sessionStorage válido → getActiveSession
```

`clearPrivateState()` (`features/auth/presentation/utils/clearPrivateState.ts`) es el
único punto de limpieza: borra el token, limpia `useSessionStore` y ejecuta
`queryClient.clear()` para que ningún dato del usuario anterior quede en caché. Los
toasts no se limpian (son globales).
