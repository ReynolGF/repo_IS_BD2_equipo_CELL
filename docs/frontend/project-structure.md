# Estructura del proyecto

Este documento describe la organización real de directorios y archivos del repositorio
`repo_IS_BD2_equipo_CELL`, con énfasis en el frontend y su relación con el backend.

## 1. Vista general del repositorio

```text
repo_IS_BD2_equipo_CELL/
├── README.md                      Arranque general (Docker con frontend + API, seed demo, desarrollo local)
├── CONTRIBUTING.md                Convenciones de ramas, commits y PRs
├── docker-compose.yml             postgres:16, mongo:7, redis:7, api (FastAPI) y frontend (Nginx)
├── .env.example                   Variables de entorno de ejemplo (BD, JWT, CORS, puertos del host, VITE_API_URL)
├── package.json / package-lock.json   Dependencia axios declarada en la raíz (ver dependencies.md)
├── docs/                          Documentación del proyecto
    ├── backend/                   Documentación del backend (guía de demostración, decisiones, etc.)
    ├── frontend/                  Documentación del frontend
    └── Documentation.md           Documento técnico unificado
├── .github/                       CODEOWNERS, plantillas de issue/PR, workflow backend-ci.yml
└── apps/
    ├── backend/                   API FastAPI (Python 3.12)
    └── frontend/
        ├── README.md              README de plantilla Vite (React + TS + Oxlint)
        └── gestion-planes-mantenimiento/   Aplicación SPA (proyecto npm real)
```

## 2. Backend (`apps/backend`)

```text
apps/backend/
├── pyproject.toml                 Ruff (E,F,I,B,UP,D; Google), mypy, pytest (marker integration)
├── requirements.txt               fastapi, uvicorn, pydantic-settings, sqlalchemy, psycopg, alembic,
│                                  pymongo, redis, pyjwt, bcrypt, reportlab
├── requirements-dev.txt           pytest, pytest-cov, httpx, testcontainers, ruff, mypy, pre-commit
├── alembic.ini / alembic/         Migraciones (versions/3f1c2a9d7b10_esquema_inicial.py)
├── Dockerfile
├── app/
│   ├── main.py                    FastAPI(title, version 1.0.0), CORS, routers, exception handlers, eventos
│   ├── api/                       auth, authorizations, deps, equipment, execution, health, lines,
│   │                              plans, reinspections, reports, sensors, tasks, users
│   ├── core/                      config (Settings/.env), database, exceptions, security (JWT/bcrypt), text
│   ├── db/                        base, enums (Occupation, Shift, OperationalStatus, TaskType, Criticality,
│   │                              PlanStatus, InterventionResult, DecisionRevision, ReinspectionStatus,
│   │                              ManualResult, SensorType), types (enum_column)
│   ├── models/                    users, infrastructure, tasks, plans, execution (SQLAlchemy)
│   ├── schemas/                   Pydantic v2 por área + common (Page) + status
│   ├── repositories/              authorizations, execution, infrastructure, plans, reports, sensors,
│   │                              tasks, users
│   ├── services/                  auth, authorization_policy, equipment_status, lines, line_assignments,
│   │                              line_authorizations, plans, plan_assignments, plan_balance, plan_execution,
│   │                              plan_generation, plan_states, reinspections, reports, report_pdf, sensors,
│   │                              sensor_validation, status_cache, tasks, users
│   ├── generators/                plan_generator, strategies (proximity / most_critical)
│   └── scripts/                   create_admin, migrate_sensor_readings, seed_demo, simulate_readings, load_test
└── tests/
    ├── unit/                      15 archivos de prueba (+ __init__.py): config, deps, health, schemas,
    │                              plan_balance, plan_generator, plan_schemas, report_output, security,
    │                              sensores (dedupe/queries/validation), status_cache, texto, usuarios
    └── integration/               14 archivos de prueba (+ conftest.py, __init__.py): auth, autorizaciones,
                                   equipos/estado, ejecución, líneas, migraciones, planes, postgres,
                                   reinspecciones, reportes, constraints, sensores, tareas, usuarios —
                                   requieren Docker/testcontainers
```

## 3. Frontend (`apps/frontend/gestion-planes-mantenimiento`)

### 3.1 Archivos de configuración y raíz

