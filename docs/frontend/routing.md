# Enrutamiento y navegación

El frontend usa **TanStack Router** en modo file-based: los archivos de `src/routes/`
definen el árbol de rutas y `src/routeTree.gen.ts` (generado por
`@tanstack/router-plugin` en `vite.config.ts`) contiene el árbol tipado que consume
`src/router.tsx`.

## 1. Configuración del router

`src/router.tsx`:

```ts
createTanStackRouter({
  routeTree,
  scrollRestoration: true,
  defaultPreload: "intent",
  defaultPreloadStaleTime: 0,
});
```

- **Precarga por intención** (`defaultPreload: "intent"`): al pasar el ratón/enfocar un
  enlace se precarga el chunk de la ruta (code splitting automático activado en el plugin
  de Vite).
- **Sin loaders de datos:** ninguna ruta define `loader`; la carga de datos la hacen los
  componentes mediante TanStack Query.
- `import "./app/layout/routePermission"` registra la augmentación de tipos
  `StaticDataRouteOption.permission?: Permission` para poder declarar
  `staticData: { permission: "…" }` en cada ruta.

## 2. Árbol de rutas

```text
/ (__root.tsx)  ·  Outlet + NotFoundPage + ErrorPage
├── /login                                   routes/login.tsx                  (público)
└── /_authenticated (pathless layout)        routes/_authenticated.tsx       (requiere sesión)
    ├── /                                    routes/_authenticated/index.tsx                 dashboard.view
    ├── /tasks                               routes/_authenticated/tasks.tsx                 tasks.view
    ├── /lines                               routes/_authenticated/lines.tsx                 lines.view
    ├── /systems                             routes/_authenticated/systems.tsx               systems.view
    ├── /technicians                         routes/_authenticated/technicians.tsx           technicians.view
    ├── /operators                           routes/_authenticated/operators.tsx             operators.view
    ├── /shifts                              routes/_authenticated/shifts.tsx                shifts.view
    ├── /plans                               routes/_authenticated/plans/index.tsx           plans.view
    ├── /plans/$planId                       routes/_authenticated/plans/$planId.tsx         plans.view
    ├── /execution (layout)                  routes/_authenticated/execution.tsx             execution.view
    │   ├── /execution                       routes/_authenticated/execution/index.tsx
    │   └── /execution/reinspections         routes/_authenticated/execution/reinspections.tsx
    ├── /sensors (layout + índice)           routes/_authenticated/sensors/index.tsx         sensors.view
    │   └── /sensors/readings                routes/_authenticated/sensors/readings.tsx      sensors.view
    └── /reports (layout)                    routes/_authenticated/reports.tsx               reports.view
        ├── /reports                         routes/_authenticated/reports/index.tsx
        ├── /reports/generated-plans         routes/_authenticated/reports/generated-plans.tsx
        ├── /reports/most-executed-tasks     routes/_authenticated/reports/most-executed-tasks.tsx
        ├── /reports/validated-plans         routes/_authenticated/reports/validated-plans.tsx
        ├── /reports/operator-performance    routes/_authenticated/reports/operator-performance.tsx
        ├── /reports/plan-performance        routes/_authenticated/reports/plan-performance.tsx
        └── /reports/criticality-reinspections  routes/_authenticated/reports/criticality-reinspections.tsx
```

La ruta `/_authenticated` es una **ruta sin path** (layout route): agrupa todas las rutas
protegidas y renderiza `AuthenticatedLayout` con un `<Outlet />`.

## 3. Tabla de rutas

