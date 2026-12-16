# Arquitectura general

Este documento describe la arquitectura real del sistema **Cell/MantenIA** tal como está
implementada: una SPA React/TypeScript en `apps/frontend/gestion-planes-mantenimiento` y
una API FastAPI en `apps/backend`. Incluye las decisiones técnicas del backend recogidas
previamente en `docs/decisiones-backend.md`, ahora integradas aquí.

## 1. Vista de contexto

```mermaid
flowchart LR
    U[Usuario: admin, jefe, técnico, operario] -->|HTTPS/HTTP| FE[Frontend SPA<br/>React 19 + Vite]
    FE -->|REST/JSON + JWT Bearer<br/>VITE_API_URL| API[API FastAPI<br/>/auth /users /lines /equipment<br/>/tasks /plans /reinspections<br/>/reports /readings /status]
    API --> PG[(PostgreSQL 16<br/>fuente de verdad)]
    API --> MG[(MongoDB 7<br/>time-series sensor_readings)]
    API --> RD[(Redis 7<br/>caché estado operativo TTL 300 s)]
    FE -.->|descarga PDF format=pdf| API
```

- El frontend es una **SPA** (no hay SSR ni backend-for-frontend). Se sirve con Vite en
  desarrollo (`http://localhost:5173`) y el backend permite CORS para ese origen y 3000
  (`CORS_ORIGINS` en `.env.example`).
- El backend es la **autoridad de negocio y de autorización**: el frontend solo replica
  reglas de visibilidad de UI (permisos por rol y por línea).
- No hay refresh token: el backend emite un único JWT de acceso
  (`ACCESS_TOKEN_EXPIRE_MINUTES`, 60 por defecto) y el cliente lo guarda en
  `sessionStorage`.

## 2. Arquitectura del frontend

### 2.1 Estilo arquitectónico

El frontend sigue una organización **feature-sliced** con separación interna en capas por
feature y una capa `shared` transversal:

```
apps/frontend/gestion-planes-mantenimiento/src/
├── main.tsx / router.tsx / routeTree.gen.ts     bootstrap, router, árbol generado
├── app/                                          shell, layout, estado UI global, clientes
│   ├── httpClient.ts / queryClient.ts            composición de infraestructura
│   ├── hooks/useCrudDialogs.ts                   hook transversal de catálogos CRUD
│   ├── layout/                                   AppShell, navegación, modales, toasts
│   └── state/                                    uiStore, toastStore (Zustand)
├── routes/                                       rutas file-based de TanStack Router
├── features/<dominio>/                           auth, dashboard, lines, systems, tasks,
│   ├── composition.ts                            shifts, operators, technicians, plans,
│   ├── application/                              execution, sensores, reports
│   ├── domain/
│   ├── infrastructure/
│   └── presentation/
└── shared/                                       componentes, dominio auth, errores, http,
                                                  query, validaciones, utilidades, estilos
```

Dentro de cada feature (cuando aplica):

| Capa | Responsabilidad | Ejemplos |
|---|---|---|
| `domain/` | Modelos, reglas y puertos (interfaces de repositorio). Sin React ni Axios. | `plans/domain/entities/plan.ts`, `plans/domain/state/planWorkflow.ts`, `systems/domain/rules/calculateCriticality.ts` |
| `application/` | Casos de uso, DTO y esquemas Zod de entrada. Orquestan repositorios y validan. | `plans/application/planUseCases.ts`, `plans/application/schemas/plan.schemas.ts` |
| `infrastructure/` | Implementación de repositorios con `HttpClient`, esquemas Zod de respuestas, mappers API→dominio y cálculos específicos (reportes). | `plans/infrastructure/services/PlanService.ts`, `reports/infrastructure/services/ReportGateway.ts` |
| `presentation/` | Páginas, componentes, hooks de React/TanStack Query, estado de UI (context + reducer) y estilos. | `plans/presentation/pages/PlansPage.tsx`, `plans/presentation/hooks/planHooks.ts` |
| `composition.ts` | Composition root: instancia el servicio con el `httpClient` global y lo inyecta en los casos de uso. | `features/lines/composition.ts` |