| Archivo                                                      | Responsabilidad                                                                                                                                                                  |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `package.json`                                               | Nombre `gestion-planes-mantenimiento`, scripts `dev`, `build`, `lint`, `test`, `test:watch`, `test:coverage`, `typecheck`, `preview`; dependencias (§ `dependencies.md`).        |
| `vite.config.ts`                                             | Plugins: `tanstackRouter` (target react, `autoCodeSplitting`), `react()`, `@rolldown/plugin-babel` con `reactCompilerPreset()`; `resolve.tsconfigPaths`.                         |
| `vitest.config.ts`                                           | Entorno `jsdom` (URL `http://localhost:8000/`), setup `src/test/setup.ts`, `globals: false`, cobertura V8 con umbrales 85/80/85/85 y reportes `text`, `json-summary`, `html`.    |
| `tsconfig.json` / `tsconfig.app.json` / `tsconfig.node.json` | Proyecto TS con `paths: { "#/*": ["./src/*"] }`, `target es2023`, `moduleResolution bundler`, `verbatimModuleSyntax`, `noUnusedLocals/Parameters`, `jsx react-jsx`, sin emisión. |
| `.oxlintrc.json`                                             | Plugins `react`, `typescript`, `oxc`; reglas `react/rules-of-hooks: error` y `react/only-export-components: warn`.                                                               |
| `Dockerfile`                                                 | Imagen multi-stage del frontend: `node:24-alpine` instala con `npm ci` y compila (`VITE_API_URL` como `ARG`), `nginx:1.27-alpine` sirve `dist/`.                                  |
| `nginx.conf`                                                 | Fallback del SPA (`try_files $uri $uri/ /index.html`) y caché de `/assets/`.                                                                                                     |
| `.dockerignore`                                              | Excluye del contexto de build `node_modules`, `dist`, `.tanstack`, `coverage`, logs y `.git`.                                                                                    |
| `index.html`                                                 | Documento base en `es`, `#app`, título “MantenIA · Planes de mantenimiento”, favicon.                                                                                            |
| `public/favicon.svg`                                         | Icono.                                                                                                                                                                           |
| `.tanstack/`                                                 | Artefactos temporales del plugin de rutas.                                                                                                                                       |
| `dist/`                                                      | Salida de build (no versionada).                                                                                                                                                 |

### 3.2 `src/` — mapa de módulos