| URL | Archivo de ruta | Componente de página | Permiso UI (`staticData.permission`) | Search params |
|---|---|---|---|---|
| `/login` | `routes/login.tsx` | `LoginPage` | — (público; redirige a `/` si hay sesión activa) | — |
| `/` | `_authenticated/index.tsx` | `DashboardPage` | `dashboard.view` | — |
| `/plans` | `_authenticated/plans/index.tsx` | `PlansRoutePage` → `PlansPage` | `plans.view` | `view` (`board`\|`table`), `q`, `status`, `line` |
| `/plans/$planId` | `_authenticated/plans/$planId.tsx` | `PlanDetailRoutePage` → `PlanDetailPage` | `plans.view` | — |
| `/execution` | `_authenticated/execution/index.tsx` | `ExecutionRoutePage` → `ExecutionPage` | `execution.view` (heredado del layout `execution.tsx`) | `plan` (cadena de dígitos o vacía) |
| `/execution/reinspections` | `_authenticated/execution/reinspections.tsx` | `ReinspectionsPage` | `execution.view` (heredado) | — |
| `/tasks` | `_authenticated/tasks.tsx` | `TasksPage` | `tasks.view` | — |
| `/lines` | `_authenticated/lines.tsx` | `LinesPage` | `lines.view` | — |
| `/systems` | `_authenticated/systems.tsx` | `SystemsPage` | `systems.view` | — |
| `/technicians` | `_authenticated/technicians.tsx` | `TechnicianPage` | `technicians.view` | — |
| `/operators` | `_authenticated/operators.tsx` | `OperatorsPage` | `operators.view` | — |
| `/shifts` | `_authenticated/shifts.tsx` | `ShiftsPage` | `shifts.view` | — |
| `/sensors` | `_authenticated/sensors/index.tsx` | `SensorsRoutePage` → `SensorsPage` (el operario se redirige a `/sensors/readings`) | `sensors.view` | `system`, `line`, `range` (`1h`\|`6h`\|`24h`\|`7d`\|`30d`), `metric` |
| `/sensors/readings` | `_authenticated/sensors/readings.tsx` | `SensorsReadingsPage` | `sensors.view` | — |
| `/reports` | `_authenticated/reports/index.tsx` | `ReportsIndexPage` | `reports.view` (heredado del layout `reports.tsx`) | — |
| `/reports/generated-plans` | `_authenticated/reports/generated-plans.tsx` | `GeneratedPlansPage` | `reports.view` (heredado) | — |
| `/reports/most-executed-tasks` | `_authenticated/reports/most-executed-tasks.tsx` | `MostExecutedTasksPage` | `reports.view` (heredado) | — |
| `/reports/validated-plans` | `_authenticated/reports/validated-plans.tsx` | `ValidatedPlansPage` | `reports.view` (heredado) | — |
| `/reports/operator-performance` | `_authenticated/reports/operator-performance.tsx` | `OperatorPerformancePage` | `reports.view` (heredado) | — |
| `/reports/plan-performance` | `_authenticated/reports/plan-performance.tsx` | `PlanPerformancePage` | `reports.view` (heredado) | — |
| `/reports/criticality-reinspections` | `_authenticated/reports/criticality-reinspections.tsx` | `CriticalityReinspectionsPage` | `reports.view` (heredado) | — |
| `*` (no coincide) | `__root.tsx` (`notFoundComponent`) | `NotFoundPage` | — | — |

Las rutas hijas de `/execution`, `/sensors` y `/reports` **no declaran
`staticData.permission` propio**: heredan el permiso del layout padre
(`execution.tsx`, `sensors/index.tsx`, `reports.tsx`), tal como comprueba
`src/routes/-routes.test.ts`.

## 4. Guards y control de acceso

### 4.1 `beforeLoad` de `/_authenticated`

```ts
beforeLoad: () => {
  if (!getActiveSession()) throw redirect({ to: "/login" });
}
```

`getActiveSession()` (en `features/auth/presentation/store/sessionStore.ts`) devuelve la
sesión solo si:

1. existe en `useSessionStore` y cumple `sessionSchema`;
2. hay token en `sessionStorage` (`mantenia.jwt.access`);
3. `expiresAt` es una fecha válida y futura.

Si falla y había sesión o token, los limpia antes de devolver `null`.

### 4.2 `beforeLoad` de `/login`

Si `getActiveSession()` devuelve una sesión válida, redirige a `/` (evita mostrar el
formulario a un usuario ya autenticado).

### 4.3 `AuthenticatedLayout` y `PermissionGate`

```ts
const requiredPermission = [...matches]
  .reverse()
  .map((match) => match.staticData?.permission)
  .find((permission): permission is Permission => Boolean(permission));
```

- Toma el permiso de la ruta **más específica** de la rama activa.
- Si no hay permiso declarado, renderiza el `Outlet` sin gate.
- Si hay permiso, envuelve el `Outlet` en `<PermissionGate permission={…}>`; cuando el rol
  no lo posee, muestra un `EmptyState` (“Esta sección no está disponible para tu perfil”)
  con enlace al panel.
- El `PermissionGate` se aplica una sola vez para toda la rama, no por ruta hija.

### 4.4 Matriz de acceso por rol (derivada de `ROLE_PERMISSIONS`)