### 2.2 Dependencias entre capas

```mermaid
flowchart TB
    subgraph Presentación
        Pages[Páginas y componentes]
        Hooks[Hooks de presentación<br/>TanStack Query + estado local]
    end
    subgraph Aplicación
        UC[Casos de uso<br/>validación Zod de entrada]
        Schemas[Esquemas de formulario]
    end
    subgraph Dominio
        Models[Modelos y reglas<br/>interfaces Repository]
    end
    subgraph Infraestructura
        Comp[composition.ts]
        Svc[Servicios HTTP<br/>extends BaseHttpService]
        Map[Mappers API→dominio]
        ApiSchemas[Esquemas Zod de respuesta]
    end
    Shared[shared: httpClient, BaseHttpService,<br/>errors, validations, query, components]
    Backend[(API FastAPI)]

    Pages --> Hooks
    Pages --> UC
    Hooks --> UC
    Hooks --> Comp
    Comp --> Svc
    UC --> Models
    Svc -.implementa.-> Models
    Svc --> Map
    Svc --> ApiSchemas
    Svc --> Shared
    UC --> Shared
    Pages --> Shared
    Svc -->|HTTP + JWT| Backend
```

Reglas observadas en el código:

- Las páginas y componentes **no llaman a Axios directamente**: siempre pasan por hooks →
  casos de uso → `composition.ts` → servicio → `HttpClient`.
- Las respuestas de la API se validan con Zod en infraestructura (`*Api.schema.ts`) antes
  de mapearse a modelos de dominio; los datos de entrada de formularios se validan con
  Zod en `application/schemas` (y en algunos componentes con `validateForm`).
- Excepciones deliberadas a la separación estricta:
  - `DashboardService` contiene la lógica de agregación en `DashboardMapper` (no existe
    endpoint de panel en el backend).
  - `features/reports` implementa el cálculo de los seis reportes en
    `infrastructure/reports/*` a partir de endpoints genéricos `/reports/*` y de recursos
    auxiliares; `ReportGateway` centraliza el acceso HTTP.
  - `features/systems/domain/errors` no existe; los errores de dominio son escasos
    (`InvalidCredentialsError` en auth) y el resto usa `AppError`/`ApiError`/errores de
    Zod.

### 2.3 Bootstrap y flujo de ejecución

```mermaid
sequenceDiagram
    participant HTML as index.html (#app)
    participant Main as main.tsx
    participant QC as QueryClientProvider
    participant RP as RouterProvider
    participant TV as ToastViewport
    participant Router as TanStack Router
    participant Guard as beforeLoad /_authenticated
    participant Layout as AuthenticatedLayout
    participant Shell as AppShell
    participant Page as Página de la ruta

    HTML->>Main: carga /src/main.tsx
    Main->>Main: getRouter() (routeTree.gen + routePermission)
    Main->>QC: createRoot(#app).render
    QC->>RP: monta router
    QC->>TV: monta toasts (fuera del router)
    RP->>Router: resuelve URL
    Router->>Guard: ¿getActiveSession()?
    alt sin sesión o expirada
        Guard-->>Router: redirect /login
    else sesión válida
        Guard->>Layout: renderiza AuthenticatedLayout
        Layout->>Shell: envuelve Outlet
        Shell->>Shell: título, atajo "/", chequeo expiración 60 s
        Layout->>Page: PermissionGate(permiso de staticData) + Outlet
    end
```

1. `index.html` define `<div id="app">` y carga `src/main.tsx`.
2. `main.tsx` crea el router (`getRouter()`), monta `QueryClientProvider` (con
   `queryClient`), `RouterProvider` y `ToastViewport` (global, fuera del router).
3. `router.tsx` usa `routeTree.gen.ts` generado por `@tanstack/router-plugin` con
   `autoCodeSplitting: true`; importa `app/layout/routePermission` para tipar
   `staticData.permission`.