```text
src/
├── main.tsx                       Bootstrap React (QueryClientProvider + RouterProvider + ToastViewport)
├── router.tsx                     getRouter() con routeTree.gen y registro de tipos
├── routeTree.gen.ts               GENERADO por @tanstack/router-plugin (no editar a mano)
├── styles.css                     Importa estilos globales (reset, tokens, theme, forms, components)
├── vite-env.d.ts                  Tipos de Vite
├── app/
│   ├── httpClient.ts              Instancia única HttpClient(tokenStorage=sessionStorageTokenStorage)
│   ├── queryClient.ts             QueryClient global (staleTime 30 s, gcTime 5 min, retry 1…)
│   ├── hooks/useCrudDialogs.ts    Estado de diálogos CRUD reutilizable
│   ├── layout/
│   │   ├── AppShell.tsx           Shell autenticado (sidebar, topbar, sesión, atajos, expiración)
│   │   ├── AuthenticatedLayout.tsx  Aplica PermissionGate sobre el Outlet
│   │   ├── CommandPalette.tsx / CommandPaletteItem.tsx  Navegación rápida (/)
│   │   ├── NavListSection.tsx / SideNavBar.tsx          Navegación lateral filtrada por permisos
│   │   ├── navigation.ts          NAV_SECTIONS, RoutePath, getPageTitle
│   │   ├── NotificationsMenu.tsx  Menú de novedades (resumen del panel)
│   │   ├── PermissionGate.tsx     Bloqueo de UI por permiso
│   │   ├── routePermission.ts     Augmentación de tipos de ruta (staticData.permission)
│   │   ├── ToastViewport.tsx      Render de toasts
│   │   └── AppShell.module.css / CommandPalette.module.css
│   └── state/
│       ├── toastStore.ts          Zustand: toasts con autodismiss 5,2 s
│       └── uiStore.ts             Zustand: sidebarOpen, commandOpen
├── routes/                        Rutas file-based (ver routing.md)
│   ├── __root.tsx                 Outlet + NotFoundPage + ErrorPage
│   ├── login.tsx                  /login (redirige a / si hay sesión)
│   ├── _authenticated.tsx         Layout protegido (beforeLoad)
│   └── _authenticated/            index, tasks, lines, systems, technicians, operators, shifts,
│                                  execution/ (index, reinspections), plans/ (index, $planId),
│                                  reports/ (index + 6 reportes), sensors/ (index, readings)
├── features/                      12 dominios (ver tabla siguiente)
├── shared/
│   ├── components/                Primitivas UI + DomainBadge + charts/ (AreaChart, DonutChart, Sparkline)
│   ├── config/env.ts              Validación VITE_API_URL con Zod
│   ├── domain/                    auth/ (Role, Permission, permissions, accessSpecs, SessionUser),
│   │                              interventionResults.ts
│   ├── errors/                    AppError, ApiError, NetworkError, TimeoutError, SessionExpiredError,
│   │                              ValidationError, ErrorPage, NotFoundPage
│   ├── hooks/useFormErrors.ts     Errores por campo + error general
│   ├── http/                      BaseHttpService.ts, httpClient.ts
│   ├── infrastructure/            sessionStorageTokenStorage.ts
│   ├── ports/TokenStorage.ts      Puerto de almacenamiento de token
│   ├── query/                     createCrudHooks.ts, invalidateKeys.ts, queryKeys.ts
│   ├── styles/                    tokens.css, theme.css, reset.css, forms.css,
│   │                              components.module.css, StatusPage.module.css, BrandMark.module.css
│   ├── types/                     domain.ts, ui.ts, Toast.ts, AppErrorOptions.ts
│   ├── utils/                     formatDate, formatDateTime, formatLocalDate (localDateString),
│   │                              formatTime, formatRelative, formatNumber, formatPercent,
│   │                              formatPlanCode, getErrorMessage, initials, isAppError,
│   │                              createSupportReference
│   └── validations/               api.schemas.ts, common.schemas.ts, validateSchema.ts
└── test/
    ├── factories.ts               Fábricas de datos de prueba (sesiones, usuarios, planes, etc.)
    ├── render.tsx                 renderWithQuery, renderHookWithQuery, renderWithRouter, renderWithProviders
    └── setup.ts                   jest-dom, cleanup, stubs de jsdom (URL.createObjectURL, scrollTo, matchMedia…)
```

### 3.3 Features y contenido