| Ruta / permiso | admin | jefe (`boss`) | técnico | operario |
|---|---|---|---|---|
| `/` (`dashboard.view`) | ✓ | ✓ | ✓ | ✓ |
| `/plans`, `/plans/:id` (`plans.view`) | ✓ | ✓ | ✓ | — |
| Generar plan (`plans.generate`) | — | — | ✓ | — |
| Validar plan (`plans.validate`) | — | — | ✓ (+ línea en `validateLineIds`) | — |
| Revisar plan (`plans.review`) | — | ✓ | — | — |
| Asignar plan (`plans.assign`) | ✓ | — | — | — |
| `/execution`, `/execution/reinspections` (`execution.view`) | ✓ | ✓ | ✓ | ✓ |
| Registrar intervención (`execution.execute`) | — | — | — | ✓ |
| Resolver reinspección (`execution.resolveReinspection`) | — | — | ✓ | — |
| `/tasks` (`tasks.view`) | ✓ | ✓ | ✓ | — |
| Crear/editar/eliminar tarea (`tasks.create/edit/delete`) | — | — | ✓ | — |
| `/lines` (`lines.view`) | ✓ | ✓ | ✓ | ✓ |
| Gestionar líneas (`lines.manage`) | ✓ | — | — | — |
| `/systems` (`systems.view`) | ✓ | ✓ | ✓ | ✓ |
| Gestionar sistemas (`systems.manage`) | ✓ | — | — | — |
| `/technicians` (`technicians.view/manage`) | ✓ | — | — | — |
| `/operators` (`operators.view` / `manage`) | ✓ / ✓ | ✓ / — | — | — |
| `/shifts` (`shifts.view`) | ✓ | ✓ | — | — |
| `/sensors`, `/sensors/readings` (`sensors.view`) | ✓ | ✓ | ✓ | ✓ (solo estado) |
| `/reports/*` (`reports.view`) | ✓ | ✓ | ✓ | ✓ |

> **Alineación con el backend:**
> - `/reports` está disponible para todos los roles, igual que los endpoints `/reports/*`
>   del backend. El alcance de líneas se acota por rol: admin y jefe ven todas; técnico
>   sus líneas autorizadas; operario sus líneas asignadas (`ReportFilter.lineIds`).
> - El operario tiene `sensors.view`, pero el backend le deniega las lecturas crudas,
>   históricos y estadísticas (`_can_analyze` = técnico, jefe, admin). Por eso `/sensors`
>   redirige al operario a `/sensors/readings`, donde solo se muestran los paneles de
>   estado operativo (`GET /equipment/{id}/status`, `GET /lines/{id}/equipment-status`).
> - Los enlaces a “Ver lecturas de sensores” en sistemas se muestran solo a roles con
>   acceso a lecturas (`canReadSensors`); el operario ve “Ver estado operativo”.
> - La simulación de lecturas es opt-in: solo aparece el botón “Simular lecturas” /
>   “Detener simulación” a roles que pueden gestionar sensores (`canManageSensors`:
>   técnico/admin) y no se ejecuta hasta pulsarlo.

## 5. Search params validados

Tres rutas validan sus parámetros de búsqueda con Zod y los normalizan antes de pasarlos
a la página; la página los actualiza con `navigate({ search: { ...search, ...patch }, replace: true })`:

| Ruta | Esquema | Comportamiento |
|---|---|---|
| `/plans` | `plansSearchSchema` (`features/plans/application/schemas/planesSearch.schema.ts`) | `view` (`"board"` por defecto, `"table"`), `q`, `status`, `line` (cadenas). Cualquier objeto inválido cae al valor por defecto `{ view: "board", q: "", status: "", line: "" }`; campos inválidos individuales usan `.catch(...)`. |
| `/execution` | `executionSearchSchema` | `plan`: cadena de dígitos; si no cumple, `""`. El objeto inválido cae a `{ plan: "" }`. |
| `/sensors` | `sensorsSearchSchema` | `system`, `line` (cadena), `range` (`1h`/`6h`/`24h`/`7d`/`30d`, por defecto `24h`), `metric` (`temperature`/`vibration`/`pressure`, por defecto `vibration`). |

Los componentes de ruta (`PlansRoutePage`, `ExecutionRoutePage`, `SensorsRoutePage`)
usan `useSearch({ from: … })` y `useNavigate()`; las páginas reciben `search` y
`onSearchChange` como props, lo que las hace testeables sin router real.

Enlaces que precargan search params por defecto:

- `DashboardPage`/`DashboardHero` → `/plans` con `{ view: "board", q: "", status: "", line: "" }`.
- `NotificationsMenu` → `/plans` (mismos params), `/execution` con `{ plan: "" }` y `/systems`.
- `SystemCard`, `SystemDetailModal`, `DashboardHero` → `/sensors` con `{ system, line: "", range: "24h", metric: "vibration" }` para roles con lecturas de sensores (`canReadSensors`). El operario (sin lecturas) ve un enlace “Ver estado operativo” a `/sensors/readings` en `DashboardHero` y no ve el enlace de lecturas en sistemas.
- `DashboardPriorityPlansPanel` → `/plans/$planId` si `plans.view`; si no, `/execution` con `{ plan: id }`.