4. La ruta raíz (`routes/__root.tsx`) monta `<Outlet />` con `NotFoundPage` y `ErrorPage`.
5. `routes/_authenticated.tsx` ejecuta `beforeLoad` (redirige a `/login` si
   `getActiveSession()` falla) y renderiza `AuthenticatedLayout`, que busca el último
   `staticData.permission` de la rama activa y aplica `PermissionGate` una sola vez.
6. `AppShell` pinta sidebar, cabecera, usuario, cierre de sesión, `CommandPalette` y el
   `<main>` con el `Outlet`.
7. Cada página ejecuta sus hooks de consulta (TanStack Query) que disparan los casos de
   uso y los servicios HTTP.

### 2.4 Enrutado y code splitting

TanStack Router genera `src/routeTree.gen.ts` a partir de `src/routes/**`. El plugin de
Vite añade code splitting automático por ruta (los chunks resultantes se ven en `dist/`).
Las rutas no declaran loaders de datos: **la carga de datos ocurre en los componentes**
mediante hooks de TanStack Query, no en `loader`/`beforeLoad`. Detalle completo en
[`routing.md`](./routing.md).

### 2.5 Gestión de estado (resumen)

| Mecanismo | Uso real | Ubicación |
|---|---|---|
| TanStack Query | Estado remoto: todas las consultas y mutaciones, claves e invalidaciones | `shared/query/queryKeys.ts`, `createCrudHooks.ts`, hooks por feature |
| Zustand | Sesión persistida (`sessionStore`), toasts (`toastStore`), estado UI (`uiStore`) | `features/auth/presentation/store/sessionStore.ts`, `app/state/*` |
| Context + `useReducer` | Estado local de páginas complejas: ejecución (`ExecutionProvider`) y lecturas de sensores (`ReadingsProvider`) | `features/execution/presentation/state/*`, `features/sensores/presentation/state/*` |
| Estado URL (search params) | Filtros de planes, plan seleccionado en ejecución, filtros de sensores | `planesSearch.schema.ts`, `executionSearch.schema.ts`, `sensorsSearch.schema.ts` |
| Store externo | Buffer de 60 puntos en vivo para gráficas de sensores | `features/sensores/presentation/state/liveHistoryStore.ts` |
| `useState` local | Filtros de texto, modales, formularios, selección | componentes y páginas |

Detalle en [`state-management.md`](./state-management.md).

### 2.6 Gestión de datos e integración con el backend

```mermaid
flowchart LR
    Form[Formulario] -->|validateForm Zod| DTO[DTO validado]
    DTO --> HookMut[Hook useMutation]
    HookMut --> UC[Caso de uso]
    UC --> Svc[Servicio]
    Svc --> HC[HttpClient Axios]
    HC -->|Authorization: Bearer| API[(FastAPI)]
    API -->|JSON| HC
    HC -->|AxiosResponse| Svc
    Svc -->|validateSchema Zod| Mapper
    Mapper --> Domain[Modelo de dominio]
    Domain --> Cache[TanStack Query cache]
    Cache --> UI[Componentes]
    HookMut -.onSuccess.-> Inv[invalidateQueries / setQueryData]
    Inv --> Cache
    HC -.401.-> Clear[clearTokens + evento session-expired]
```

- **Entrada:** esquemas Zod en `application/schemas`/`application/dto` + `validateForm`
  en componentes; los casos de uso revalidan con `validateSchema`.
- **Salida (respuestas):** `BaseHttpService.*Validated` valida el JSON con el esquema Zod
  de la API y lanza `ValidationError` si el contrato cambió.
- **Transformación:** mappers `*Mapper`/`*API.ts` convierten snake_case de la API a
  modelos de dominio (camelCase, estados traducidos, fechas a `Date`/ISO, etc.).
- **Caché:** claves centralizadas en `queryKeys.ts`; las mutaciones invalidan por
  prefijo (`lineKeys.all`, `planKeys.all`, `dashboardKeys.all`, `reportKeys.all`, …) y
  `usePlanMutation` además actualiza el detalle del plan con `setQueryData`.