| Feature       | `application`                                                          | `domain`                                                                           | `infrastructure`                                                                                      | `presentation`                                                                                                                                                            | Pruebas destacadas                                                                                                                                 |
| ------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `auth`        | `authUseCases`, `LoginRequestDto`                                      | `Session`, `AuthRepository`, `sessionSchema`, `InvalidCredentialsError`            | `AuthService`, `authApi.schema`, `loginMapper`                                                        | `LoginPage`, `LoginBrandPanel`, `SessionUnavailableState`, `useAuthorization`, `useLogin`, `useLogout`, `sessionStore`, `clearPrivateState`, `auth.module.css`            | `auth.test.ts`, `session.test.tsx`, `LoginPage.test.tsx`                                                                                           |
| `dashboard`   | `dashboardUseCases`                                                    | `DashboardSummary`, `DashboardRepository`                                          | `DashboardService`, `DashboardMapper`, `dashboardApi.schema`                                          | `DashboardPage`, 8 paneles/componentes, `useDashboardSummary`, `useDashboardGreeting`                                                                                     | `dashboard.test.ts`, `dashboard.presentation.test.tsx`                                                                                             |
| `lines`       | `lineUseCases`, `line.schemas`                                         | `Line`, `LineRepository`                                                           | `LineService`, `LineMapper` (`LineAPI.ts`), `lineApi.schema`                                          | `LinesPage`, `LineDetailModal`, `LineFormModal`, `lineHooks`                                                                                                              | `lines.test.tsx`                                                                                                                                   |
| `systems`     | `systemUseCases`, `system.schemas`                                     | `System`, `SystemRepository`, `calculateCriticality`                               | `SystemService`, `SystemMapper` (`SystemAPI.ts`), `systemApi.schema`                                  | `SystemsPage`, `SystemCard`, `SystemDetailModal`, `SystemFormModal`, `systemHooks`                                                                                        | `systems.test.tsx`                                                                                                                                 |
| `tasks`       | `taskUseCases`, `task.schemas`                                         | `Task`, `TaskRepository`                                                           | `TaskService`, `TaskMapper`, `TaskAPI`, `taskApi.schema`                                              | `TasksPage`, `TaskDetailModal`, `TaskFormModal`, `taskHooks`                                                                                                              | `tasks.test.tsx`                                                                                                                                   |
| `shifts`      | `shiftUseCases`                                                        | `Shift`, `ShiftRepository`                                                         | `ShiftService`, `ShiftMapper` (`ShiftAPI.ts`), `shiftApi.schema`                                      | `ShiftsPage`, `ShiftDetailModal`, `useShifts`                                                                                                                             | `shifts.test.tsx`                                                                                                                                  |
| `operators`   | `operatorUseCases`, `operator.schemas`                                 | `Operator`, `OperatorRepository`                                                   | `OperatorService`, `OperatorMapper`, `operatorApi.schema`                                             | `OperatorsPage`, `OperatorDetailModal`, `OperatorFormModal`, `operatorHooks`                                                                                              | `operators.test.tsx`                                                                                                                               |
| `technicians` | `technicianUseCases`, `technician.schemas`                             | `Technician`, `TechnicianRepository`                                               | `TechnicianService`, `TechnicianMapper`, `technicianApi.schema`                                       | `TechnicianPage`, `TechnicianDetailModal`, `TechnicianFormModal`, `technicianHooks`                                                                                       | `technicians.test.tsx`                                                                                                                             |
| `plans`       | `planUseCases`, `plan.schemas`, `planesSearch.schema`                  | `Plan` y relacionados, `PlanRepository`, `planWorkflow`                            | `PlanService`, `PlanMapper`, `PlanAPI`, `planApi.schema`                                              | `PlansPage`/`PlansRoutePage`, `PlanDetailPage`/`PlanDetailRoutePage`, 11 componentes, `planHooks`                                                                         | `plans.test.ts`, `plans.presentation.test.tsx`                                                                                                     |
| `execution`   | `executionUseCases`, `execution.schemas`, `executionSearch.schema`     | `executionPlan` (entidades), `ExecutionRepository`, `executionWorkflow`            | `ExecutionService`, `ExecutionMapper`, `ExecutionAPI`, `executionApi.schema`                          | `ExecutionPage`/`ExecutionRoutePage`, `ReinspectionsPage`, 11 componentes, 11 hooks, `ExecutionProvider`/`executionContext`/`executionReducer`, `executionLabels`         | `execution.test.tsx`, `execution.presentation.test.tsx`                                                                                            |
| `sensores`    | `sensorUseCases`, `sensorReadingUseCases`, esquemas                    | `sensorMetrics`, `sensorReading`, `sensorSeries`, `sensorSimulation`, repositorios | `SensorService`, `SensorReadingService`, esquemas API                                                 | `SensorsPage`/`SensorsRoutePage`, `SensorsReadingsPage`, 13 componentes, 12 hooks, `ReadingsProvider`/`readingsContext`/`readingsReducer`, `liveHistoryStore`, utilidades | `sensores.test.ts`, `sensores.presentation.test.tsx`, `useSensorAutoSimulation.test.tsx`                                                           |
| `reports`     | `reportUseCases`, `reportFilter.schema`, 9 archivos de estrategias PDF | `reports.ts`, `reportPdf.ts`, `ReportRepository`                                   | `ReportService`, `ReportGateway`, `ReportAPI`, `reportApi.schema`, 8 módulos de cálculo en `reports/` | 7 páginas, `ReportLayout`, `ReportPageTemplate`, `ReportSummary`, `ReportChartCard`, 9 componentes de gráficos, 5 hooks, estilos                                          | 5 archivos: `reports.core.test.ts`, `reports.gateway.test.ts`, `reports.hooks.test.tsx`, `reports.presentation.test.tsx`, `reportUseCases.test.ts` |

> Nota de nomenclatura: la feature de sensores usa la carpeta en español `sensores`,
> mientras el resto usa inglés (`lines`, `plans`, …). Se conserva la convención existente.

### 3.4 Convenciones del código

- **Alias de importación:** `#/` apunta a `src/` (`tsconfig.app.json`, `vite.config.ts` y
  `vitest.config.ts`).