## 6. Navegación

### 6.1 Barra lateral (`navigation.ts` + `SideNavBar` + `NavListSection`)

`NAV_SECTIONS` define tres secciones:

| Sección | Rutas (etiqueta → ruta, permiso, badge) |
|---|---|
| Operación | Panel → `/` (`dashboard.view`); Planes → `/plans` (`plans.view`, badge `pendingReview`); Ejecución → `/execution` (`execution.view`, badge `openReinspections`) |
| Gestión | Tareas → `/tasks` (`tasks.view`); Líneas → `/lines` (`lines.view`); Sistemas → `/systems` (`systems.view`); Técnicos → `/technicians` (`technicians.view`); Operadores → `/operators` (`operators.view`); Turnos → `/shifts` (`shifts.view`) |
| Inteligencia | Sensores → `/sensors` (`sensors.view`); Reportes → `/reports` (`reports.view`) |

- `NavListSection` filtra las rutas con `hasPermission(route.permission)` y oculta la
  sección completa si no queda ninguna ruta visible.
- Los badges se alimentan de `useDashboardSummary()` (`pendingReview` y
  `openReinspections`); solo se muestran si el conteo es > 0.
- `activeProps`/`activeOptions={{ exact: true }}` resaltan el enlace activo (solo
  coincidencia exacta de ruta).

### 6.2 Cabecera y paleta de comandos

- `AppShell` muestra el título de página calculado con `getPageTitle(pathname)`:
  - títulos base por ruta (`PATH_TITLES`);
  - `/plans/*` → “Detalle del plan”; `/execution/reinspections` → “Reinspecciones”;
    `/sensors/*` → “Lecturas de sensores”; `/reports/*` → “Reporte”; desconocido →
    “MantenIA”.
- También fija `document.title = "${pageTitle} · MantenIA"` en un efecto al cambiar de
  ruta.
- El botón “Buscar” o la tecla `/` (cuando el foco no está en un input/textarea/select ni
  con Ctrl/Cmd) abren `CommandPalette` (`uiStore.commandOpen`).
- `CommandPalette` lista todas las rutas de `NAV_SECTIONS` con búsqueda normalizada (sin
  tildes, minúsculas) por etiqueta + sección; `CommandPaletteItem` oculta resultados sin
  permiso y navega al seleccionar. `Modal` aporta cierre con Escape y foco atrapado.
- `NotificationsMenu` muestra hasta 3 equipos en riesgo/detenidos, planes por revisar
  (si `plans.view`) y reinspecciones abiertas, con enlaces a `/plans`, `/systems` y
  `/execution`.

## 7. Errores, 404 y estados de sesión

| Situación | Componente | Comportamiento |
|---|---|---|
| URL sin ruta | `NotFoundPage` (`notFoundComponent` de `__root.tsx`) | Muestra código 404, la ruta solicitada (`useRouterState`) y botones “Volver al panel” / “Volver atrás” (`window.history.back()` si hay historial). |
| Error de render en una ruta | `ErrorPage` (`errorComponent` de `__root.tsx` y `_authenticated.tsx`) | Página controlada con referencia `ERR-…` (generada una vez con `useState`), botón “Reintentar” (`reset()`) y enlace al panel. No muestra stack traces. |
| Sesión expirada | `_authenticated.beforeLoad` → `/login`; `AppShell` (efecto de intervalo de 60 s); `HttpClient` 401 → evento `mantenia:session-expired` | Limpia estado privado y redirige a `/login` con toast informativo. |
| Sin usuario en `AppShell` | `SessionUnavailableState` | Página de estado con “Iniciar sesión” (limpia estado y navega a `/login`) y “Recargar página”. |
| ID de plan inválido en `/plans/$planId` | `PlanDetailRoutePage` | `planIdSchema.safeParse(planId)`; si falla muestra `EmptyState` “Plan no encontrado” con enlace a `/plans`. |

## 8. Pruebas de rutas

`src/routes/-routes.test.ts` verifica:

- redirección a `/login` sin sesión y paso con sesión + token vigentes;
- redirección de `/login` a `/` con sesión activa;
- que `__root` declara `component`, `notFoundComponent` y `errorComponent`;
- el permiso declarado en `staticData.permission` de cada ruta;
- que las rutas hijas de reportes y ejecución delegan en el permiso del layout;
- la normalización de search params inválidos de `/plans`, `/execution` y `/sensors`;
- la creación del router con `getRouter()`.

`src/routes/-routePages.test.tsx` cubre los envoltorios de ruta (`PlansRoutePage`,
`ExecutionRoutePage`, `PlanDetailRoutePage`, `SensorsRoutePage` y páginas de reportes).