- **Errores HTTP:** `HttpClient` traduce Axios a errores de aplicación; el 401 dispara
  limpieza de sesión y redirección (ver §2.7).

### 2.7 Manejo de errores en el frontend

Jerarquía en `shared/errors/`:

```mermaid
classDiagram
    class Error
    class AppError {
      +string code
      +number? statusCode
      +unknown details
      +boolean isAppError
    }
    class ApiError
    class NetworkError
    class TimeoutError
    class SessionExpiredError
    class ValidationError
    class InvalidCredentialsError
    Error <|-- AppError
    AppError <|-- ApiError
    AppError <|-- NetworkError
    AppError <|-- TimeoutError
    AppError <|-- SessionExpiredError
    AppError <|-- ValidationError
    AppError <|-- InvalidCredentialsError
```

| Error | Origen | Manejo en la UI |
|---|---|---|
| `InvalidCredentialsError` | `AuthService.login` ante 401 de `/auth/login` | Mensaje genérico en `LoginPage` |
| `SessionExpiredError` | `HttpClient` ante 401 en petición autenticada (limpia tokens y emite `mantenia:session-expired`) | `AppShell` limpia estado privado, muestra toast y navega a `/login` |
| `ApiError` | Respuesta HTTP no exitosa; `message` extraído de `detail`/`message` | `getErrorMessage(error)` en formularios, toasts y `ErrorState` |
| `ValidationError` | `validateSchema` (entrada o respuesta) | Se muestra como error de formulario/consulta |
| `NetworkError` / `TimeoutError` | Sin respuesta / timeout de Axios | Mensaje legible vía `getErrorMessage` |
| Errores de render | Excepción en componente | `ErrorPage` (root y rama autenticada) con referencia de soporte `ERR-…`; sin stack traces |
| Ruta inexistente | URL no reconocida | `NotFoundPage` |
| Sesión no restaurada | `AppShell` sin `user` | `SessionUnavailableState` |

Patrones de UI para errores: `ErrorState` (con reintento), mensajes por campo con
`useFormErrors` + `validateForm`, `role="alert"`, y toasts de error para mutaciones
disparadas fuera de formularios (cierre de plan, cambio de estado, exportación PDF).

### 2.8 Autenticación y autorización (resumen)

- Login contra `POST /auth/login` → guarda `access_token` en `sessionStorage` → consulta
  `GET /auth/me` → carga líneas visibles/permisos → construye `Session` con `expiresAt`
  calculado desde `expires_in` → la persiste en `sessionStore`.
- `getActiveSession()` valida esquema, token y expiración antes de entrar a rutas
  privadas.
- Permisos de UI: `ROLE_PERMISSIONS` (matriz rol→permisos, alineada con el backend:
  todos los roles ven reportes con su alcance de líneas y el operario accede al estado
  operativo de sensores en modo solo lectura) y predicados de `accessSpecs.ts` (por rol y
  por línea). Las rutas declaran `staticData.permission` y `PermissionGate` bloquea; la
  navegación filtra enlaces.
- El backend valida el JWT en cada petición, lee el rol real de la base de datos y
  aplica autorización por línea (`line_authorization` / `AuthorizationPolicy`). El
  frontend replica el alcance de líneas (admin/jefe: todas; técnico: autorizadas;
  operario: asignadas) en panel, reportes, sensores y filtros de líneas.

Detalle completo en [`authentication.md`](./authentication.md).

### 2.9 Estrategia de reutilización de componentes

- **Primitivas UI** en `shared/components`: `Button`, `Badge`, `Modal`, `ConfirmDialog`,
  `DetailModal`, `DetailList`, `DataTable`, `FormField`, `SearchInput`, `Segmented`,
  `StatsRow`, `ProgressBar`, `EmptyState`, `ErrorState`, `LoadingState`, `Note`,
  `PageHeader`, `Avatar`, `BrandMark`, `RowActions`, `LineCheckboxGrid`, `StatusPage` y
  gráficos SVG (`AreaChart`, `DonutChart`, `Sparkline`).