- **Nombres:** componentes y páginas en `PascalCase.tsx`; hooks `useX.ts`; servicios
  `XService.ts`; repositorios `XRepository.ts`; esquemas Zod `*.schema.ts` (aplicación) y
  `*Api.schema.ts` / `*api.schema.ts` (respuestas); mappers `*Mapper.ts` / `*API.ts`;
  tests `*.test.ts(x)` junto al código o en la raíz de la feature.
- **Estilos:** CSS Modules por feature (`presentation/styles/*.module.css`) y clases
  globales de `shared/styles` (`formStack`, `formGrid`, `input`, `select`, `textarea`,
  `hint`, `errorText`, `sr-only`, etc.).
- **Documentación:** JSDoc/TSDoc en módulos y exportaciones (añadido en esta auditoría; ver
  `audit-report.md`), con comentarios de negocio en los puntos no obvios.
- **Pruebas:** Vitest + Testing Library + `jsdom`; helpers en `src/test/render.tsx` y
  fábricas en `src/test/factories.ts`; se mockean servicios/hooks con `vi.mock`.
- **Generados:** `src/routeTree.gen.ts` no se edita; se regenera con Vite/plugin.

### 3.5 Inventario de pruebas (56 archivos)

- **App/layout/estado (9):** `AppShell.test.tsx`, `AuthenticatedLayout.test.tsx`,
  `navigation.test.ts`, `navigationComponents.test.tsx`, `NotificationsMenu.test.tsx`,
  `PermissionGate.test.tsx`, `ToastViewport.test.tsx`, `useCrudDialogs.test.tsx`,
  `stores.test.ts`.
- **Shared (22):** `DataTable.test.tsx`, `dialogs.test.tsx`, `DomainBadge.test.tsx`,
  `Modal.test.tsx`, `primitives.test.tsx`, `charts.test.tsx`, `env.test.ts`,
  `domain.test.ts`, `errors.test.ts`, `errorsPages.test.tsx`, `useFormErrors.test.ts`,
  `BaseHttpService.test.ts`, `httpClient.test.ts`, `sessionStorageTokenStorage.test.ts`,
  `query.test.tsx`, `dates.test.ts`, `formatNumber.test.ts`, `formatPlanCode.test.ts`,
  `formatRelative.test.ts`, `utils.test.ts`, `validationProperties.test.ts`,
  `validations.test.ts`.
- **Rutas (2):** `-routes.test.ts`, `-routePages.test.tsx`.
- **Features (23):** auth (3), dashboard (2), execution (2), lines (1), operators (1),
  plans (2), reports (5), sensores (3), shifts (1), systems (1), tasks (1), technicians (1).

Las pruebas de presentación usan `renderWithRouter`/`renderWithProviders` y datos de
`factories.ts`; las de servicios/hooks mockean `HttpClient` o los casos de uso.

### 3.6 Archivos de `docs/` existentes (backend) y su destino en `doc/`

| Archivo original                     | Integrado en                                                                            |
| ------------------------------------ | --------------------------------------------------------------------------------------- |
| `docs/decisiones-backend.md`         | `architecture.md` (§3.2–3.3), `api-integration.md` (§2), `audit-report.md` (pendientes) |
| `docs/modelo-de-datos.md`            | `data-models.md` (§1–2)                                                                 |
| `docs/seguridad-y-usuarios.md`       | `authentication.md`, `api-integration.md`, `data-models.md`                             |
| `docs/lineas-equipos-y-tareas.md`    | `functional-modules.md` (Fase 3), `api-integration.md`                                  |
| `docs/planes.md`                     | `functional-modules.md` (Fase 4), `data-flows.md`, `data-models.md`                     |
| `docs/ejecucion-y-reinspecciones.md` | `functional-modules.md` (Fase 5), `data-flows.md`                                       |
| `docs/sensores-y-cache.md`           | `functional-modules.md` (Fase 6), `data-models.md`                                      |
| `docs/reportes.md`                   | `functional-modules.md` (Fase 7), `api-integration.md`                                  |
| `docs/pendientes-fases-0-4.md`       | `audit-report.md` (limitaciones y pendientes), `functional-modules.md`                  |

Los archivos originales de `docs/` **no se modificaron ni eliminaron**; se conservan como
fuente histórica.