- **Badges de dominio** (`DomainBadge.tsx`) traducen valores de dominio a etiquetas y
  tonos, evitando duplicar mapas de colores en cada página.
- **Fábricas de hooks**: `createCrudHooks` genera los 5 hooks CRUD de líneas, sistemas,
  tareas, operarios y técnicos con invalidaciones homogéneas.
- **Hooks de diálogos CRUD**: `useCrudDialogs` centraliza abrir/cerrar formulario,
  detalle, confirmación de borrado, estado de envío y toast de éxito en los catálogos.
- **Plantillas por dominio**: `ReportLayout` + `ReportPageTemplate` +
  `useReportPage` + estrategias PDF (`ReportPdfStrategy`) para los seis reportes;
  `DataTable` para todas las tablas; `Modal` como base de todos los diálogos.
- **CSS Modules** por feature (`*.module.css`) + estilos globales/tokens en
  `shared/styles` (`tokens.css`, `theme.css`, `reset.css`, `forms.css`,
  `components.module.css`).

## 3. Arquitectura del backend (integrada)

### 3.1 Capas

```
apps/backend/app/
├── main.py            FastAPI app, CORS, registro de routers y manejadores de errores
├── api/               Routers HTTP (transporte) + dependencias (deps.py)
├── services/          Lógica de negocio y reglas (planes, ejecución, reportes, sensores, …)
├── repositories/      Acceso a datos (SQLAlchemy, consultas de reportes, MongoDB)
├── models/            Modelos ORM SQLAlchemy (users, infrastructure, tasks, plans, execution)
├── schemas/           Modelos Pydantic v2 de entrada/salida
├── generators/        Generador de planes y estrategias (Strategy: proximity / most_critical)
├── core/              Configuración, seguridad JWT/bcrypt, excepciones, utilidades de texto
├── db/                Base SQLAlchemy, enums, tipos (enum_column)
├── scripts/           create_admin, migrate_sensor_readings
└── alembic/           Migraciones (esquema inicial 3f1c2a9d7b10)
```

Flujo típico de una petición: `router` → dependencia de autenticación/rol (`deps.py`) →
`service` (reglas de negocio) → `repository`/sesión SQLAlchemy → `schemas` Pydantic de
respuesta. Las excepciones de dominio (`AuthenticationError` 401, `PermissionDeniedError`
403, `NotFoundError` 404, `ConflictError` 409, `BusinessRuleError` 422) se traducen a
`{"detail": "..."}` mediante manejadores registrados en `core/exceptions.py`.

### 3.2 Decisiones técnicas del backend (de `docs/decisiones-backend.md`)

| Tema | Decisión | Estado |
|---|---|---|
| Framework | FastAPI + Pydantic v2 | Acordada |
| Acceso a datos | SQLAlchemy 2.0 **síncrono** + `psycopg` 3; `pymongo` síncrono; `redis-py` síncrono | Acordada |
| Migraciones | Alembic; migración inicial explícita (sin `create_all`), verificada contra los modelos por test | Acordada |
| BD relacional | PostgreSQL 16 | Acordada |
| Series temporales (NoSQL) | MongoDB 7 con *time series collections* | Propuesta (implementada) |
| Caché de estado operativo | Redis, patrón *cache-aside* con clave `equipment:status:{id}` (documentado originalmente como `equipo:{id}`) | Propuesta (implementada) |
| Dependencias | `requirements.txt` + `venv` | Acordada |
| Estilo | Ruff (incluye docstrings, regla `D`, convención Google) + mypy | Acordada |
| Multiplataforma | Docker Compose | Acordada |

**Por qué síncrono:** FastAPI ejecuta endpoints `def` en un pool de hilos; el rendimiento
es suficiente y se evitan errores típicos de async (sesiones, lazy loading, pruebas).

### 3.3 Reglas de negocio confirmadas (integradas de `docs/planes.md`, `docs/lineas-equipos-y-tareas.md`, `docs/ejecucion-y-reinspecciones.md`, `docs/seguridad-y-usuarios.md`, `docs/sensores-y-cache.md`, `docs/reportes.md`)

| Tema | Regla | Estado |
|---|---|---|
| `cobertura_sistemas` (`system_coverage`) | Número de sistemas/equipos distintos que cubre el plan (no porcentaje). En BD: `1 ≤ system_coverage ≤ total_task_count`. El frontend lo presenta como **porcentaje** `system_coverage / total_task_count`. | Acordada |
| Porcentajes por tipo | Redondeo al entero más cercano (empates suben); suma de los tres enteros entre 99 y 101; si un tipo no alcanza, se completa con el tipo más rezagado | Acordada (Fase 4) |
| Equilibrio (consulta 5 / reporte 05) | Desviación ≤ 10 puntos entre % real y solicitado, cobertura exacta, ningún equipo con más del doble de su parte equitativa (`total/sistemas`) | Acordada (Fase 7) |
| Doble asignación | La evita el administrador; la BD impide dos planes para un operario en la misma fecha (PK `(id_operator, assignment_date)`) | Acordada |
| Baja de operario | Desasignación automática de planes no finalizados y de sus líneas; no se restituye al reactivar | Acordada |
| Autorización por línea | Tabla `line_authorization` consultada por `AuthorizationPolicy`; `can_generate`/`can_validate` | Acordada (Fase 2) |
| Duplicados de tareas | Texto normalizado (minúsculas, sin tildes, espacios colapsados) por equipo y tipo (409 con id existente) | Acordada (Fase 3) |
| Cumplimiento | Intervenciones `fulfilled` / intervenciones registradas; no registrar nada no cuenta como incumplimiento (RF20) | Acordada (Fase 7) |
| Plan rechazado | Se conserva con estado `rejected`; se desasigna a sus operarios; estado final sin más cambios | Acordada (Fase 4) |
| Validación/revisión | Una validación (solo en `generated`) y una revisión (solo en `validated`); el jefe revisa solo planes validados; el creador puede validar si tiene `can_validate`; plan nuevo con `id_origin_revision` | Propuesta en docs (implementada) |
| Eliminación de usuarios | No existe: baja lógica con `users.is_active=false`; FK `NOT NULL RESTRICT` | Acordada |
| Líneas/equipos/asignaciones | Solo administrador; consulta todos los roles autenticados | Acordada (Fase 3) |
| Tareas | Cualquier técnico activo crea tareas sobre cualquier equipo; edita/elimina solo las suyas; borrado solo sin dependencias (409) | Acordada (Fase 3) |
| Estado operativo | Lo cambian técnico y administrador; actualiza fecha solo si cambia | Acordada (Fase 3/6) |
| Hash de contraseñas | `bcrypt` directo con SHA-256 + Base64 previo | Acordada (Fase 2) |
| Asignación de planes | Solo administrador, plan `approved`/`in_execution`, operario activo de la línea, un plan por operario/día (409), idempotente | Confirmada (Fase 5) |
| Cierre de plan | Explícito con `POST /plans/{id}/complete` desde `in_execution`; operario asignado, jefe o admin | Confirmada (Fase 5) |
| Primera intervención | Pasa el plan de `approved` a `in_execution`; solo operario asignado; tarea del plan; fecha/hora del servidor; varias intervenciones por tarea | Confirmada (Fase 5) |
| Reinspección | Solo sobre intervenciones propias; sin dos pendientes por intervención (409); técnico de apoyo activo y autorizado en la línea; cualquier técnico autorizado de la línea resuelve; resolver no modifica la intervención original | Confirmada (Fase 5) |
| Sensores | Ingesta técnica/admin; análisis técnico/jefe/admin; rangos plausibles y unidades canónicas; duplicados ignorados; sin índice único (time-series); rechazadas en colección aparte | Implementada (Fase 6) |
| Caché de estado | `equipment:status:{id}`, TTL 300 s, cache-aside tolerante a fallos de Redis | Implementada (Fase 6) |
| Reportes | Visibilidad por rol (técnico: líneas autorizadas; operario: asignado; jefe/admin: todas); Pearson criticidad–cumplimiento; ranking de 10 tareas por línea; turno agrupado incluyendo al propio operario; PDF con `reportlab` | Implementada (Fase 7) |

### 3.4 Máquinas de estados del dominio

**Plan (`plan_states.py`):**

```mermaid
stateDiagram-v2
    [*] --> generated: Técnico genera (POST /plans/generate)
    generated --> validated: Técnico con can_validate valida
    validated --> approved: Jefe aprueba
    validated --> rejected: Jefe pide plan nuevo
    approved --> in_execution: Primera intervención del operario
    in_execution --> completed: Cierre explícito (operario/jefe/admin)
    rejected --> [*]
    completed --> [*]
```

El frontend refleja estas transiciones en `planWorkflow.ts`, pero añade el estado visual
derivado **`asignado`** cuando el plan está `approved` y tiene operarios asignados
(`PlanMapper.toDomain`). El backend no tiene estado `assigned`; para no bloquear la
reasignación, la acción `assign` se permite desde `aprobado`, `asignado` y `en-ejecucion`
(equivalente a `approved`/`in_execution` en el backend).

**Reinspección (backend `ReinspectionStatus`):** `pending` → `attended` (al resolver con
resultado manual). La UI refleja exactamente esos dos estados (`pendiente` → `atendida`);
una reinspección está abierta solo mientras está `pendiente`. No existe estado `cerrada`
ni cierre posterior.

### 3.5 Patrones de diseño identificados

| Patrón | Dónde | Propósito |
|---|---|---|
| Repository | Backend `app/repositories/*`; frontend `domain/repositories/*` + servicios que implementan el puerto | Aislar el acceso a datos / HTTP del dominio |
| Strategy | Backend `app/generators/strategies.py` (`proximity`, `most_critical`); frontend `reports/application/strategies/pdf/*` + registry | Intercambiar algoritmos de selección de tareas y de exportación PDF |
| Composition Root / inyección manual | `features/*/composition.ts` + `app/httpClient.ts` | Construir servicios con dependencias explícitas y facilitar pruebas |
| Mapper / DTO | `infrastructure/mappers/*`, `application/dto`, esquemas Zod | Traducir entre contrato API (snake_case) y dominio/UI |
| Adapter / Ports | `TokenStorage` (`shared/ports` ↔ `sessionStorageTokenStorage`), `HttpClient` | Desacoplar detalles de infraestructura |
| Provider + reducer | `ExecutionProvider`, `ReadingsProvider` + contextos separados estado/dispatch | Estado local predecible y testeable |
| Factory de hooks | `createCrudHooks` | Evitar duplicación de hooks CRUD e invalidaciones |
| Registry | `PDF_STRATEGY_REGISTRY` | Resolver la estrategia de exportación por tipo de reporte |
| Observer (evento global) | `HttpClient` emite `mantenia:session-expired`; `AppShell` escucha | Reaccionar al 401 fuera del árbol de React |

## 4. Restricciones y principios de diseño

- **No inventar endpoints:** todos los servicios del frontend llaman a rutas existentes en
  el backend; el inventario y las diferencias se documentan en
  [`api-integration.md`](./api-integration.md).
- **Validación en frontera:** toda respuesta HTTP pasa por Zod (`validateSchema`); toda
  entrada de caso de uso se valida con Zod.
- **Autoridad del backend:** las comprobaciones de UI (`hasPermission`, `can`) solo
  ocultan o deshabilitan acciones; el backend repite las comprobaciones de rol, línea y
  estado.
- **Degradación controlada:** varias consultas toleran fallos parciales (por ejemplo
  `loadLineAccess`, `loadAssignments`, `loadInterventions`, `loadCriticality`,
  `loadOpenReinspections`) devolviendo valores vacíos o `null` en lugar de romper la
  vista; esto oculta a veces errores de permisos, por lo que debe revisarse al cambiar
  contratos.
- **Sin lógica de negocio en componentes:** las reglas de estado están en
  `domain/state/*` (`planWorkflow`, `executionWorkflow`) y las de criticidad en
  `systems/domain/rules/calculateCriticality.ts`.
