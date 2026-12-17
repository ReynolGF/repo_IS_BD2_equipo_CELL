# Cell / MantenIA — Documentación técnica unificada (Frontend + Backend)

> Documento que reúne en una sola lectura la documentación del frontend (React + TypeScript) y la documentación del backend (FastAPI + PostgreSQL + MongoDB + Redis) El índice, el alcance y las convenciones se describen en la primera sección.

## Contenido

1. Presentación y guía de lectura (`doc/README.md`)
2. Arquitectura general (`doc/architecture.md`)
3. Estructura del proyecto (`doc/project-structure.md`)
4. Enrutamiento y navegación (`doc/routing.md`)
5. Componentes (`doc/components.md`)
6. Hooks personalizados (`doc/hooks.md`)
7. Servicios y capa de acceso a datos (`doc/services.md`)
8. Gestión de estado (`doc/state-management.md`)
9. Integración con la API (`doc/api-integration.md`)
10. Autenticación y autorización (`doc/authentication.md`)
11. Modelo de datos (`doc/data-models.md`)
12. Módulos funcionales (`doc/functional-modules.md`)
13. Flujos de datos (`doc/data-flows.md`)
14. Dependencias y entorno (`doc/dependencies.md`)
15. Auditoría, cambios y validaciones (`doc/audit-report.md`)

---

<!-- ===== Capítulo 1: README.md ===== -->

# Cell — Sistema de Gestión de Planes de Mantenimiento Industrial

Aplicación web para la generación automática de planes de mantenimiento en una planta industrial
(proyecto de Bases de Datos II e Ingeniería de Software).

## 1. Estructura y visión general del sistema

| Capa               | Tecnología                                                                                              | Ubicación                                    |
| ------------------ | ------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| Frontend SPA       | React 19 + TypeScript + Vite 8 + TanStack Router + TanStack Query + Zustand + Zod + Axios + CSS Modules | `apps/frontend/gestion-planes-mantenimiento` |
| API REST           | FastAPI (Python 3.12) + Pydantic v2 + SQLAlchemy 2 síncrono + Alembic                                   | `apps/backend/app`                           |
| Datos relacionales | PostgreSQL 16 (fuente de verdad del dominio)                                                            | `docker-compose.yml`                         |
| Series temporales  | MongoDB 7 (colección time-series `sensor_readings` y colección `sensor_readings_rejected`)              | `docker-compose.yml`                         |
| Caché              | Redis 7 (estado operativo de equipos, TTL 300 s)                                                        | `docker-compose.yml`                         |

El **backend** expone una API REST con JWT bajo `/auth`, `/users`, `/lines`,
`/equipment`, `/tasks`, `/plans`, `/operators`, `/interventions`, `/reinspections`,
`/reports` y los endpoints de sensores y estado operativo
(`/equipment/{id}/readings*`, `/equipment/{id}/status`, `/lines/{id}/equipment-status`,
`/lines/{id}/readings/stats`). El
**frontend** consume esa API a través de una capa de servicios con validación Zod de
respuestas, gestión de caché con TanStack Query y control de acceso de UI basado en roles
(el backend sigue siendo la autoridad final).

## 2. Documentos de la carpeta Frontend

| Documento                                          | Contenido                                                                                                            |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| [`architecture.md`](./architecture.md)             | Arquitectura general frontend + backend, capas, patrones, flujo de arranque, manejo de errores, decisiones técnicas. |
| [`project-structure.md`](./project-structure.md)   | Estructura de directorios, convenciones de nombres, responsabilidad de cada carpeta y archivo clave.                 |
| [`routing.md`](./routing.md)                       | Rutas file-based de TanStack Router, guards, permisos de UI, search params, navegación y 404/error.                  |
| [`components.md`](./components.md)                 | Catálogo de componentes compartidos, layout y componentes por feature; jerarquía de composición.                     |
| [`hooks.md`](./hooks.md)                           | Hooks personalizados: consultas, mutaciones, contexto, estado local y side effects.                                  |
| [`services.md`](./services.md)                     | Servicios HTTP, repositorios, casos de uso, mappers, fábricas y estrategias PDF.                                     |
| [`state-management.md`](./state-management.md)     | Zustand, TanStack Query, Context + reducer, estado URL, stores externos.                                             |
| [`api-integration.md`](./api-integration.md)       | Contrato HTTP utilizado, endpoints frontend↔backend, errores, validación, PDFs y brechas detectadas.                 |
| [`authentication.md`](./authentication.md)         | Login JWT, sesión, almacenamiento de token, roles, permisos y autorización por línea (frontend + backend).           |
| [`data-models.md`](./data-models.md)               | Modelo relacional PostgreSQL, MongoDB/Redis, modelos de dominio del frontend y mapeos.                               |
| [`functional-modules.md`](./functional-modules.md) | Funcionalidades reales por módulo (frontend y reglas de negocio del backend, fases 2–7).                             |
| [`data-flows.md`](./data-flows.md)                 | Diagramas de secuencia y flujo de datos de los procesos principales.                                                 |
| [`dependencies.md`](./dependencies.md)             | Dependencias npm y Python, scripts, variables de entorno e infraestructura.                                          |

## 3. Estado del proyecto en una vista

- **Frontend:** 21 rutas de página (20 internas + `/login`, más layouts y rutas padre), 12 features (`auth`,
  `dashboard`, `lines`, `systems`, `tasks`, `shifts`, `operators`, `technicians`,
  `plans`, `execution`, `sensores`, `reports`), 56 archivos de prueba y 853 pruebas
  unitarias/de componente (Vitest + Testing Library + jsdom).
- **Alineación con el backend:** se ajustó la UI para reflejar el
  comportamiento real del backend: reportes disponibles para todos los roles con alcance
  de líneas por rol, estado operativo de sensores accesible al operario (solo lectura),
  simulación de lecturas opt-in, asignación de planes en estados permitidos con operarios
  activos y fecha local, autorizaciones por línea en técnicos, reinspecciones solo
  `pendiente`/`atendida`, filtrado por todas las líneas de un equipo y textos coherentes
  con las reglas reales.
- **Backend:** FastAPI 1.0.0 con fases 2–8 implementadas (usuarios/seguridad, líneas/equipos/
  tareas, planes, ejecución/reinspecciones, sensores/caché, reportes y cierre con `seed_demo`,
  `simulate_readings` y `load_test`). Las pruebas de integración requieren
  Docker/PostgreSQL/MongoDB/Redis (`pytest`).
- **Estado de validación del frontend tras la alineación:** `oxlint` sin errores,
  `tsc -b` sin errores, `vitest run` 56/56 archivos y 853/853 pruebas, `vite build`
  exitoso.

## Arranque rápido: toda la aplicación con Docker (recomendado)

Requisitos: Git y Docker Desktop con Docker Compose (en Windows, backend WSL 2).

```bash
git clone <url-del-repo>
cd <repo>
cp .env.example .env                    # Windows: copy .env.example .env
docker compose up --build -d
```

| Servicio   | URL / puerto              | Qué es                                                     |
| ---------- | ------------------------- | ---------------------------------------------------------- |
| `frontend` | http://localhost:3000     | SPA React compilada y servida por Nginx                    |
| `api`      | http://localhost:8000     | API FastAPI; Swagger en http://localhost:8000/docs         |
| `api`      | http://localhost:8000/health/ready | Comprueba PostgreSQL, MongoDB y Redis            |
| `postgres` | `localhost:5433` (host)   | PostgreSQL 16 (desde Docker se usa `postgres:5432`)        |
| `mongo`    | `localhost:27018` (host)  | MongoDB 7 (desde Docker se usa `mongo:27017`)              |
| `redis`    | `localhost:6380` (host)   | Redis 7 (desde Docker se usa `redis:6379`)                 |

El frontend se compila con `VITE_API_URL=http://localhost:8000` (configurable en `.env`; si cambia
la URL pública de la API hay que reconstruir con `docker compose up --build -d`). Los puertos del
host para las bases (`POSTGRES_HOST_PORT`, `MONGO_HOST_PORT`, `REDIS_HOST_PORT`) evitan chocar con
instalaciones locales como PostgreSQL en 5432.

### Datos de demostración

```bash
docker compose exec api python -m app.scripts.seed_demo
docker compose exec api python -m app.scripts.simulate_readings --hours 24 --interval-seconds 60
```

`seed_demo` crea 8 usuarios, 2 líneas, 4 equipos, 12 tareas, 2 planes, intervenciones y una
reinspección; `simulate_readings` genera lecturas históricas de sensores. Ambos son idempotentes.

Cuentas de demostración (contraseña común `demo-clave-1`, configurable con `--password`); los
botones de cuenta demo del login autocompletan estas mismas credenciales:

| Perfil         | Correo                |
| -------------- | --------------------- |
| Administrador  | `admin@demo.cell`     |
| Jefe de planta | `jefe@demo.cell`      |
| Técnico        | `tecnico1@demo.cell`  |
| Operario       | `operario1@demo.cell` |

También se pueden crear administradores adicionales con
`docker compose exec api python -m app.scripts.create_admin --name "Ana Pérez" --email ana@planta.com`.

### Comandos útiles

```bash
docker compose ps
docker compose logs -f api frontend
docker compose stop                  # detener sin borrar datos
docker compose up -d                 # volver a arrancar
docker compose up --build -d         # reconstruir tras cambios de código o .env
docker compose down                  # quitar contenedores (conserva volúmenes)
docker compose down -v               # quitar contenedores y borrar bases de datos
```

Para producción, definir `APP_ENV=production` y una `SECRET_KEY` propia de al menos 32 caracteres;
sin ella la API no arranca. Ajustar también `CORS_ORIGINS` y `VITE_API_URL` al dominio real.

## Desarrollo sin Docker para la aplicación (opcional)

### Backend local

Con las bases levantadas con Docker (puertos del host 5433, 27018 y 6380 por defecto, definidos en
`.env.example`):

```bash
copy .env.example .env          # una sola vez
docker compose up -d postgres mongo redis

cd apps/backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
uvicorn app.main:app --reload
```

### Calidad y pruebas

```bash
cd apps/backend
ruff check .
ruff format --check .
mypy app
pytest                        # todas (las de integración requieren Docker)
pytest -m "not integration"   # solo las unitarias
```

### Migraciones de base de datos

El esquema lo gestiona Alembic (`apps/backend/alembic/versions/`). Con Docker se aplican solas al
arrancar la API (`alembic upgrade head`). Sin Docker, desde `apps/backend` y con el entorno
virtual activo:

```bash
alembic upgrade head        # aplica todas las migraciones
alembic downgrade base      # deshace todo (borra los datos)
alembic current             # versión aplicada
```

Cuando cambies un modelo, genera la migración y **revísala antes de confirmarla**:

```bash
alembic revision --autogenerate -m "describe el cambio"
```

La primera migración (`3f1c2a9d7b10_esquema_inicial.py`) está escrita a mano y la prueba
`tests/integration/test_migrations.py` comprueba que produce exactamente el esquema de los
modelos; si cambias un modelo sin migración, esa prueba falla.

### Frontend local

```bash
cd apps/frontend/gestion-planes-mantenimiento
npm install
npm run dev                     # Vite en http://localhost:5173 (CORS permitido en .env.example)
npm run lint
npm run typecheck
npm test
npm run build
```

## Más información

- Convenciones de ramas, commits y PRs: [CONTRIBUTING.md](CONTRIBUTING.md)
- Decisiones del backend: [docs/backend/decisiones-backend.md](docs/backend/decisiones-backend.md)
- Guía de demostración: [docs/backend/guia-de-demostracion.md](docs/backend/guia-de-demostracion.md)

### Cómo leer documentación Frontend

1. Empezar por [`architecture.md`](./docs/frontend/architecture.md) para el mapa mental.
2. Seguir por [`project-structure.md`](./docs/frontend/project-structure.md) y [`routing.md`](./docs/frontend/routing.md).
3. Para desarrollar una funcionalidad: [`functional-modules.md`](./docs/frontend/functional-modules.md) →
   [`data-flows.md`](./docs/frontend/data-flows.md) → [`services.md`](./docs/frontend/services.md) y [`hooks.md`](./docs/frontend/hooks.md).
4. Para tocar API, autenticación o datos: [`api-integration.md`](./docs/frontend/api-integration.md),
   [`authentication.md`](./docs/frontend/authentication.md), [`data-models.md`](./docs/frontend/data-models.md).

---

<!-- ===== Capítulo 2: architecture.md ===== -->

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

| Capa              | Responsabilidad                                                                                                                     | Ejemplos                                                                                                              |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `domain/`         | Modelos, reglas y puertos (interfaces de repositorio). Sin React ni Axios.                                                          | `plans/domain/entities/plan.ts`, `plans/domain/state/planWorkflow.ts`, `systems/domain/rules/calculateCriticality.ts` |
| `application/`    | Casos de uso, DTO y esquemas Zod de entrada. Orquestan repositorios y validan.                                                      | `plans/application/planUseCases.ts`, `plans/application/schemas/plan.schemas.ts`                                      |
| `infrastructure/` | Implementación de repositorios con `HttpClient`, esquemas Zod de respuestas, mappers API→dominio y cálculos específicos (reportes). | `plans/infrastructure/services/PlanService.ts`, `reports/infrastructure/services/ReportGateway.ts`                    |
| `presentation/`   | Páginas, componentes, hooks de React/TanStack Query, estado de UI (context + reducer) y estilos.                                    | `plans/presentation/pages/PlansPage.tsx`, `plans/presentation/hooks/planHooks.ts`                                     |
| `composition.ts`  | Composition root: instancia el servicio con el `httpClient` global y lo inyecta en los casos de uso.                                | `features/lines/composition.ts`                                                                                       |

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

| Mecanismo                  | Uso real                                                                                                       | Ubicación                                                                           |
| -------------------------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| TanStack Query             | Estado remoto: todas las consultas y mutaciones, claves e invalidaciones                                       | `shared/query/queryKeys.ts`, `createCrudHooks.ts`, hooks por feature                |
| Zustand                    | Sesión persistida (`sessionStore`), toasts (`toastStore`), estado UI (`uiStore`)                               | `features/auth/presentation/store/sessionStore.ts`, `app/state/*`                   |
| Context + `useReducer`     | Estado local de páginas complejas: ejecución (`ExecutionProvider`) y lecturas de sensores (`ReadingsProvider`) | `features/execution/presentation/state/*`, `features/sensores/presentation/state/*` |
| Estado URL (search params) | Filtros de planes, plan seleccionado en ejecución, filtros de sensores                                         | `planesSearch.schema.ts`, `executionSearch.schema.ts`, `sensorsSearch.schema.ts`    |
| Store externo              | Buffer de 60 puntos en vivo para gráficas de sensores                                                          | `features/sensores/presentation/state/liveHistoryStore.ts`                          |
| `useState` local           | Filtros de texto, modales, formularios, selección                                                              | componentes y páginas                                                               |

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

| Error                           | Origen                                                                                           | Manejo en la UI                                                                           |
| ------------------------------- | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| `InvalidCredentialsError`       | `AuthService.login` ante 401 de `/auth/login`                                                    | Mensaje genérico en `LoginPage`                                                           |
| `SessionExpiredError`           | `HttpClient` ante 401 en petición autenticada (limpia tokens y emite `mantenia:session-expired`) | `AppShell` limpia estado privado, muestra toast y navega a `/login`                       |
| `ApiError`                      | Respuesta HTTP no exitosa; `message` extraído de `detail`/`message`                              | `getErrorMessage(error)` en formularios, toasts y `ErrorState`                            |
| `ValidationError`               | `validateSchema` (entrada o respuesta)                                                           | Se muestra como error de formulario/consulta                                              |
| `NetworkError` / `TimeoutError` | Sin respuesta / timeout de Axios                                                                 | Mensaje legible vía `getErrorMessage`                                                     |
| Errores de render               | Excepción en componente                                                                          | `ErrorPage` (root y rama autenticada) con referencia de soporte `ERR-…`; sin stack traces |
| Ruta inexistente                | URL no reconocida                                                                                | `NotFoundPage`                                                                            |
| Sesión no restaurada            | `AppShell` sin `user`                                                                            | `SessionUnavailableState`                                                                 |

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

| Tema                      | Decisión                                                                                                     | Estado                   |
| ------------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------ |
| Framework                 | FastAPI + Pydantic v2                                                                                        | Acordada                 |
| Acceso a datos            | SQLAlchemy 2.0 **síncrono** + `psycopg` 3; `pymongo` síncrono; `redis-py` síncrono                           | Acordada                 |
| Migraciones               | Alembic; migración inicial explícita (sin `create_all`), verificada contra los modelos por test              | Acordada                 |
| BD relacional             | PostgreSQL 16                                                                                                | Acordada                 |
| Series temporales (NoSQL) | MongoDB 7 con _time series collections_                                                                      | Propuesta (implementada) |
| Caché de estado operativo | Redis, patrón _cache-aside_ con clave `equipment:status:{id}` (documentado originalmente como `equipo:{id}`) | Propuesta (implementada) |
| Dependencias              | `requirements.txt` + `venv`                                                                                  | Acordada                 |
| Estilo                    | Ruff (incluye docstrings, regla `D`, convención Google) + mypy                                               | Acordada                 |
| Multiplataforma           | Docker Compose                                                                                               | Acordada                 |

**Por qué síncrono:** FastAPI ejecuta endpoints `def` en un pool de hilos; el rendimiento
es suficiente y se evitan errores típicos de async (sesiones, lazy loading, pruebas).

### 3.3 Reglas de negocio confirmadas (integradas de `docs/planes.md`, `docs/lineas-equipos-y-tareas.md`, `docs/ejecucion-y-reinspecciones.md`, `docs/seguridad-y-usuarios.md`, `docs/sensores-y-cache.md`, `docs/reportes.md`)

| Tema                                     | Regla                                                                                                                                                                                                                            | Estado                           |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| `cobertura_sistemas` (`system_coverage`) | Número de sistemas/equipos distintos que cubre el plan (no porcentaje). En BD: `1 ≤ system_coverage ≤ total_task_count`. El frontend lo presenta como **porcentaje** `system_coverage / total_task_count`.                       | Acordada                         |
| Porcentajes por tipo                     | Redondeo al entero más cercano (empates suben); suma de los tres enteros entre 99 y 101; si un tipo no alcanza, se completa con el tipo más rezagado                                                                             | Acordada (Fase 4)                |
| Equilibrio (consulta 5 / reporte 05)     | Desviación ≤ 10 puntos entre % real y solicitado, cobertura exacta, ningún equipo con más del doble de su parte equitativa (`total/sistemas`)                                                                                    | Acordada (Fase 7)                |
| Doble asignación                         | La evita el administrador; la BD impide dos planes para un operario en la misma fecha (PK `(id_operator, assignment_date)`)                                                                                                      | Acordada                         |
| Baja de operario                         | Desasignación automática de planes no finalizados y de sus líneas; no se restituye al reactivar                                                                                                                                  | Acordada                         |
| Autorización por línea                   | Tabla `line_authorization` consultada por `AuthorizationPolicy`; `can_generate`/`can_validate`                                                                                                                                   | Acordada (Fase 2)                |
| Duplicados de tareas                     | Texto normalizado (minúsculas, sin tildes, espacios colapsados) por equipo y tipo (409 con id existente)                                                                                                                         | Acordada (Fase 3)                |
| Cumplimiento                             | Intervenciones `fulfilled` / intervenciones registradas; no registrar nada no cuenta como incumplimiento (RF20)                                                                                                                  | Acordada (Fase 7)                |
| Plan rechazado                           | Se conserva con estado `rejected`; se desasigna a sus operarios; estado final sin más cambios                                                                                                                                    | Acordada (Fase 4)                |
| Validación/revisión                      | Una validación (solo en `generated`) y una revisión (solo en `validated`); el jefe revisa solo planes validados; el creador puede validar si tiene `can_validate`; plan nuevo con `id_origin_revision`                           | Propuesta en docs (implementada) |
| Eliminación de usuarios                  | No existe: baja lógica con `users.is_active=false`; FK `NOT NULL RESTRICT`                                                                                                                                                       | Acordada                         |
| Líneas/equipos/asignaciones              | Solo administrador; consulta todos los roles autenticados                                                                                                                                                                        | Acordada (Fase 3)                |
| Tareas                                   | Cualquier técnico activo crea tareas sobre cualquier equipo; edita/elimina solo las suyas; borrado solo sin dependencias (409)                                                                                                   | Acordada (Fase 3)                |
| Estado operativo                         | Lo cambian técnico y administrador; actualiza fecha solo si cambia                                                                                                                                                               | Acordada (Fase 3/6)              |
| Hash de contraseñas                      | `bcrypt` directo con SHA-256 + Base64 previo                                                                                                                                                                                     | Acordada (Fase 2)                |
| Asignación de planes                     | Solo administrador, plan `approved`/`in_execution`, operario activo de la línea, un plan por operario/día (409), idempotente                                                                                                     | Confirmada (Fase 5)              |
| Cierre de plan                           | Explícito con `POST /plans/{id}/complete` desde `in_execution`; operario asignado, jefe o admin                                                                                                                                  | Confirmada (Fase 5)              |
| Primera intervención                     | Pasa el plan de `approved` a `in_execution`; solo operario asignado; tarea del plan; fecha/hora del servidor; varias intervenciones por tarea                                                                                    | Confirmada (Fase 5)              |
| Reinspección                             | Solo sobre intervenciones propias; sin dos pendientes por intervención (409); técnico de apoyo activo y autorizado en la línea; cualquier técnico autorizado de la línea resuelve; resolver no modifica la intervención original | Confirmada (Fase 5)              |
| Sensores                                 | Ingesta técnica/admin; análisis técnico/jefe/admin; rangos plausibles y unidades canónicas; duplicados ignorados; sin índice único (time-series); rechazadas en colección aparte                                                 | Implementada (Fase 6)            |
| Caché de estado                          | `equipment:status:{id}`, TTL 300 s, cache-aside tolerante a fallos de Redis                                                                                                                                                      | Implementada (Fase 6)            |
| Reportes                                 | Visibilidad por rol (técnico: líneas autorizadas; operario: asignado; jefe/admin: todas); Pearson criticidad–cumplimiento; ranking de 10 tareas por línea; turno agrupado incluyendo al propio operario; PDF con `reportlab`     | Implementada (Fase 7)            |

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

| Patrón                              | Dónde                                                                                                                             | Propósito                                                           |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Repository                          | Backend `app/repositories/*`; frontend `domain/repositories/*` + servicios que implementan el puerto                              | Aislar el acceso a datos / HTTP del dominio                         |
| Strategy                            | Backend `app/generators/strategies.py` (`proximity`, `most_critical`); frontend `reports/application/strategies/pdf/*` + registry | Intercambiar algoritmos de selección de tareas y de exportación PDF |
| Composition Root / inyección manual | `features/*/composition.ts` + `app/httpClient.ts`                                                                                 | Construir servicios con dependencias explícitas y facilitar pruebas |
| Mapper / DTO                        | `infrastructure/mappers/*`, `application/dto`, esquemas Zod                                                                       | Traducir entre contrato API (snake_case) y dominio/UI               |
| Adapter / Ports                     | `TokenStorage` (`shared/ports` ↔ `sessionStorageTokenStorage`), `HttpClient`                                                      | Desacoplar detalles de infraestructura                              |
| Provider + reducer                  | `ExecutionProvider`, `ReadingsProvider` + contextos separados estado/dispatch                                                     | Estado local predecible y testeable                                 |
| Factory de hooks                    | `createCrudHooks`                                                                                                                 | Evitar duplicación de hooks CRUD e invalidaciones                   |
| Registry                            | `PDF_STRATEGY_REGISTRY`                                                                                                           | Resolver la estrategia de exportación por tipo de reporte           |
| Observer (evento global)            | `HttpClient` emite `mantenia:session-expired`; `AppShell` escucha                                                                 | Reaccionar al 401 fuera del árbol de React                          |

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

---

<!-- ===== Capítulo 3: project-structure.md ===== -->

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
├── docs/
     ├── backend/Documentación del backend
     ├── frontend/Documentación del frontend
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

---

<!-- ===== Capítulo 4: routing.md ===== -->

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

| URL                                  | Archivo de ruta                                        | Componente de página                                                               | Permiso UI (`staticData.permission`)                   | Search params                                                        |
| ------------------------------------ | ------------------------------------------------------ | ---------------------------------------------------------------------------------- | ------------------------------------------------------ | -------------------------------------------------------------------- |
| `/login`                             | `routes/login.tsx`                                     | `LoginPage`                                                                        | — (público; redirige a `/` si hay sesión activa)       | —                                                                    |
| `/`                                  | `_authenticated/index.tsx`                             | `DashboardPage`                                                                    | `dashboard.view`                                       | —                                                                    |
| `/plans`                             | `_authenticated/plans/index.tsx`                       | `PlansRoutePage` → `PlansPage`                                                     | `plans.view`                                           | `view` (`board`\|`table`), `q`, `status`, `line`                     |
| `/plans/$planId`                     | `_authenticated/plans/$planId.tsx`                     | `PlanDetailRoutePage` → `PlanDetailPage`                                           | `plans.view`                                           | —                                                                    |
| `/execution`                         | `_authenticated/execution/index.tsx`                   | `ExecutionRoutePage` → `ExecutionPage`                                             | `execution.view` (heredado del layout `execution.tsx`) | `plan` (cadena de dígitos o vacía)                                   |
| `/execution/reinspections`           | `_authenticated/execution/reinspections.tsx`           | `ReinspectionsPage`                                                                | `execution.view` (heredado)                            | —                                                                    |
| `/tasks`                             | `_authenticated/tasks.tsx`                             | `TasksPage`                                                                        | `tasks.view`                                           | —                                                                    |
| `/lines`                             | `_authenticated/lines.tsx`                             | `LinesPage`                                                                        | `lines.view`                                           | —                                                                    |
| `/systems`                           | `_authenticated/systems.tsx`                           | `SystemsPage`                                                                      | `systems.view`                                         | —                                                                    |
| `/technicians`                       | `_authenticated/technicians.tsx`                       | `TechnicianPage`                                                                   | `technicians.view`                                     | —                                                                    |
| `/operators`                         | `_authenticated/operators.tsx`                         | `OperatorsPage`                                                                    | `operators.view`                                       | —                                                                    |
| `/shifts`                            | `_authenticated/shifts.tsx`                            | `ShiftsPage`                                                                       | `shifts.view`                                          | —                                                                    |
| `/sensors`                           | `_authenticated/sensors/index.tsx`                     | `SensorsRoutePage` → `SensorsPage` (el operario se redirige a `/sensors/readings`) | `sensors.view`                                         | `system`, `line`, `range` (`1h`\|`6h`\|`24h`\|`7d`\|`30d`), `metric` |
| `/sensors/readings`                  | `_authenticated/sensors/readings.tsx`                  | `SensorsReadingsPage`                                                              | `sensors.view`                                         | —                                                                    |
| `/reports`                           | `_authenticated/reports/index.tsx`                     | `ReportsIndexPage`                                                                 | `reports.view` (heredado del layout `reports.tsx`)     | —                                                                    |
| `/reports/generated-plans`           | `_authenticated/reports/generated-plans.tsx`           | `GeneratedPlansPage`                                                               | `reports.view` (heredado)                              | —                                                                    |
| `/reports/most-executed-tasks`       | `_authenticated/reports/most-executed-tasks.tsx`       | `MostExecutedTasksPage`                                                            | `reports.view` (heredado)                              | —                                                                    |
| `/reports/validated-plans`           | `_authenticated/reports/validated-plans.tsx`           | `ValidatedPlansPage`                                                               | `reports.view` (heredado)                              | —                                                                    |
| `/reports/operator-performance`      | `_authenticated/reports/operator-performance.tsx`      | `OperatorPerformancePage`                                                          | `reports.view` (heredado)                              | —                                                                    |
| `/reports/plan-performance`          | `_authenticated/reports/plan-performance.tsx`          | `PlanPerformancePage`                                                              | `reports.view` (heredado)                              | —                                                                    |
| `/reports/criticality-reinspections` | `_authenticated/reports/criticality-reinspections.tsx` | `CriticalityReinspectionsPage`                                                     | `reports.view` (heredado)                              | —                                                                    |
| `*` (no coincide)                    | `__root.tsx` (`notFoundComponent`)                     | `NotFoundPage`                                                                     | —                                                      | —                                                                    |

Las rutas hijas de `/execution`, `/sensors` y `/reports` **no declaran
`staticData.permission` propio**: heredan el permiso del layout padre
(`execution.tsx`, `sensors/index.tsx`, `reports.tsx`), tal como comprueba
`src/routes/-routes.test.ts`.

## 4. Guards y control de acceso

### 4.1 `beforeLoad` de `/_authenticated`

```ts
beforeLoad: () => {
  if (!getActiveSession()) throw redirect({ to: "/login" });
};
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

| Ruta / permiso                                              | admin | jefe (`boss`) | técnico                          | operario        |
| ----------------------------------------------------------- | ----- | ------------- | -------------------------------- | --------------- |
| `/` (`dashboard.view`)                                      | ✓     | ✓             | ✓                                | ✓               |
| `/plans`, `/plans/:id` (`plans.view`)                       | ✓     | ✓             | ✓                                | —               |
| Generar plan (`plans.generate`)                             | —     | —             | ✓                                | —               |
| Validar plan (`plans.validate`)                             | —     | —             | ✓ (+ línea en `validateLineIds`) | —               |
| Revisar plan (`plans.review`)                               | —     | ✓             | —                                | —               |
| Asignar plan (`plans.assign`)                               | ✓     | —             | —                                | —               |
| `/execution`, `/execution/reinspections` (`execution.view`) | ✓     | ✓             | ✓                                | ✓               |
| Registrar intervención (`execution.execute`)                | —     | —             | —                                | ✓               |
| Resolver reinspección (`execution.resolveReinspection`)     | —     | —             | ✓                                | —               |
| `/tasks` (`tasks.view`)                                     | ✓     | ✓             | ✓                                | —               |
| Crear/editar/eliminar tarea (`tasks.create/edit/delete`)    | —     | —             | ✓                                | —               |
| `/lines` (`lines.view`)                                     | ✓     | ✓             | ✓                                | ✓               |
| Gestionar líneas (`lines.manage`)                           | ✓     | —             | —                                | —               |
| `/systems` (`systems.view`)                                 | ✓     | ✓             | ✓                                | ✓               |
| Gestionar sistemas (`systems.manage`)                       | ✓     | —             | —                                | —               |
| `/technicians` (`technicians.view/manage`)                  | ✓     | —             | —                                | —               |
| `/operators` (`operators.view` / `manage`)                  | ✓ / ✓ | ✓ / —         | —                                | —               |
| `/shifts` (`shifts.view`)                                   | ✓     | ✓             | —                                | —               |
| `/sensors`, `/sensors/readings` (`sensors.view`)            | ✓     | ✓             | ✓                                | ✓ (solo estado) |
| `/reports/*` (`reports.view`)                               | ✓     | ✓             | ✓                                | ✓               |

> **Alineación con el backend:**
>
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

| Ruta         | Esquema                                                                           | Comportamiento                                                                                                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/plans`     | `plansSearchSchema` (`features/plans/application/schemas/planesSearch.schema.ts`) | `view` (`"board"` por defecto, `"table"`), `q`, `status`, `line` (cadenas). Cualquier objeto inválido cae al valor por defecto `{ view: "board", q: "", status: "", line: "" }`; campos inválidos individuales usan `.catch(...)`. |
| `/execution` | `executionSearchSchema`                                                           | `plan`: cadena de dígitos; si no cumple, `""`. El objeto inválido cae a `{ plan: "" }`.                                                                                                                                            |
| `/sensors`   | `sensorsSearchSchema`                                                             | `system`, `line` (cadena), `range` (`1h`/`6h`/`24h`/`7d`/`30d`, por defecto `24h`), `metric` (`temperature`/`vibration`/`pressure`, por defecto `vibration`).                                                                      |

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

| Sección      | Rutas (etiqueta → ruta, permiso, badge)                                                                                                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Operación    | Panel → `/` (`dashboard.view`); Planes → `/plans` (`plans.view`, badge `pendingReview`); Ejecución → `/execution` (`execution.view`, badge `openReinspections`)                                                                              |
| Gestión      | Tareas → `/tasks` (`tasks.view`); Líneas → `/lines` (`lines.view`); Sistemas → `/systems` (`systems.view`); Técnicos → `/technicians` (`technicians.view`); Operadores → `/operators` (`operators.view`); Turnos → `/shifts` (`shifts.view`) |
| Inteligencia | Sensores → `/sensors` (`sensors.view`); Reportes → `/reports` (`reports.view`)                                                                                                                                                               |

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

| Situación                               | Componente                                                                                                                             | Comportamiento                                                                                                                                         |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| URL sin ruta                            | `NotFoundPage` (`notFoundComponent` de `__root.tsx`)                                                                                   | Muestra código 404, la ruta solicitada (`useRouterState`) y botones “Volver al panel” / “Volver atrás” (`window.history.back()` si hay historial).     |
| Error de render en una ruta             | `ErrorPage` (`errorComponent` de `__root.tsx` y `_authenticated.tsx`)                                                                  | Página controlada con referencia `ERR-…` (generada una vez con `useState`), botón “Reintentar” (`reset()`) y enlace al panel. No muestra stack traces. |
| Sesión expirada                         | `_authenticated.beforeLoad` → `/login`; `AppShell` (efecto de intervalo de 60 s); `HttpClient` 401 → evento `mantenia:session-expired` | Limpia estado privado y redirige a `/login` con toast informativo.                                                                                     |
| Sin usuario en `AppShell`               | `SessionUnavailableState`                                                                                                              | Página de estado con “Iniciar sesión” (limpia estado y navega a `/login`) y “Recargar página”.                                                         |
| ID de plan inválido en `/plans/$planId` | `PlanDetailRoutePage`                                                                                                                  | `planIdSchema.safeParse(planId)`; si falla muestra `EmptyState` “Plan no encontrado” con enlace a `/plans`.                                            |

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

---

<!-- ===== Capítulo 5: components.md ===== -->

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

| Componente                                         | Props principales                                                                                                                                                                                  | Responsabilidad / notas                                                                                                                                                                                                                                               |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Avatar`                                           | `name`, `soft?`, `size?`                                                                                                                                                                           | Iniciales calculadas con `initials`; decorativo (`aria-hidden`).                                                                                                                                                                                                      |
| `Badge`                                            | `children`, `tone?` (`neutral`/`info`/`success`/`warning`/`danger`/`primary`/`accent`), `dot?`, `className?`                                                                                       | Etiqueta visual base.                                                                                                                                                                                                                                                 |
| `BrandMark`                                        | `compact?`                                                                                                                                                                                         | Marca MantenIA (icono Hexagon + Activity y texto).                                                                                                                                                                                                                    |
| `Button`                                           | Extiende `ButtonHTMLAttributes<HTMLButtonElement>`: `variant?` (`primary`/`secondary`/`ghost`/`subtle`/`danger`/`success`), `size?` (`small`/`medium`/`large`), `iconOnly?`, `fullWidth?`, `icon?` | Botón base; `type` por defecto `"button"`.                                                                                                                                                                                                                            |
| `ConfirmDialog`                                    | `open`, `title`, `description`, `note?`, `confirmLabel?`, `confirmingLabel?`, `loading?`, `error?`, `onConfirm`, `onClose`                                                                         | Diálogo de confirmación sobre `Modal`; bloquea cierre mientras `loading`.                                                                                                                                                                                             |
| `DataTable<T>`                                     | `rows`, `columns: Column<T>[]`, `getRowId`, `caption`, `initialSort?`, `emptyMessage?`, `className?`, `onRowClick?`, `onSortChange?`                                                               | Tabla accesible con orden local (`aria-sort`), fila interactiva por clic/Enter/Espacio (ignora clics en enlaces/botones/inputs), estado vacío y notificación de orden para PDF. `Column<T>`: `key`, `header`, `accessor`, `render?`, `sortable?`, `align?`, `width?`. |
| `DetailList`                                       | `items: DetailItem[]` (`label`, `value`, `wide?`)                                                                                                                                                  | `<dl>` etiqueta/valor para modales de detalle.                                                                                                                                                                                                                        |
| `DetailModal`                                      | `open`, `onClose`, `title`, `description?`, `loading?`, `loadingLabel?`, `error?`, `errorMessage?`, `onRetry?`, `footer?`, `children`                                                              | Modal de detalle con estados de carga/error; usado por todos los `*DetailModal`.                                                                                                                                                                                      |
| `DomainBadge`                                      | —                                                                                                                                                                                                  | Exporta `TaskTypeBadge({type})`, `CriticalityBadge({criticality})`, `EquipmentStatusBadge({status})`, `SystemStatusBadge` (alias), `InterventionResultBadge({result})`, `PlanStatusBadge({status})`. Traducen valores de dominio a etiquetas/tonos/iconos.            |
| `EmptyState`                                       | `title`, `description?`, `action?`, `icon?`                                                                                                                                                        | Estado vacío reutilizable.                                                                                                                                                                                                                                            |
| `ErrorState`                                       | `message`, `onRetry?`                                                                                                                                                                              | Bloque de error con `role="alert"` y botón “Reintentar”.                                                                                                                                                                                                              |
| `FormField`                                        | `id`, `label`, `required?`, `error?`, `hint?`, `wide?`, `children`                                                                                                                                 | Etiqueta + control + error (`role="alert"`) o ayuda. No inyecta `aria-describedby`; los formularios lo hacen manualmente cuando aplica.                                                                                                                               |
| `LineCheckboxGrid`                                 | `lines`, `selectedIds`, `onToggle(lineId)`, `loading?`                                                                                                                                             | Selección múltiple de líneas para formularios de personal.                                                                                                                                                                                                            |
| `LoadingState`                                     | `label?`                                                                                                                                                                                           | Indicador de carga `role="status"`.                                                                                                                                                                                                                                   |
| `Modal`                                            | `open`, `onClose`, `title`, `description?`, `children`, `footer?`, `wide?`                                                                                                                         | Portal a `document.body`; foco atrapado (Tab/Shift+Tab), Escape y clic en overlay cierran, bloquea scroll del body, restaura foco previo y enfoca `[data-autofocus="true"]` o el primer control.                                                                      |
| `Note`                                             | `children`                                                                                                                                                                                         | Nota contextual (alcance, aclaraciones sobre datos o reglas).                                                                                                                                                                                                         |
| `PageHeader`                                       | `eyebrow?`, `title`, `description?`, `actions?`                                                                                                                                                    | Cabecera estándar de página (`<h1>`).                                                                                                                                                                                                                                 |
| `ProgressBar`                                      | `value`, `label?`, `tone?` (`brand`/`success`/`warning`/`danger`)                                                                                                                                  | Barra accesible `role="progressbar"` con valor limitado 0–100.                                                                                                                                                                                                        |
| `RowActions` / `RowActionButton`                   | `children`, `className?` / `label`, `icon`, `tone?` (`default`/`danger`) + props de botón                                                                                                          | Acciones compactas de fila/tarjeta; detienen la propagación del clic.                                                                                                                                                                                                 |
| `SearchInput`                                      | `value`, `onChange(value)`, `placeholder?`, `label`, `id?`, `autoFocus?`                                                                                                                           | Input `type="search"` con `aria-label`; `autoFocus` marca `data-autofocus` para `Modal`.                                                                                                                                                                              |
| `Segmented<T>`                                     | `value`, `options` (`value`, `label`, `icon?`), `onChange`, `label`                                                                                                                                | Grupo de botones excluyentes (`aria-pressed`).                                                                                                                                                                                                                        |
| `StatsRow`                                         | `items: StatItem[]` (`label`, `value`, `icon`, `tone?`), `columns?: 3 \| 4`                                                                                                                        | Fila de indicadores de catálogo.                                                                                                                                                                                                                                      |
| `StatusPage`                                       | `code`, `codeCaption`, `badge`, `title`, `description`, `documentTitle`, `path?`, `supportRef?`, textos de diagnóstico, `icon`, `actions`, `variant?`, `compactCode?`                              | Página completa para 404/errores/sesión no disponible; incluye `<title>` propio.                                                                                                                                                                                      |
| `AreaChart`, `DonutChart`, `Sparkline` (`charts/`) | Props específicas de datos/etiquetas/color                                                                                                                                                         | Gráficos SVG sin dependencias externas; `AreaChart` usado en dashboard y sensores; `DonutChart` en el panel; `Sparkline` en `SensorHistoryCharts`. `DashboardCharts.tsx` y los gráficos de reportes usan SVG/CSS propios.                                             |

## 3. Componentes de layout y aplicación (`src/app/layout`)

| Componente                              | Responsabilidad                                                                                                                                                                                                               | Efectos / notas                                                                                                                                                                    |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AppShell`                              | Layout autenticado: sidebar, tarjeta de planta, `SideNavBar`, tarjeta de usuario con `useLogout`, topbar con breadcrumb, botón de búsqueda, fecha, `NotificationsMenu`, usuario y `<main>` con `children` + `CommandPalette`. | `useEffect` de título/cierre de sidebar; listener `/`; intervalo de 60 s de expiración; listener `mantenia:session-expired`; si no hay `user` renderiza `SessionUnavailableState`. |
| `AuthenticatedLayout`                   | Aplica `PermissionGate` al permiso de la ruta activa y monta `AppShell`.                                                                                                                                                      | Usa `useMatches` y `staticData.permission`.                                                                                                                                        |
| `SideNavBar` / `NavListSection`         | Navegación por secciones con badges de pendientes.                                                                                                                                                                            | `useDashboardSummary`; filtrado por `hasPermission`.                                                                                                                               |
| `CommandPalette` / `CommandPaletteItem` | Navegación rápida con búsqueda normalizada; oculta opciones sin permiso.                                                                                                                                                      | Usa `Modal` y `SearchInput`; `uiStore`.                                                                                                                                            |
| `NotificationsMenu`                     | Panel de novedades: planes por revisar, hasta 3 equipos en riesgo/detenidos y reinspecciones abiertas.                                                                                                                        | `useDashboardSummary`; listeners de clic externo/Escape.                                                                                                                           |
| `PermissionGate`                        | Sustituye el contenido por `EmptyState` si falta el permiso.                                                                                                                                                                  | —                                                                                                                                                                                  |
| `ToastViewport`                         | Renderiza los toasts globales con icono/tono/cierre.                                                                                                                                                                          | Montado en `main.tsx`; `aria-live="polite"`.                                                                                                                                       |

## 4. Componentes por feature

### 4.1 `auth`

| Componente                | Props | Notas                                                                                                                                                   |
| ------------------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `LoginPage`               | -     | Página pública; formulario con validación `loginRequestSchema`, cuentas demo que rellenan credenciales (`admin@demo.cell`, `jefe@demo.cell`, `tecnico1@demo.cell`, `operario1@demo.cell` / `demo-clave-1`), toast de éxito y navegación a `/`. |
| `LoginBrandPanel`         | —     | Panel de marca estático (features y métricas demostrativas).                                                                                            |
| `SessionUnavailableState` | —     | Estado de sesión no restaurada sobre `StatusPage`.                                                                                                      |

### 4.2 `dashboard`

| Componente                          | Props                                            | Notas                                                                                                                                                                                           |
| ----------------------------------- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DashboardPage`                     | —                                                | Página contenedora; estados de carga/error; abre `SystemDetailModal` y `LineDetailModal`.                                                                                                       |
| `DashboardHero`                     | `summary`, `firstName`, `greeting`, `todayLabel` | Cabecera con anillo SVG de cumplimiento (rotulado “Cumplimiento”) y accesos según permisos; a sensores solo con `canReadSensors` (el operario ve “Ver estado operativo” → `/sensors/readings`). |
| `DashboardKpiGrid`                  | `summary`                                        | Cuatro KPIs.                                                                                                                                                                                    |
| `DashboardCharts`                   | `activity`, `pipeline`                           | `AreaChart` + `DonutChart`.                                                                                                                                                                     |
| `DashboardPriorityPlansPanel`       | `plans`                                          | Lista de planes prioritarios; enlace a detalle o ejecución según permiso.                                                                                                                       |
| `DashboardEquipmentAlertsPanel`     | `alerts`, `onSelectEquipment(id)`                | Alertas interactivas.                                                                                                                                                                           |
| `DashboardLinesPanel`               | `lines`, `onSelectLine(id)`                      | Líneas con cumplimiento y alertas.                                                                                                                                                              |
| `DashboardRecentInterventionsPanel` | `interventions`                                  | Últimas intervenciones.                                                                                                                                                                         |
| `DashboardBottomStrip`              | `summary`                                        | Totales y enlace “Abrir reportes” (disponible para todos los roles con `reports.view`).                                                                                                         |

### 4.3 `plans`

| Componente            | Props                                                | Notas                                                                                                                                                                                                                                                                                    |
| --------------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PlansPage`           | `search`, `onSearchChange`                           | Página de listado (tablero/tabla), filtros locales, `GeneratePlanModal`.                                                                                                                                                                                                                 |
| `PlansRoutePage`      | —                                                    | Conecta search params con `PlansPage`.                                                                                                                                                                                                                                                   |
| `PlanBoard`           | `plans`, `statuses`, `statusFilter`                  | Columnas por estado (`PLAN_STATUS_ORDER`: borrador, pendiente-revisión, rechazado, aprobado, asignado, en-ejecución, completado).                                                                                                                                                        |
| `PlanCard`            | `plan`                                               | Tarjeta del tablero; enlaza a `/plans/$planId`.                                                                                                                                                                                                                                          |
| `PlanTable`           | `plans`, `isFetching`, `onOpenPlan`                  | Tabla de planes con `DataTable`.                                                                                                                                                                                                                                                         |
| `GeneratePlanModal`   | `open`, `onClose`, `onCreated?`                      | Formulario de generación; solo líneas en `generateLineIds ?? []`. Botón “Generar plan”; el toast aclara que queda en borrador pendiente de validación.                                                                                                                                   |
| `PlanDetailPage`      | `planId`                                             | Detalle del plan; acciones según permisos/estado; modales de validar, revisar y asignar; `TaskDetailModal`.                                                                                                                                                                              |
| `PlanDetailRoutePage` | —                                                    | Valida `planId` con `planIdSchema`.                                                                                                                                                                                                                                                      |
| `PlanHero`            | `plan`, `completedTasks`, `canViewAssignments`       | Cabecera del detalle.                                                                                                                                                                                                                                                                    |
| `PlanParametersPanel` | `plan`                                               | Mezcla solicitada, cobertura % y total.                                                                                                                                                                                                                                                  |
| `PlanTasksPanel`      | `plan`, `canViewAssignments`, `onSelectTask(taskId)` | Tabla de tareas del plan; columna “Responsables” con todos los operarios asignados al plan (o “Sin asignar”).                                                                                                                                                                            |
| `PlanReviewsPanel`    | `reviews`, `latestReview`, `planStatus`              | Historial de revisiones y aviso de rechazo.                                                                                                                                                                                                                                              |
| `PlanAssignmentPanel` | `plan`, `canAssignPlan`, `onAssign`                  | Operarios asignados con insignia “Asignado” (sin conteos de tareas inventados) y botón de asignar.                                                                                                                                                                                       |
| `ValidatePlanModal`   | `open`, `plan`, `onClose`                            | Validación técnica (solo `borrador` y línea autorizada).                                                                                                                                                                                                                                 |
| `ReviewPlanModal`     | `open`, `plan`, `onClose`                            | Aprobar o pedir nuevo plan con criterios.                                                                                                                                                                                                                                                |
| `AssignPlanModal`     | `open`, `plan`, `onClose`                            | Selección de operarios activos compatibles con la línea del plan (los de otras líneas se listan como no disponibles); envía la fecha local (`localDateString`) y permite asignar desde `aprobado`, `asignado` o `en-ejecucion`; aclara que el backend asigna el plan, no reparte tareas. |

### 4.4 `execution`

| Componente                      | Props                                                                                    | Notas                                                                                                                                     |
| ------------------------------- | ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `ExecutionPage`                 | `search`, `onSearchChange`                                                               | Envuelve en `ExecutionProvider`; vista operario o vista general.                                                                          |
| `ExecutionRoutePage`            | —                                                                                        | Conecta search params con `ExecutionPage`.                                                                                                |
| `OperatorOverviewPanel`         | `plans`, `lines`, `onSelectPlan`                                                         | Líneas y planes del operario.                                                                                                             |
| `ExecutionPlanList`             | `plans`, `selectedPlan`, `onSelectPlan`                                                  | Vista del operario: selector, hero, tareas, reinspecciones del plan, `InterventionForm` y `PlanInterventionsPanel`.                       |
| `InterventionForm`              | `plan`, `task`, `onRecorded?`                                                            | Registro de intervención; se bloquea si el plan está completado o la tarea ya es `conforme`.                                              |
| `PlanInterventionsPanel`        | `planId`, `planCode?`, `allowReinspectionRequest?`                                       | Historial de intervenciones y solicitud de reinspección de intervenciones propias.                                                        |
| `InterventionReinspectionModal` | `open`, `planId`, `intervention`, `onClose`                                              | Solicitud de reinspección con técnico de apoyo opcional.                                                                                  |
| `ExecutionOverviewTable`        | `plans`, `canViewOperators`, `canClosePlans`, `isCompleting`, `onComplete`, `onOpenPlan` | Tabla general (técnico/jefe/admin) con cierre de plan.                                                                                    |
| `ActiveReinspectionsPanel`      | `plans`, `canResolveReinspection`, `onResolve`                                           | Reinspecciones abiertas (`pendiente`) en la vista general; cualquier técnico con permiso puede resolver (sin restricción por `userName`). |
| `ReinspectionsPage`             | —                                                                                        | Página `/execution/reinspections` con filtros, contadores, tabla y modales.                                                               |
| `ReinspectionDetailModal`       | `open`, `reinspectionId`, `onClose`                                                      | Detalle bajo demanda (`GET /reinspections/{id}`).                                                                                         |
| `ResolveReinspectionModal`      | `open`, `plan`, `reinspection`, `onClose`                                                | Registro del resultado manual.                                                                                                            |

### 4.5 `sensores`

| Componente               | Props                                                                                                                                                       | Notas                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `SensorsPage`            | `search`, `onSearchChange`                                                                                                                                  | Página `/sensors`; si el rol no lee sensores (`canReadSensors`, p. ej. operario) redirige a `/sensors/readings`; monitoreo en vivo e histórico con filtros por todos los `lineIds` del equipo; botón “Simular lecturas”/“Detener simulación” (opt-in) solo si `canManageSensors`.                                                                                                                                                                |
| `SensorsRoutePage`       | —                                                                                                                                                           | Conecta search params.                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `SensorFilters`          | `search`, `lineOptions`, `systemOptions`, `onSearchChange`                                                                                                  | Línea, sistema, ventana y métrica (`Segmented`).                                                                                                                                                                                                                                                                                                                                                                                                 |
| `SensorKpis`             | `focusedSystemName`, `focusedLiveSystem`, `liveRowsCount`, `liveAlerts`, `liveIsError`, `updatedLabel`                                                      | KPIs de últimas lecturas.                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `LiveMonitoringPanel`    | `systemOptions`, `selectedSystemId`, `onSelectSystem`, `focusedLiveSystem`, `liveScopeLabel`, `updatedLabel`, estados de consulta, `onRetry`, `liveHistory` | Tres gráficos en vivo (últimos 60 puntos).                                                                                                                                                                                                                                                                                                                                                                                                       |
| `SensorHistoryCharts`    | `metric`, `range`, `chartTitle`, `unit`, `chartData`, `metricSeries`, `systemStatus`, `isFetching`                                                          | Gráfico histórico agregado + estado operativo con sparklines.                                                                                                                                                                                                                                                                                                                                                                                    |
| `SensorHistoryTable`     | `series`, `metric`, `unit`, `onSelectSystem`                                                                                                                | Resumen histórico por sistema.                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `SensorsReadingsPage`    | —                                                                                                                                                           | Página `/sensors/readings`; envuelve `ReadingsProvider` y compone `ReadingsFilters`, `LiveReadingsPanel`, `SystemStatusPanel`, `LineSystemsStatusPanel`, `RawReadingsPanel`, `ReadingStatsPanel` (x2), `IngestReadingsPanel`, `RejectedReadingsPanel`. Para el operario solo se muestran los paneles de estado; el botón de simulación (opt-in, estado local) solo aparece si `canManageSensors` y se pasa a `useReadingsWorkspace(simulation)`. |
| `ReadingsFilters`        | `lines`, `lineSystems`, `selectedSystem`, `canRead`                                                                                                         | Filtros del workspace de lecturas.                                                                                                                                                                                                                                                                                                                                                                                                               |
| `LiveReadingsPanel`      | `items`, `isPending`, `isError`, `onRetry`, `liveTimestamp`                                                                                                 | Última lectura por métrica.                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `RawReadingsPanel`       | `selectedSystemName`, `isPending`, `isError`, `onRetry`, `page`                                                                                             | Tabla paginada de lecturas crudas.                                                                                                                                                                                                                                                                                                                                                                                                               |
| `ReadingStatsPanel`      | `title`, `scopeName`, `caption`, `emptyMessage`, `errorMessage`, `rows`, `isPending`, `isError`, `onRetry`, `systemName(id)`                                | Tabla de estadísticas reutilizable.                                                                                                                                                                                                                                                                                                                                                                                                              |
| `IngestReadingsPanel`    | `isSubmitting`, `onAddToBatch`, `onIngest`                                                                                                                  | Constructor de lote y envío.                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `RejectedReadingsPanel`  | `data`, `isPending`, `isError`, `onRetry`                                                                                                                   | Tabla de lecturas rechazadas.                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `SystemStatusPanel`      | `selectedSystem`, `isPending`, `isError`, `data`, `onRetry`, `canManage`, `isUpdating`, `onUpdateStatus`                                                    | Estado operativo + cambio para técnico/admin.                                                                                                                                                                                                                                                                                                                                                                                                    |
| `LineSystemsStatusPanel` | `items`, `isPending`, `isError`, `onRetry`, `systems`                                                                                                       | Estados de todos los sistemas de la línea.                                                                                                                                                                                                                                                                                                                                                                                                       |

### 4.6 `reports`

| Componente                                                                                                                                            | Props                                                                                                                                                                                   | Notas                                                                                                                  |
| ----------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `ReportsIndexPage`                                                                                                                                    | —                                                                                                                                                                                       | Índice de los seis reportes, disponible para todos los roles; indica que el alcance de líneas depende del rol.         |
| `GeneratedPlansPage`, `MostExecutedTasksPage`, `ValidatedPlansPage`, `OperatorPerformancePage`, `PlanPerformancePage`, `CriticalityReinspectionsPage` | —                                                                                                                                                                                       | Páginas de reporte; usan `useReportPage` + `ReportPageTemplate`.                                                       |
| `ReportLayout`                                                                                                                                        | `title`, `description`, `reportLabel`, `lineId`, `days`, `lineOptions`, `onFilterChange`, `filterControls?`, `disclaimer`, `onExportPdf`, `isExporting?`, `exportDisabled?`, `children` | Cabecera, filtros de línea/periodo, botón PDF y nota.                                                                  |
| `ReportPageTemplate<TReport>`                                                                                                                         | `filters`, `reportQuery`, `report`, `onExportPdf`, `isExporting`, `exportDisabled`, textos, `filterControls?`, `children(report)`                                                       | Carga/error + contenido.                                                                                               |
| `ReportSummary`                                                                                                                                       | `items`                                                                                                                                                                                 | Tarjetas de resumen.                                                                                                   |
| `ReportChartCard`                                                                                                                                     | `title`, `subtitle?`, `action?`, `children`                                                                                                                                             | Tarjeta de gráfico.                                                                                                    |
| `HorizontalBarSummary`                                                                                                                                | `data`, `ariaLabel`, `title?`, `caption?`                                                                                                                                               | Barras horizontales de planes/validaciones.                                                                            |
| `EquipmentSeverityChart`                                                                                                                              | `equipment`, `title?`                                                                                                                                                                   | Barras horizontales agrupadas por equipo y criticidad.                                                                 |
| `OperatorComplianceChart`                                                                                                                             | `criticality`, `operators`                                                                                                                                                              | Barras verticales 0–100 % por operario.                                                                                |
| `PlanPerformance`                                                                                                                                     | `plans`                                                                                                                                                                                 | Tarjetas por plan con `SystemSeverityChart` y dos `ReportPieChart`.                                                    |
| `SystemSeverityChart`                                                                                                                                 | `systems`, `title?`                                                                                                                                                                     | Barras verticales por sistema y criticidad; `null` si faltan conteos.                                                  |
| `ReportPieChart`                                                                                                                                      | `data`, `ariaLabel`, `size?`, `showLegend?`                                                                                                                                             | Pastel SVG accesible.                                                                                                  |
| `ReinspectionReport`                                                                                                                                  | `lines`                                                                                                                                                                                 | Tarjetas por línea con bullet chart de criticidad, barras por tipo, tabla top 10 de incumplimiento y brecha por turno. |

### 4.7 Componentes de catálogos CRUD

| Feature       | Página                         | Tarjetas/Tabla | Formulario                                                                                                  | Detalle                                      |
| ------------- | ------------------------------ | -------------- | ----------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| `lines`       | `LinesPage` (tarjetas)         | —              | `LineFormModal`                                                                                             | `LineDetailModal`                            |
| `systems`     | `SystemsPage`                  | `SystemCard`   | `SystemFormModal`                                                                                           | `SystemDetailModal`                          |
| `tasks`       | `TasksPage` (`DataTable`)      | —              | `TaskFormModal`                                                                                             | `TaskDetailModal`                            |
| `operators`   | `OperatorsPage` (`DataTable`)  | —              | `OperatorFormModal`                                                                                         | `OperatorDetailModal`                        |
| `technicians` | `TechnicianPage` (`DataTable`) | —              | `TechnicianFormModal` (casillas por línea: “Autorizar <Línea>”, “Generar en <Línea>”, “Validar en <Línea>”) | `TechnicianDetailModal` (permisos por línea) |
| `shifts`      | `ShiftsPage` (tarjetas)        | —              | — (sin CRUD)                                                                                                | `ShiftDetailModal`                           |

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

---

<!-- ===== Capítulo 6: hooks.md ===== -->

# Hooks personalizados

El frontend organiza la lógica de React en hooks por feature y en `shared/hooks`,
`app/hooks` y `app/layout` (la mayoría son hooks de TanStack Query construidos sobre los
casos de uso de `composition.ts`). Ninguno de los hooks de consulta llama directamente a
Axios: todos pasan por `useCase → servicio → HttpClient`.

## 1. Hooks de infraestructura transversal

| Hook                 | Archivo                                                      | Qué hace                                                                                                                                                                                     | Dependencias                                                          | Efectos / notas                                                                                                                                  |
| -------------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `useFormErrors`      | `shared/hooks/useFormErrors.ts`                              | Estado de errores de formulario: `fieldErrors`, `setFieldErrors`, `formError`, `setFormError`, `clearFieldError(field)`.                                                                     | `useState`                                                            | `clearFieldError` solo crea un objeto nuevo si el campo tenía error.                                                                             |
| `useCrudDialogs<T>`  | `app/hooks/useCrudDialogs.ts`                                | Estado y acciones de los diálogos CRUD (alta/edición, detalle, confirmación de borrado, `deleteError`, `isDeleting`). Recibe `remove(id)` y `successToast(item)`.                            | `useToastStore`, `getErrorMessage`                                    | `confirmDelete` ejecuta la mutación de borrado, muestra toast de éxito y guarda el mensaje de error si falla.                                    |
| `useAuthorization`   | `features/auth/presentation/hooks/useAuthorization.ts`       | Expone `session`, `user`, `role`, `hasPermission(permission, role?)` y `can(rule)`.                                                                                                          | `useSessionStore`, `roleHasPermission`, `UserRule`                    | No es un Context de React pese a su nombre: lee el store de Zustand. `hasPermission` y `can` están memoizados con `useCallback`.                 |
| `useExecutionScope`  | `features/execution/presentation/hooks/useExecutionScope.ts` | Deriva `ExecutionScope` (`role`, `lineIds`, `userName`, `operatorId?`) desde `useAuthorization`.                                                                                             | `useAuthorization`                                                    | Memoizado con `useMemo`; devuelve `null` sin usuario.                                                                                            |
| `useReportContext`   | `features/reports/presentation/hooks/useReportContext.ts`    | Construye `ReportFilter` (`days`, `lineId?`, `lineIds?`) y `enabled` (hay usuario). Añade `lineIds: user.lineIds` para técnico y operario; admin y jefe no lo añaden (ven todas las líneas). | `useAuthorization`                                                    | Memoiza el filtro con `useMemo`.                                                                                                                 |
| `useReportFilters`   | `features/reports/presentation/hooks/useReportFilters.ts`    | Estado local de filtros de reporte (`lineId`, `days`, `lineOptions`, `update`). `lineOptions` se limita a `user.lineIds` para técnico/operario (sin usuario no filtra).                      | `useState`, `useLines`, `useAuthorization`, `reportFilterPatchSchema` | Ignora parches inválidos o líneas fuera de `lineOptions`.                                                                                        |
| `useReportPage`      | `features/reports/presentation/hooks/useReportPage.ts`       | Flujo común de página de reporte: filtros, consulta, orden de tabla, exportación PDF por estrategia y `exportDisabled`.                                                                      | `useReportFilters`, `useReportPdfExport`, `getPdfStrategy`            | `handleExportPdf` construye las peticiones con el contexto y llama a `exportPdfs`.                                                               |
| `useReportPdfExport` | `features/reports/presentation/hooks/useReportPdfExport.ts`  | Descarga PDFs generados por el backend (varias peticiones en serie).                                                                                                                         | `reportUseCases.exportReportPdf`, `useToastStore`                     | `exportingRef` evita concurrencia; descarga blobs con enlaces temporales (250 ms entre archivos, revocación a 30 s); toasts de éxito/error/info. |

## 2. Hooks de layout

| Hook                                          | Archivo                                                                                                         | Qué hace                                                 | Efectos / notas                                                                                |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Uso directo de `useUIStore` / `useToastStore` | `app/layout/AppShell.tsx`, `CommandPalette.tsx`, `NotificationsMenu.tsx`, `SideNavBar.tsx`, `ToastViewport.tsx` | Leen y modifican `sidebarOpen`, `commandOpen`, `toasts`. | `AppShell` añade listeners globales y temporizadores (ver [`components.md`](./components.md)). |
| `useLogout`                                   | `features/auth/presentation/hooks/useLogout.ts`                                                                 | Cierre de sesión y navegación a `/login`.                | `authUseCases.logout`, `clearPrivateState`, `useNavigate`; estado `isPending`.                 |

## 3. Hooks de autenticación

| Hook               | Archivo                                                | Qué hace                                        | Dependencias                                       | Efectos / notas                                                                     |
| ------------------ | ------------------------------------------------------ | ----------------------------------------------- | -------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `useLogin`         | `features/auth/presentation/hooks/useLogin.ts`         | `useMutation` de `authUseCases.login`.          | `authUseCases`, `useSessionStore`                  | En `onSuccess` guarda la sesión en `sessionStore` (persistida en `sessionStorage`). |
| `useLogout`        | `features/auth/presentation/hooks/useLogout.ts`        | Ejecuta logout, limpia estado privado y navega. | `authUseCases`, `clearPrivateState`, `useNavigate` | `clearPrivateState` borra token, sesión y caché de consultas.                       |
| `useAuthorization` | `features/auth/presentation/hooks/useAuthorization.ts` | Autorización de UI.                             | `useSessionStore`                                  | Ver §1.                                                                             |

## 4. Hooks de panel (`dashboard`)

| Hook                   | Archivo                                                         | Clave de caché                                                | Notas                                                                                                                 |
| ---------------------- | --------------------------------------------------------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `useDashboardSummary`  | `features/dashboard/presentation/hooks/useDashboardSummary.ts`  | `dashboardKeys.summary(role ?? "guest", lineIds, operatorId)` | Habilita solo con rol; lanza error si no hay rol. Compartido por `DashboardPage`, `SideNavBar` y `NotificationsMenu`. |
| `useDashboardGreeting` | `features/dashboard/presentation/hooks/useDashboardGreeting.ts` | —                                                             | Calcula saludo (`Buenos días/tardes/noches`) y fecha de hoy una sola vez con `useState(() => new Date())`.            |

## 5. Hooks CRUD (`createCrudHooks`)

`shared/query/createCrudHooks.ts` genera:

- `useList(...args)`: `useQuery` con `queryKey: keys.list(...args)`, `queryFn: list(...args)` y `enabled` opcional (`listEnabled`).
- `useDetail(id)`: `useQuery` habilitado solo si `id` es truthy; si no, lanza `"Identificador no disponible."`.
- `useCreate()`, `useUpdate()`, `useRemove()`: `useMutation` que al tener éxito invalida `keys.all` + `invalidate` mediante `invalidateKeys`.

Instancias registradas:

| Feature   | Hooks exportados                                                                                                                        | Archivo                                                      | `keys.all`                                              | Invalidaciones adicionales                                |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------- | --------------------------------------------------------- |
| Líneas    | `useLines()`, `useLine(id)`, `useCreateLine()`, `useUpdateLine()`, `useDeleteLine()`                                                    | `features/lines/presentation/hooks/lineHooks.ts`             | `["lines"]`                                             | `dashboardKeys.all`                                       |
| Sistemas  | `useSystems(enabled = true, includeCriticality = true)`, `useSystem(id)`, `useCreateSystem()`, `useUpdateSystem()`, `useDeleteSystem()` | `features/systems/presentation/hooks/systemHooks.ts`         | `["systems"]` (lista separada por `includeCriticality`) | `dashboardKeys.all`                                       |
| Tareas    | `useTasks()`, `useTask(id)`, `useCreateTask()`, `useUpdateTask()`, `useDeleteTask()`                                                    | `features/tasks/presentation/hooks/taskHooks.ts`             | `["tasks"]`                                             | `dashboardKeys.all`, `reportKeys.all`                     |
| Operarios | `useOperators()`, `useOperator(id)`, `useCreateOperator()`, `useUpdateOperator()`, `useDeleteOperator()`                                | `features/operators/presentation/hooks/operatorHooks.ts`     | `["operators"]`                                         | `shiftKeys.all`, `executionKeys.all`, `dashboardKeys.all` |
| Técnicos  | `useTechnicians()`, `useTechnician(id)`, `useCreateTechnician()`, `useUpdateTechnician()`, `useDeleteTechnician()`                      | `features/technicians/presentation/hooks/technicianHooks.ts` | `["technicians"]`                                       | `dashboardKeys.all`                                       |

**Detalle de `useSystems`:** `list` usa `systemKeys.list(includeCriticality)` y
`listEnabled` recibe el primer argumento (`enabled`). `SystemsPage` pasa
`canReadSensorCriticality` como segundo argumento para no pedir lecturas de sensores a
roles sin permiso; `TaskFormModal` y `SystemFormModal` reutilizan `useSystems(true, false)`.

**Detalle de `remove`:** en operarios y técnicos `remove` no borra físicamente: el
servicio hace una baja lógica (`PATCH /users/{id}` con `is_active: false`).

## 6. Hooks de planes (`features/plans/presentation/hooks/planHooks.ts`)

| Hook                          | Tipo            | Clave                     | Notas                                                                                                        |
| ----------------------------- | --------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `usePlans()`                  | Consulta        | `planKeys.list()`         | Devuelve `Plan[]` enriquecidos (el servicio hace N+1).                                                       |
| `usePlan(planId)`             | Consulta        | `planKeys.detail(planId)` | `enabled: Boolean(planId)`.                                                                                  |
| `usePlanMutation(mutationFn)` | Fábrica interna | —                         | `onSuccess`: `setQueryData(planKeys.detail(plan.id), plan)` e invalida `planKeys.all` y `dashboardKeys.all`. |
| `useGeneratePlan()`           | Mutación        | —                         | `generatePlan(dto)`.                                                                                         |
| `useValidatePlan()`           | Mutación        | —                         | `validatePlan(dto)`.                                                                                         |
| `useReviewPlan()`             | Mutación        | —                         | `reviewPlan(dto)`.                                                                                           |
| `useAssignPlan()`             | Mutación        | —                         | `assignPlan(dto)`; en asignación múltiple se invoca una vez por operario.                                    |

## 7. Hooks de ejecución (`features/execution/presentation/hooks/`)

| Hook                                    | Tipo     | Clave / mutation                                          | Side effects / invalidaciones                                   |
| --------------------------------------- | -------- | --------------------------------------------------------- | --------------------------------------------------------------- |
| `useExecutionPlans()`                   | Consulta | `executionKeys.list(scope)`                               | Habilitado con `scope`.                                         |
| `useOperatorOverview()`                 | Consulta | `executionKeys.operatorOverview(operatorId)`              | Habilitado solo si `can(isOperator)`.                           |
| `usePlanInterventions(planId)`          | Consulta | `executionKeys.planInterventions(planId, scope)`          | Habilitado con `scope` y `planId`.                              |
| `useSupportTechnicians(planId)`         | Consulta | `executionKeys.supportTechnicians(planId, scope)`         | Habilitado con `scope` y `planId`.                              |
| `useCompatReinspections(filters)`       | Consulta | `executionKeys.compatReinspections(filters, scope)`       | Habilitado con `scope`.                                         |
| `useCompatReinspection(reinspectionId)` | Consulta | `executionKeys.compatReinspection(reinspectionId, scope)` | Habilitado con `scope` e id.                                    |
| `useCompletePlan()`                     | Mutación | `completeExecutionPlan(user, planId)`                     | Invalida `executionKeys.all`, `planKeys.all`, `reportKeys.all`. |
| `useRecordIntervention()`               | Mutación | `recordIntervention(user, request)`                       | Invalida `executionKeys.all`, `planKeys.all`, `reportKeys.all`. |
| `useRequestInterventionReinspection()`  | Mutación | `requestInterventionReinspection(user, request)`          | Invalida `executionKeys.all`, `reportKeys.all`.                 |
| `useResolveReinspection()`              | Mutación | `resolveReinspection(user, request)`                      | Invalida `executionKeys.all`, `reportKeys.all`.                 |

Estado local de la página de ejecución (no es un hook de datos):

- `ExecutionProvider` usa `useReducer(executionReducer, undefined, createInitialExecutionState)`.
- `useExecutionState()` y `useExecutionDispatch()` leen los contextos
  `ExecutionStateContext`/`ExecutionDispatchContext` y lanzan un error si se usan fuera
  del proveedor.
- `useEffect` en `ExecutionContent` despacha `task/synced` cuando cambia el plan
  seleccionado o la tarea seleccionada.

## 8. Hooks de sensores (`features/sensores/presentation/hooks/`)

| Hook                                                    | Tipo             | Clave / mutation                                  | Notas y side effects                                                                                                                                                                                                                                                                          |
| ------------------------------------------------------- | ---------------- | ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useSensorSeries(input)`                                | Consulta         | `sensorKeys.history(query, scope)`                | `staleTime: 15 s`, `refetchInterval: 30 s`; habilitado con usuario.                                                                                                                                                                                                                           |
| `useLiveSensors(input)`                                 | Consulta         | `sensorKeys.live(query, scope)`                   | `staleTime: 0`, `refetchInterval: 1000`, sin refetch en segundo plano, `retry: 1`. En cada respuesta llama a `liveHistoryStore.record(filterKey, systemId, snapshot)`.                                                                                                                        |
| `useLiveSensorHistory()`                                | Store externo    | —                                                 | `useSyncExternalStore(liveHistoryStore.subscribe, getSnapshot, getSnapshot)`.                                                                                                                                                                                                                 |
| `useSensorAutoSimulation(enabled = false)`              | Efecto           | —                                                 | **Opt-in:** solo con `enabled === true` y `canManageSensors` inicia un bucle `setTimeout` de 1 s que envía lecturas simuladas de todos los sistemas al backend con `Promise.allSettled`; se detiene al desmontar o al pasar `enabled` a `false`. Por defecto no consulta sistemas ni ingiere. |
| `useSystemReadings(systemId, query, { enabled, live })` | Consulta         | `sensorReadingKeys.system(systemId, query)`       | `refetchInterval: live ? 1000 : false`.                                                                                                                                                                                                                                                       |
| `useIngestReadings()`                                   | Mutación         | `ingestReadings(systemId, readings)`              | Invalida `sensorReadingKeys.all`, `sensorKeys.all`, `systemKeys.all`.                                                                                                                                                                                                                         |
| `useRejectedReadings(systemId, options)`                | Consulta         | `sensorReadingKeys.rejected(systemId, query)`     | `enabled` configurable.                                                                                                                                                                                                                                                                       |
| `useSystemReadingStats(systemId, query, enabled)`       | Consulta         | `sensorReadingKeys.statsSystem(systemId, query)`  | Habilitado con `systemId && enabled`.                                                                                                                                                                                                                                                         |
| `useLineReadingStats(lineId, query, enabled)`           | Consulta         | `sensorReadingKeys.statsLine(lineId, query)`      | Habilitado con `lineId && enabled`.                                                                                                                                                                                                                                                           |
| `useSystemStatus(systemId, enabled)`                    | Consulta         | `sensorReadingKeys.statusSystem(systemId)`        | `GET /equipment/{id}/status`.                                                                                                                                                                                                                                                                 |
| `useLineSystemStatus(lineId, enabled)`                  | Consulta         | `sensorReadingKeys.statusLine(lineId)`            | `GET /lines/{id}/equipment-status`.                                                                                                                                                                                                                                                           |
| `useUpdateSystemStatus()`                               | Mutación         | `updateSystemOperationalStatus(systemId, status)` | Invalida `sensorReadingKeys.statusAll`, `systemKeys.all`, `sensorKeys.all`, `dashboardKeys.all`.                                                                                                                                                                                              |
| `useReadingsWorkspace(simulationEnabled = false)`       | Hook orquestador | —                                                 | Sincroniza reducer, consultas y acciones de la página `/sensors/readings`; propaga `simulationEnabled` a `useSensorAutoSimulation` y calcula `lineSystems` con todos los `lineIds` del equipo. Ver [`functional-modules.md`](./functional-modules.md#11-sensores-sensors-sensorsreadings).    |

Estado local de lecturas: `ReadingsProvider` con `useReducer(readingsReducer, undefined,
createInitialReadingsState)`; `useReadingsState()` y `useReadingsDispatch()` validan el
contexto.

## 9. Hooks de reportes (`features/reports/presentation/hooks/reportHooks.ts`)

| Hook                                             | Reporte                        | Clave                                        |
| ------------------------------------------------ | ------------------------------ | -------------------------------------------- |
| `useGeneratedPlansReport(lineId, days)`          | 01 planes generados            | `reportKeys.generatedPlans(filter)`          |
| `useMostExecutedTasksReport(lineId, days)`       | 02 tareas más ejecutadas       | `reportKeys.mostExecutedTasks(filter)`       |
| `useValidatedPlansReport(lineId, days)`          | 03 planes validados            | `reportKeys.validatedPlans(filter)`          |
| `useOperatorSeverityReport(lineId, days)`        | 04 desempeño de operarios      | `reportKeys.operatorSeverity(filter)`        |
| `usePlanPerformanceReport(lineId, days)`         | 05 desempeño por plan          | `reportKeys.planPerformance(filter)`         |
| `useCriticalityReinspectionReport(lineId, days)` | 06 criticidad y reinspecciones | `reportKeys.criticalityReinspection(filter)` |

Todos usan `useReportContext(lineId, days)` (filtro memoizado con `lineIds` para técnico/operario + `enabled: Boolean(user)`); la clave de cada reporte incluye el filtro completo (`days`, `lineId?`, `lineIds?`), por lo que el alcance forma parte de la caché.

## 10. Resumen de claves de caché e invalidaciones

| Dominio   | `all`                 | Consultas                                                                                                                 | Invalidado por                                                                                    |
| --------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Dashboard | `["dashboard"]`       | `summary(role, lines, operatorId)`                                                                                        | Mutaciones de líneas, sistemas, tareas, operarios, técnicos, planes, ejecución y estado operativo |
| Líneas    | `["lines"]`           | `list()`, `detail(id)`                                                                                                    | CRUD de líneas                                                                                    |
| Sistemas  | `["systems"]`         | `list(includeCriticality)`, `detail(id)`                                                                                  | CRUD de sistemas, ingesta y estado operativo                                                      |
| Tareas    | `["tasks"]`           | `list()`, `detail(id)`                                                                                                    | CRUD de tareas                                                                                    |
| Operarios | `["operators"]`       | `list()`, `detail(id)`                                                                                                    | CRUD/baja de operarios                                                                            |
| Técnicos  | `["technicians"]`     | `list()`, `detail(id)`                                                                                                    | CRUD/baja de técnicos                                                                             |
| Turnos    | `["shifts"]`          | — (clave `all`)                                                                                                           | Mutaciones de operarios                                                                           |
| Planes    | `["plans"]`           | `list()`, `detail(id)`                                                                                                    | CRUD de planes, ejecución (intervención/cierre)                                                   |
| Ejecución | `["execution"]`       | `list(scope)`, `operatorOverview`, `planInterventions`, `supportTechnicians`, `compatReinspections`, `compatReinspection` | Mutaciones de operarios, ejecución                                                                |
| Reportes  | `["reports"]`         | una por reporte con el filtro                                                                                             | Mutaciones de tareas, ejecución                                                                   |
| Sensores  | `["sensors"]`         | `live(query, scope)`, `history(query, scope)`                                                                             | Ingesta y cambio de estado                                                                        |
| Lecturas  | `["sensor-readings"]` | `status*`, `statsSystem`, `statsLine`, `rejected`, `system`                                                               | Ingesta y cambio de estado                                                                        |

Las claves incluyen el alcance (`role`, `operatorId`, `lineIds`) en dashboard, ejecución,
sensores y reportes, lo que evita reutilizar caché de un usuario con otro rol tras un
cambio de sesión; además `clearPrivateState()` ejecuta `queryClient.clear()` al cerrar
sesión.

---

<!-- ===== Capítulo 7: services.md ===== -->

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

| Helper                                          | Verbo    | Devuelve              |
| ----------------------------------------------- | -------- | --------------------- |
| `getValidated(url, schema, auth = true)`        | GET      | `z.output<schema>`    |
| `postValidated(url, body, schema, auth = true)` | POST     | `z.output<schema>`    |
| `patchValidated(...)`                           | PATCH    | `z.output<schema>`    |
| `putValidated(...)`                             | PUT      | `z.output<schema>`    |
| `getBlob(url, auth = true)`                     | GET blob | `AxiosResponse<Blob>` |
| `deleteRequest(url, auth = true)`               | DELETE   | `void`                |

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

| Feature     | Composition                           | Servicio instanciado                                             | Casos de uso / métodos                                                                                                                                                                                                                                     |
| ----------- | ------------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| auth        | `features/auth/composition.ts`        | `AuthService(httpClient, sessionStorageTokenStorage)`            | `authUseCases.login(request)`, `logout()`                                                                                                                                                                                                                  |
| dashboard   | `features/dashboard/composition.ts`   | `DashboardService(httpClient)`                                   | `dashboardUseCases.getSummary(scope)`                                                                                                                                                                                                                      |
| lines       | `features/lines/composition.ts`       | `LineService(httpClient)`                                        | `getLines`, `getLine`, `createLine`, `updateLine`, `deleteLine`                                                                                                                                                                                            |
| systems     | `features/systems/composition.ts`     | `SystemService(httpClient)`                                      | `getSystems`, `getSystem`, `createSystem`, `updateSystem`, `deleteSystem`                                                                                                                                                                                  |
| tasks       | `features/tasks/composition.ts`       | `TaskService(httpClient)`                                        | `getTasks`, `getTask`, `createTask`, `updateTask`, `deleteTask`                                                                                                                                                                                            |
| shifts      | `features/shifts/composition.ts`      | `ShiftService(httpClient)`                                       | `getShifts`                                                                                                                                                                                                                                                |
| operators   | `features/operators/composition.ts`   | `OperatorService(httpClient)`                                    | `getOperators`, `getOperator`, `createOperator`, `updateOperator`, `deleteOperator`                                                                                                                                                                        |
| technicians | `features/technicians/composition.ts` | `TechnicianService(httpClient)`                                  | `getTechnicians`, `getTechnician`, `createTechnician`, `updateTechnician`, `deleteTechnician`                                                                                                                                                              |
| plans       | `features/plans/composition.ts`       | `PlanService(httpClient)`                                        | `getPlans`, `getPlan`, `generatePlan`, `validatePlan`, `reviewPlan`, `assignPlan`                                                                                                                                                                          |
| execution   | `features/execution/composition.ts`   | `ExecutionService(httpClient)`                                   | `listExecutionPlans`, `getOperatorOverview`, `completeExecutionPlan`, `recordIntervention`, `listPlanInterventions`, `requestInterventionReinspection`, `listCompatReinspections`, `getCompatReinspection`, `resolveReinspection`, `getSupportTechnicians` |
| sensores    | `features/sensores/composition.ts`    | `SensorService(httpClient)` + `SensorReadingService(httpClient)` | `sensorUseCases.getLiveSensors/getSensorSeries`; `sensorReadingUseCases.*`                                                                                                                                                                                 |
| reports     | `features/reports/composition.ts`     | `ReportService(httpClient)` (crea `ReportGateway`)               | `getGeneratedPlans`, `getMostExecutedTasks`, `getValidatedPlans`, `getOperatorSeverity`, `getPlanPerformance`, `getCriticalityReinspection`, `exportReportPdf`                                                                                             |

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
  (fallo → `[]`) y `GET /plans/{id}/assignments` (fallo → `null`). `PlanMapper.toDomain`.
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

| Método                                    | Endpoints                                                                                                                                                                                                                                                     | Notas                                                                                                                      |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `list(scope)`                             | operario: `GET /operators/me/plans`, `GET /plans/{id}`, `GET /plans/{id}/interventions`; otros: `GET /plans` paginado (filtra `approved`/`in_execution`/`completed`), detalle, intervenciones y asignaciones (solo admin/jefe); `GET /reinspections` paginado | Adjunta todas las reinspecciones a cada plan por `id_plan`.                                                                |
| `completePlan(planId)`                    | `POST /plans/{id}/complete`, luego intervenciones, asignaciones y reinspecciones del plan                                                                                                                                                                     | Devuelve el plan completado mapeado.                                                                                       |
| `recordIntervention`                      | `POST /plans/{planId}/interventions` `{ id_task, result, observations }`                                                                                                                                                                                      | `result` mapeado con `resultToBackend`.                                                                                    |
| `listPlanInterventions(scope, planId)`    | `GET /plans/{id}` + `/interventions`                                                                                                                                                                                                                          | Enriquece con referencia de plan.                                                                                          |
| `requestInterventionReinspection`         | `POST /interventions/{id}/reinspections` `{ reason, id_additional_technician? }`                                                                                                                                                                              | Respuesta mapeada sin `planRef`.                                                                                           |
| `listCompatReinspections(scope, filters)` | `GET /reinspections?status=&id_plan=` paginado + mapa de referencias de plan                                                                                                                                                                                  | Solo estados `pendiente`→`pending` y `atendida`→`attended` (se eliminó `cerrada`); `pendiente` es el único estado abierto. |
| `getCompatReinspection(scope, id)`        | `GET /reinspections/{id}` + referencias de plan                                                                                                                                                                                                               |                                                                                                                            |
| `resolveCompatReinspection`               | `POST /reinspections/{id}/resolve` `{ manual_result }`                                                                                                                                                                                                        |                                                                                                                            |
| `getOperatorPlans` / `getOperatorLines`   | `GET /operators/me/plans`, `GET /operators/me/lines`                                                                                                                                                                                                          |                                                                                                                            |
| `getSupportTechnicians(scope, planId)`    | `GET /plans/{id}`                                                                                                                                                                                                                                             | Candidatos = creadores de tareas + validadores del plan.                                                                   |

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

| Método                                      | Endpoint                                                                       | Respuesta mapeada                            |
| ------------------------------------------- | ------------------------------------------------------------------------------ | -------------------------------------------- |
| `listSystemReadings(id, query)`             | `GET /equipment/{id}/readings?sensor_type&date_from&date_to&limit&offset`      | `SystemReadingsPage` (fechas `Date`)         |
| `listRejectedReadings(id, query)`           | `GET /equipment/{id}/readings/rejected?limit&offset`                           | `RejectedReadingsPage`                       |
| `getSystemReadingStats(id, query)`          | `GET /equipment/{id}/readings/stats?sensor_type&date_from&date_to&granularity` | `ReadingStatsRow[]`                          |
| `getLineReadingStats(id, query)`            | `GET /lines/{id}/readings/stats?...`                                           | `ReadingStatsRow[]`                          |
| `getSystemOperationalStatus(id)`            | `GET /equipment/{id}/status`                                                   | `SystemOperationalStatus` (incluye `source`) |
| `updateSystemOperationalStatus(id, status)` | `PUT /equipment/{id}/status` `{ operational_status }` y luego `GET .../status` | `SystemOperationalStatus`                    |
| `listLineSystemStatus(lineId)`              | `GET /lines/{id}/equipment-status`                                             | `SystemOperationalStatus[]`                  |
| `ingestReadings(id, readings)`              | `POST /equipment/{id}/readings` `{ readings }`                                 | `{ accepted, duplicates, rejected }`         |

### 3.12 Servicios de reportes

**`ReportService`** (`features/reports/infrastructure/services/ReportService.ts`) es una
fachada que crea un `ReportGateway` y delega cada reporte en su módulo:

| Método                               | Módulo                                                                    | Estrategia de cálculo                                                                                                                                                                                                                                                |
| ------------------------------------ | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `getReportPdf(options)`              | `ReportGateway.getReportPdf`                                              | `GET /reports/{kind}?format=pdf` (+ `id_line`/`id_plan`/`id_technician`/`only_final`/`limit`/`sort_by`/`order`); nombre desde `Content-Disposition` o `reporte-{slug}.pdf`.                                                                                          |
| `getGeneratedPlans(filter)`          | `reports/generatedPlansReport.ts`                                         | `resolveLines(lineId, filter.lineIds)` + `line-plans` por línea visible + `lines-comparison` (equilibrio y sistemas); filtra por fecha de creación en cliente.                                                                                                       |
| `getMostExecutedTasks(filter)`       | `reports/executedTasksReport.ts`                                          | con acceso a `/plans`: planes finales + detalles + intervenciones (100 tareas por línea, corte por días); si `loadAllPlanSummaries` falla (operario): `top-tasks` JSON por línea visible (`limit: 100`).                                                             |
| `getValidatedPlans(filter)`          | `reports/validatedPlansReport.ts`                                         | planes accesibles (`GET /plans` o `GET /operators/me/plans` si falla) + detalle de cada uno; deriva filas de `validations`; sin `/users?occupation=technician` ni `validated-plans` JSON; devuelve vacío si no hay líneas visibles.                                  |
| `getOperatorSeverity(filter)`        | `reports/operatorSeverityReport.ts`                                       | con acceso a `/plans`: planes finales + intervenciones + asignaciones; si falla: `loadOperatorPlanSummaries()` + `operator-performance` JSON por plan.                                                                                                               |
| `getPlanPerformance(filter)`         | `reports/planPerformanceReport.ts`                                        | `lines-comparison` (líneas visibles) + detalle de cada plan (si falla el detalle, totales por sistema sin desglose); tarjetas por plan y filas plan-sistema.                                                                                                         |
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

| Reporte (`kind`)            | Peticiones PDF                                                           |
| --------------------------- | ------------------------------------------------------------------------ |
| `generated-plans`           | una `line-plans` por línea visible (`id_line` + orden)                   |
| `most-executed-tasks`       | una `top-tasks` por línea (`limit=100` + orden)                          |
| `validated-plans`           | una `validated-plans` por `reviewerId` único de las filas filtradas      |
| `operator-performance`      | una `operator-performance` por `planId` único de `report.rows`           |
| `plan-performance`          | una `lines-comparison` (`id_line?` + orden)                              |
| `criticality-reinspections` | `criticality-performance`, `top-non-compliance`, `reinspection-vs-shift` |

La traducción de orden visible a `sort_by`/`order` se hace con `pdfSortParams` y mapas por
reporte; las claves no mapeadas no ordenan.

## 4. Mappers y transformación de datos

| Mapper                                   | Archivo                                                             | Transformaciones clave                                                                                                                                                                                                                                                |
| ---------------------------------------- | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `loginMapper`                            | `features/auth/infrastructure/mappers/loginMapper.ts`               | `occupation` API → `role` UI (`administrator`→`admin`, `plant_manager`→`boss`); ids numéricos → string; `id_technician`/`id_operator` → `technicianId`/`operatorId`; adjunta `lineIds`, `generateLineIds`, `validateLineIds`.                                         |
| `DashboardMapper`                        | `features/dashboard/infrastructure/mappers/DashboardMapper.ts`      | Agrega planes/líneas/intervenciones/reinspecciones; mapea estados (`generated`→`borrador`, …), estados de equipo (`under_maintenance`/`faulty`→`in-risk`), resultados; calcula porcentajes, actividad de 7 días, alertas, planes prioritarios y resumen por línea.    |
| `LineMapper`                             | `features/lines/infrastructure/mappers/LineAPI.ts`                  | `production_process`→`process`; estados de equipo; cuenta equipos y en riesgo; añade `activePlans`/`compliance` calculados.                                                                                                                                           |
| `SystemMapper`                           | `features/systems/infrastructure/mappers/SystemAPI.ts`              | `line_ids` → `lineIds`/`lineNames`; `lineId`/`lineName` = primera línea o “Sin línea asignada”; estado; `statusUpdatedAt` a `Date`.                                                                                                                                   |
| `TaskMapper`                             | `features/tasks/infrastructure/mappers/TaskMapper.ts`               | Tarea API → `Task`; `title=null`, `duration=null`, `createdAt=null`; resuelve línea por equipo; añade `usageCount`/`timesExecuted`.                                                                                                                                   |
| `OperatorMapper`                         | `features/operators/infrastructure/mappers/OperatorAPI.ts`          | Usuario operario + líneas + métricas → `Operator`; turno a etiqueta (`Mañana`/`Tarde`/`Noche`).                                                                                                                                                                       |
| `TechnicianMapper`                       | `features/technicians/infrastructure/mappers/TechnicianAPI.ts`      | Usuario + autorizaciones + líneas + métricas → `Technician`; construye `authorizations` por línea (`lineId`, `lineName`, `canGenerate`, `canValidate`) y mantiene `canGenerate`/`canValidate` agregados = `every` sobre autorizaciones (o `true` sin autorizaciones). |
| `PlanMapper`                             | `features/plans/infrastructure/mappers/PlanMapper.ts`               | Detalle + intervenciones + asignaciones → `Plan`; estado derivado `asignado`; `progress`; última intervención por tarea; `systemCoverage` porcentual; ordena revisiones/validaciones.                                                                                 |
| `ExecutionMapper`                        | `features/execution/infrastructure/mappers/ExecutionMapper.ts`      | Planes, intervenciones y reinspecciones API → entidades de ejecución; estado normalizado (`asignado`/`en-ejecucion`/`completado`); resultados; candidatos a técnicos de apoyo.                                                                                        |
| `ShiftMapper` (`ShiftAPI.ts`)            | `features/shifts/infrastructure/mappers/ShiftAPI.ts`                | Agrupa operarios por turno; promedio de cumplimiento; unión de planes activos; reinspecciones y líneas.                                                                                                                                                               |
| `SensorReadingService` (mappers locales) | `features/sensores/infrastructure/services/sensorReadingService.ts` | DTO → dominio (`mapReading`, `mapStats`, `mapStatus`, `mapRejected`); fechas a `Date`.                                                                                                                                                                                |
| `SensorService`                          | `features/sensores/infrastructure/services/sensorService.ts`        | Construye `SensorSeries`/`LiveSensorSnapshot` con referencias de sistema/línea y umbrales.                                                                                                                                                                            |
| `reportUtils` + módulos de reportes      | `features/reports/infrastructure/reports/*`                         | Normalización de filas genéricas, estados, criticidades, turnos, fechas y códigos de plan; cálculo de métricas y cortes por periodo.                                                                                                                                  |

## 5. Servicios del backend (resumen operativo)

Los servicios del backend viven en `apps/backend/app/services/` y son la autoridad de
negocio:

| Servicio                                                                      | Responsabilidad                                                                                                                                                                                                                                                                         | Consumido por endpoints                                                                                     |
| ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `auth`, `users`, `authorization_policy`, `line_authorizations`                | Login JWT, hash bcrypt+SHA-256, usuarios y perfiles, baja lógica, autorización por línea (`can_generate`/`can_validate`).                                                                                                                                                               | `/auth/*`, `/users/*`, `/lines/{id}/authorizations`, `/technicians/*/authorizations`                        |
| `lines`, `line_assignments`, `equipment_status`, `status_cache`               | CRUD de líneas y equipos, asociación equipo-línea, asignación operario-línea, estado operativo con caché Redis (`equipment:status:{id}`, TTL 300 s, tolerante a fallos).                                                                                                                | `/lines*`, `/equipment*`, `/operators/*/lines`                                                              |
| `tasks`                                                                       | CRUD de tareas con detección de duplicados por texto normalizado (409 con id existente).                                                                                                                                                                                                | `/tasks*`, `/lines/{id}/tasks`                                                                              |
| `plan_generation`, `plan_balance`, `plan_states`, `plans`, `plan_assignments` | Generación determinista de planes con estrategias `proximity`/`most_critical`, validación de porcentajes y cobertura, transiciones de estado, validación/revisión, asignación de operarios con control de doble asignación.                                                             | `/plans*`                                                                                                   |
| `plan_execution`, `reinspections`                                             | Intervenciones (primera pasa a `in_execution`), cierre explícito, solicitud y resolución de reinspecciones.                                                                                                                                                                             | `/plans/{id}/interventions`, `/plans/{id}/complete`, `/interventions/{id}/reinspections`, `/reinspections*` |
| `sensors`, `sensor_validation`                                                | Ingesta y consulta de lecturas en MongoDB (time-series), validación por lectura (rangos, fechas, duplicados), estadísticas y lecturas rechazadas.                                                                                                                                       | `/equipment/{id}/readings*`, `/lines/{id}/readings/stats`                                                   |
| `reports`, `report_pdf`                                                       | Ocho consultas de reportes (`line-plans`, `top-tasks`, `validated-plans`, `operator-performance`, `lines-comparison`, `criticality-performance`, `top-non-compliance`, `reinspection-vs-shift`) con visibilidad por rol, ordenamiento (`sort_by`/`order`) y render PDF con `reportlab`. | `/reports/*`                                                                                                |

El detalle de reglas, endpoints y estado de cada fase está integrado en
[`functional-modules.md`](./functional-modules.md) y [`api-integration.md`](./api-integration.md).

---

<!-- ===== Capítulo 8: state-management.md ===== -->

# Gestión de estado

El frontend combina cinco mecanismos de estado, cada uno con un propósito acotado:

| Tipo de estado                  | Herramienta                            | Ejemplos                                                     |
| ------------------------------- | -------------------------------------- | ------------------------------------------------------------ |
| Estado remoto / caché           | TanStack Query v5                      | planes, líneas, equipos, sensores, reportes, panel           |
| Estado global de cliente        | Zustand v5                             | sesión, toasts, UI del shell                                 |
| Estado local de página compleja | React Context + `useReducer`           | ejecución y lecturas de sensores                             |
| Estado en la URL                | Search params de TanStack Router + Zod | filtros de `/plans`, `/sensors`, plan activo en `/execution` |
| Store externo mínimo            | `useSyncExternalStore`                 | histórico en vivo de la gráfica de sensores                  |
| Estado local de componente      | `useState`                             | filtros de texto, modales, formularios                       |

## 1. TanStack Query (estado del servidor)

### 1.1 Configuración global (`src/app/queryClient.ts`)

```ts
queries: {
  staleTime: 30_000,          // 30 s
  gcTime: 5 * 60_000,         // 5 min
  retry: 1,
  refetchOnWindowFocus: false,
}
mutations: { retry: 0 }
```

`main.tsx` monta `<QueryClientProvider client={queryClient}>`; `clearPrivateState()`
llama a `queryClient.clear()` al cerrar sesión o expirar. En pruebas se usa
`createTestQueryClient()` (`retry: false`, `gcTime: Infinity`, `staleTime: 0`).

### 1.2 Claves de caché (`src/shared/query/queryKeys.ts`)

Cada dominio expone `all` (prefijo de invalidación) y funciones con parámetros:

| Dominio   | Claves                                                                                                                                                                                                                |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dashboard | `all: ["dashboard"]`; `summary(role, lines, operatorId?)`                                                                                                                                                             |
| Líneas    | `all: ["lines"]`; `list()`; `detail(id)`                                                                                                                                                                              |
| Sistemas  | `all: ["systems"]`; `list(includeCriticality)`; `detail(id)`                                                                                                                                                          |
| Tareas    | `all: ["tasks"]`; `list()`; `detail(id)`                                                                                                                                                                              |
| Operarios | `all: ["operators"]`; `list()`; `detail(id)`                                                                                                                                                                          |
| Técnicos  | `all: ["technicians"]`; `list()`; `detail(id)`                                                                                                                                                                        |
| Turnos    | `all: ["shifts"]`                                                                                                                                                                                                     |
| Planes    | `all: ["plans"]`; `list()`; `detail(id)`                                                                                                                                                                              |
| Ejecución | `all: ["execution"]`; `list(scope)`; `operatorOverview(operatorId?)`; `planInterventions(planId, scope)`; `supportTechnicians(planId, scope)`; `compatReinspections(filters, scope)`; `compatReinspection(id, scope)` |
| Reportes  | `all: ["reports"]`; una función por reporte con el filtro completo `{ lineId?, lineIds?, days }` (`lineIds` lo añade `useReportContext` para técnico/operario)                                                        |
| Sensores  | `all: ["sensors"]`; `live(query, scope)`; `history(query, scope)`                                                                                                                                                     |
| Lecturas  | `all: ["sensor-readings"]`; `statusAll`, `statusSystem(id)`, `statusLine(id)`, `statsSystem(id, query)`, `statsLine(id, query)`, `rejected(id, query)`, `system(id, query)`                                           |

`ExecutionKeyScope` (`role`, `operatorId`, `lineIds`) se incluye en las claves de
ejecución, sensores y reportes para aislar la caché entre usuarios/roles y alcances de
línea.

### 1.3 Invalidaciones tras mutaciones

| Mutación                             | Invalida                                                                                 |
| ------------------------------------ | ---------------------------------------------------------------------------------------- |
| CRUD líneas                          | `lineKeys.all`, `dashboardKeys.all`                                                      |
| CRUD sistemas                        | `systemKeys.all`, `dashboardKeys.all`                                                    |
| CRUD tareas                          | `taskKeys.all`, `dashboardKeys.all`, `reportKeys.all`                                    |
| CRUD/baja operarios                  | `operatorKeys.all`, `shiftKeys.all`, `executionKeys.all`, `dashboardKeys.all`            |
| CRUD/baja técnicos                   | `technicianKeys.all`, `dashboardKeys.all`                                                |
| Generar/validar/revisar/asignar plan | `setQueryData(planKeys.detail(id), plan)` + invalida `planKeys.all`, `dashboardKeys.all` |
| Cerrar plan                          | `executionKeys.all`, `planKeys.all`, `reportKeys.all`                                    |
| Registrar intervención               | `executionKeys.all`, `planKeys.all`, `reportKeys.all`                                    |
| Solicitar/resolver reinspección      | `executionKeys.all`, `reportKeys.all`                                                    |
| Ingesta de lecturas                  | `sensorReadingKeys.all`, `sensorKeys.all`, `systemKeys.all`                              |
| Cambiar estado operativo             | `sensorReadingKeys.statusAll`, `systemKeys.all`, `sensorKeys.all`, `dashboardKeys.all`   |

`createCrudHooks` (`shared/query/createCrudHooks.ts`) implementa el patrón para los cinco
catálogos; `invalidateKeys(queryClient, keys)` ejecuta
`queryClient.invalidateQueries({ queryKey })` en bloque (sin `await`).

### 1.4 Refresco automático

| Consulta                             | `refetchInterval` | `staleTime` | Notas                                                   |
| ------------------------------------ | ----------------- | ----------- | ------------------------------------------------------- |
| `useLiveSensors`                     | 1000 ms           | 0           | sin refresco en segundo plano, `retry: 1`               |
| `useSensorSeries`                    | 30 000 ms         | 15 000 ms   | histórico                                               |
| `useSystemReadings` con `live: true` | 1000 ms           | defecto     | lecturas crudas en vivo                                 |
| `useDashboardSummary`, resto         | sin intervalo     | 30 s global | se refrescan al invalidar o enfocar según configuración |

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

---

<!-- ===== Capítulo 9: api-integration.md ===== -->

# Integración con la API (frontend ↔ backend)

Este documento describe el contrato HTTP real que consume el frontend, cómo se construye
cada petición, cómo se procesan respuestas y errores, y qué endpoints del backend existen
sin uso en la interfaz.

## 1. Contrato general

| Aspecto                               | Implementación                                                                                                                                                                                                |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| URL base                              | `VITE_API_URL` (por defecto `http://localhost:8000`), validada en `shared/config/env.ts`.                                                                                                                     |
| Formato                               | JSON (`Content-Type: application/json`) salvo descarga de PDF (`responseType: "blob"`).                                                                                                                       |
| Autenticación                         | `Authorization: Bearer <access_token>` en todas las peticiones salvo `POST /auth/login` (que se envía con `auth = false`).                                                                                    |
| Respuesta de error                    | `{"detail": "..."}` (cadena) o `{"detail": [{"msg": "...", ...}]}` (validación FastAPI); `httpClient` también acepta `message`.                                                                               |
| Códigos de error de dominio (backend) | 401 `AuthenticationError`, 403 `PermissionDeniedError`, 404 `NotFoundError`, 409 `ConflictError`, 422 `BusinessRuleError`/validación.                                                                         |
| CORS                                  | Backend `CORSMiddleware` con `allow_origins=settings.cors_origins_list` (`CORS_ORIGINS`, por defecto `http://localhost:3000,http://localhost:5173`), `allow_credentials=True`, todos los métodos y cabeceras. |
| Documento de contrato                 | `/openapi.json` y Swagger `/docs` del backend (`docs/decisiones-backend.md`: el contrato es `/openapi.json`; los cambios que rompen endpoints publicados se avisan).                                          |
| Paginación                            | Respuestas `Page[T]`: `{ items, total, limit, offset }`. El frontend suele pedir `limit=200` y, en ejecución/reportes, pagina con `limit=200&offset=…` hasta `total` (máximo 50 páginas).                     |

### 1.1 Traducción de errores en `HttpClient`

```mermaid
flowchart TD
    A[Petición Axios] -->|2xx| B[AxiosResponse data]
    A -->|error Axios| C{¿auth y status 401?}
    C -->|sí| D[tokenStorage.clearTokens<br/>onSessionExpired / evento<br/>throw SessionExpiredError]
    C -->|no| E{¿code ECONNABORTED/ETIMEDOUT?}
    E -->|sí| F[throw TimeoutError]
    E -->|no| G{¿sin response?}
    G -->|sí| H[throw NetworkError]
    G -->|no| I[parseErrorBody si Blob<br/>extraer detail/message<br/>throw ApiError status/message]
```

### 1.2 Validación y transformación

1. `BaseHttpService.getValidated/postValidated/...` llama a `validateSchema(schema, data)`.
2. Si Zod falla, lanza `ValidationError` con el primer `issue.message` y `details = issues`.
3. El servicio mapea el objeto validado (snake_case) al modelo de dominio (camelCase) con
   su mapper y lo devuelve al caso de uso/hook.

## 2. Endpoints consumidos por el frontend

La columna **Consumidor** indica el servicio/módulo que realiza la llamada. Todos los
endpoints existen en el backend (`apps/backend/app/api/*.py`).

### 2.1 Autenticación y autorizaciones

| Método y ruta                        | Consumidor                                                                                                                                                                                                                               | Uso en el frontend                                                                                                                                                             |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `POST /auth/login`                   | `AuthService.login`                                                                                                                                                                                                                      | Login (sin Bearer). Espera `{ access_token, token_type, expires_in }`.                                                                                                         |
| `GET /auth/me`                       | `AuthService.login`                                                                                                                                                                                                                      | Perfil del usuario autenticado (`id_user`, `name`, `email`, `occupation`, `is_active`, `id_technician`, `specialty`, `id_operator`, `age`, `shift`, `id_manager`, `id_admin`). |
| `GET /technicians/me/authorizations` | `AuthService.loadLineAccess` (técnico), `DashboardService.loadTotalTasks`, `TaskService.loadAuthorizedLineIds`                                                                                                                           | Líneas autorizadas y permisos `can_generate`/`can_validate`.                                                                                                                   |
| `GET /operators/me/lines`            | `AuthService.loadLineAccess` (operario), `ExecutionService.getOperatorLines`                                                                                                                                                             | Líneas asignadas al operario.                                                                                                                                                  |
| `GET /lines?limit=200`               | `AuthService.loadLineAccess` (jefe/admin), `DashboardService`, `LineService`, `SystemService`, `TaskService`, `ShiftService`, `OperatorService`, `TechnicianService`, `SensorService`, `ReportGateway`, filtros de reportes (`useLines`) | Listado de líneas con equipos.                                                                                                                                                 |

### 2.2 Panel (`DashboardService`)

| Método y ruta                               | Uso                                                             |
| ------------------------------------------- | --------------------------------------------------------------- |
| `GET /plans?limit=200`                      | Planes visibles para admin/jefe/técnico.                        |
| `GET /operators/me/plans`                   | Planes asignados agrupados por línea (operario).                |
| `GET /lines?limit=200`                      | Líneas y equipos para alertas y resumen.                        |
| `GET /reinspections?status=pending&limit=1` | Total de reinspecciones pendientes (`total`).                   |
| `GET /lines/{id}/tasks?limit=1`             | Total de tareas por línea para el KPI de catálogo.              |
| `GET /plans/{id}/interventions`             | Intervenciones de hasta 30 planes recientes en estados finales. |

> `DashboardService` filtra las líneas del panel a `scope.lineIds` para roles distintos de
> admin/jefe (técnico: líneas autorizadas; operario: líneas asignadas), en lugar de mostrar
> todas con métricas vacías. `DashboardService` también filtra los equipos en riesgo a las
> líneas visibles.

### 2.3 Líneas (`LineService`)

| Método y ruta                                               | Uso                                                 |
| ----------------------------------------------------------- | --------------------------------------------------- |
| `GET /lines?limit=200`, `GET /lines/{id}`                   | Listado y detalle.                                  |
| `POST /lines`, `PATCH /lines/{id}`, `DELETE /lines/{id}`    | Alta, edición y borrado (admin).                    |
| `GET /plans?limit=200` (o `GET /operators/me/plans` si 403) | Cálculo de planes activos y cumplimiento por línea. |
| `GET /plans/{id}/interventions`                             | Cumplimiento por línea.                             |

### 2.4 Sistemas / equipos (`SystemService`)

| Método y ruta                                                                  | Uso                                                                      |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------ |
| `GET /equipment?limit=200`, `GET /equipment/{id}`                              | Listado y detalle de equipos (`line_ids`, estado operativo).             |
| `POST /equipment`, `PATCH /equipment/{id}`, `DELETE /equipment/{id}`           | CRUD (admin).                                                            |
| `PUT /lines/{lineId}/equipment/{id}` y `DELETE /lines/{lineId}/equipment/{id}` | Asociar/quitar equipos de líneas al crear/editar.                        |
| `GET /equipment/{id}/readings?limit=300`                                       | Últimas lecturas para calcular criticidad (roles con acceso a lecturas). |

### 2.5 Tareas (`TaskService`)

| Método y ruta                                                              | Uso                                                                  |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `GET /lines?limit=200`                                                     | Líneas visibles para localizar tareas de sus equipos.                |
| `GET /lines/{id}/tasks?limit=200`                                          | Tareas de los equipos de cada línea (fuente principal del catálogo). |
| `GET /tasks/{id}`                                                          | Detalle de tarea.                                                    |
| `POST /tasks`, `PATCH /tasks/{id}`, `DELETE /tasks/{id}`                   | CRUD (técnico dueño de la tarea; backend impone propiedad).          |
| `GET /plans?limit=200`, `GET /plans/{id}`, `GET /plans/{id}/interventions` | Métricas de uso en planes y ejecuciones por tarea.                   |

> `GET /tasks` (tareas propias del técnico) **no se usa** en el frontend.

### 2.6 Operarios (`OperatorService`)

| Método y ruta                                                                                             | Uso                                                                                      |
| --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `GET /users?occupation=operator&limit=200`                                                                | Listado de usuarios operarios (admin); `PATCH /users/{id_user}` para editar/baja lógica. |
| `POST /users`                                                                                             | Alta de operario (`occupation: "operator"`, `age`, `shift`).                             |
| `GET /lines?limit=200`, `GET /lines/{id}/operators`                                                       | Listado alternativo para el jefe (sin acceso a `/users`).                                |
| `GET /operators/{id}/lines`                                                                               | Líneas asignadas de cada operario.                                                       |
| `PUT /lines/{lineId}/operators/{id_operator}`, `DELETE /lines/{lineId}/operators/{id_operator}`           | Asignación/sincronización de líneas del operario.                                        |
| `GET /plans?limit=200`, `GET /plans/{id}/assignments`, `GET /plans/{id}`, `GET /plans/{id}/interventions` | Planes activos y cumplimiento.                                                           |
| `GET /reinspections?limit=200`                                                                            | Conteo de reinspecciones por operario.                                                   |

### 2.7 Técnicos (`TechnicianService`)

| Método y ruta                                                                                                                                         | Uso                                                                                                                                                                                                                                                                      |
| ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET /users?occupation=technician&limit=200`, `POST /users`, `PATCH /users/{id_user}`                                                                 | Listado, alta, edición y baja lógica de técnicos.                                                                                                                                                                                                                        |
| `GET /technicians/{id}/authorizations`, `PUT /lines/{lineId}/authorizations/{id_technician}`, `DELETE /lines/{lineId}/authorizations/{id_technician}` | Gestión de autorizaciones por línea (`can_generate`, `can_validate`). El alta/edición envía `authorizations` por línea (permisos independientes) y `syncAuthorizationEntries` solo hace `PUT`/`DELETE` en las líneas cuyo par de permisos cambia o que se añaden/quitan. |
| `GET /plans?limit=200`                                                                                                                                | Planes activos creados por cada técnico.                                                                                                                                                                                                                                 |
| `GET /lines/{id}/tasks?limit=200`                                                                                                                     | Tareas creadas por cada técnico.                                                                                                                                                                                                                                         |

### 2.8 Turnos (`ShiftService`)

| Método y ruta                                                                                             | Uso                                                                     |
| --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `GET /lines?limit=200`, `GET /lines/{id}/operators`                                                       | Operarios por línea con su turno.                                       |
| `GET /users?occupation=operator&limit=200`                                                                | Operarios adicionales (solo admin; el resto recibe `[]` al fallar 403). |
| `GET /plans?limit=200`, `GET /plans/{id}`, `GET /plans/{id}/interventions`, `GET /plans/{id}/assignments` | Métricas por plan.                                                      |
| `GET /reinspections?limit=200&offset=…`                                                                   | Reinspecciones por operario (paginado).                                 |

> No existe `/shifts` en el backend; el turno es `operator.shift`.

### 2.9 Planes (`PlanService`)

| Método y ruta                             | Uso                                                                                                                                                                                                                     |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /plans?limit=200`, `GET /plans/{id}` | Listado y detalle.                                                                                                                                                                                                      |
| `GET /plans/{id}/interventions`           | Avance y resultado por tarea (si 403/error → `[]`).                                                                                                                                                                     |
| `GET /plans/{id}/assignments`             | Operarios asignados (si 403/error → `null`; técnico/operario no tienen permiso).                                                                                                                                        |
| `POST /plans/generate`                    | Generación (`id_line`, `criticality_level`, `preventive_percentage`, `corrective_percentage`, `predictive_percentage`, `system_coverage`, `total_task_count`, opcionales `id_origin_revision`, `task_ids`, `strategy`). |
| `POST /plans/{id}/validate`               | `{ observations }`.                                                                                                                                                                                                     |
| `POST /plans/{id}/review`                 | `{ decision: "approve" \| "request_new_plan", observations, new_generation_criteria }`.                                                                                                                                 |
| `POST /plans/{id}/assignments`            | `{ id_operator, assignment_date }` (una petición por operario seleccionado).                                                                                                                                            |

### 2.10 Ejecución y reinspecciones (`ExecutionService`)

| Método y ruta                                                                                              | Uso                                                                           |
| ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `GET /operators/me/plans`                                                                                  | Planes del operario por línea.                                                |
| `GET /plans` (paginado), `GET /plans/{id}`, `GET /plans/{id}/interventions`, `GET /plans/{id}/assignments` | Vista general de ejecución (estados `approved`, `in_execution`, `completed`). |
| `POST /plans/{id}/complete`                                                                                | Cierre explícito del plan (`in_execution`).                                   |
| `POST /plans/{id}/interventions`                                                                           | Registro de intervención `{ id_task, result, observations }`.                 |
| `POST /interventions/{id}/reinspections`                                                                   | Solicitud de reinspección `{ reason, id_additional_technician? }`.            |
| `GET /reinspections` (paginado; filtros `status`, `id_plan`)                                               | Bandeja de reinspecciones y adjunto a planes.                                 |
| `GET /reinspections/{id}`                                                                                  | Detalle.                                                                      |
| `POST /reinspections/{id}/resolve`                                                                         | `{ manual_result: "confirmed" \| "corrected" \| "discarded" }`.               |

### 2.11 Sensores y lecturas (`SensorService`, `SensorReadingService`)

| Método y ruta                                                             | Uso                                                                                                                                                                     |
| ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /equipment?limit=200`, `GET /lines?limit=200`                        | Referencias de sistemas/líneas para series históricas.                                                                                                                  |
| `GET /equipment/{id}/readings?sensor_type&date_from&limit`                | Series históricas (1000 por sistema) y lectura en vivo (100 últimas).                                                                                                   |
| `GET /equipment/{id}/readings?sensor_type&date_from&date_to&limit&offset` | Tabla de lecturas crudas.                                                                                                                                               |
| `GET /equipment/{id}/readings/rejected?limit&offset`                      | Lecturas rechazadas.                                                                                                                                                    |
| `GET /equipment/{id}/readings/stats?...&granularity`                      | Estadísticas del sistema.                                                                                                                                               |
| `GET /lines/{id}/readings/stats?...&granularity`                          | Estadísticas de la línea.                                                                                                                                               |
| `GET /equipment/{id}/status`                                              | Estado operativo vigente (Redis/PostgreSQL, campo `source`).                                                                                                            |
| `PUT /equipment/{id}/status` `{ operational_status }`                     | Cambio de estado (técnico/admin); a continuación `GET` para leer la respuesta con `source`.                                                                             |
| `GET /lines/{id}/equipment-status`                                        | Estado de todos los equipos de la línea.                                                                                                                                |
| `POST /equipment/{id}/readings` `{ readings }`                            | Ingesta manual por lotes y **simulación opt-in** (`useSensorAutoSimulation(true)` solo mientras el botón “Simular lecturas” está activo; por defecto no se envía nada). |

> El filtro por línea de `SensorService.getHistory` y de `useReadingsWorkspace`
> (`lineSystems`) usa todos los `lineIds` del equipo (coincide también con `lineId`
> primario); antes solo usaba la primera línea y ocultaba equipos multi-línea en sus líneas
> secundarias.

### 2.12 Reportes (`ReportGateway`)

| Método y ruta                                                                                                                                                                                    | Uso en frontend                                                                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /reports/line-plans?id_line&format=json`                                                                                                                                                    | Reporte 01 (por línea) — JSON.                                                                                                                                       |
| `GET /reports/lines-comparison?id_line&format=json`                                                                                                                                              | Reportes 01 (equilibrio/sistemas) y 05 (acotado a líneas visibles) — JSON.                                                                                           |
| `GET /reports/top-tasks?id_line&limit=100&format=json`                                                                                                                                           | Reporte 02 — respaldo para roles sin `GET /plans` (operario, 403): una petición por línea visible.                                                                   |
| `GET /reports/operator-performance?id_plan&format=json`                                                                                                                                          | Reporte 04 — respaldo para roles sin `GET /plans` (operario): una petición por plan de `GET /operators/me/plans`.                                                    |
| `GET /reports/criticality-performance`, `top-non-compliance`, `reinspection-vs-shift` con `format=json`                                                                                          | Reporte 06 — para técnico y operario (`filter.lineIds` presente); admin/jefe siguen calculando desde planes/intervenciones para conservar el desglose completo.      |
| `GET /reports/line-plans`, `top-tasks`, `validated-plans`, `operator-performance`, `lines-comparison`, `criticality-performance`, `top-non-compliance`, `reinspection-vs-shift` con `format=pdf` | Exportación PDF (siempre con `format=pdf`, `id_line`/`id_plan`/`id_technician`/`only_final`/`limit`/`sort_by`/`order` según estrategia).                             |
| `GET /plans` (paginado), `GET /plans/{id}`, `GET /plans/{id}/interventions`, `GET /plans/{id}/assignments`                                                                                       | Cálculo en cliente de reportes 02, 04 y 06 para admin/jefe y enriquecimiento de 01/03/05. `GET /plans` es solo técnico/jefe/admin.                                   |
| `GET /operators/me/plans`                                                                                                                                                                        | Planes asignados del operario: respaldo de los reportes 03 (validaciones de sus planes) y 04, y fuente de planes para el reporte 05 cuando no puede leer el detalle. |
| `GET /lines/{id}/operators`, `GET /users?occupation=operator` (turnos, solo admin), `GET /reinspections` (paginado)                                                                              | Enriquecimiento del reporte 06 en el cálculo de admin/jefe.                                                                                                          |

> **Estado tras la alineación:** los JSON `line-plans`, `lines-comparison`, `top-tasks`,
> `operator-performance`, `criticality-performance`, `top-non-compliance` y
> `reinspection-vs-shift` se consumen según el rol (ver tabla). El reporte 03 **ya no usa**
> `GET /reports/validated-plans` en JSON ni `GET /users?occupation=technician`: deriva las
> filas de `validations` del detalle de cada plan accesible (`GET /plans` o
> `GET /operators/me/plans`). `validated-plans` sigue usándose solo para el PDF.
> `ReportGateway.resolveLines(lineId, allowedLineIds?)` acota las líneas a las permitidas
> para el rol (`filter.lineIds`) y devuelve `[]` si la línea pedida no está permitida, sin
> llamar a endpoints que responderían 403. `loadTechnicians` se eliminó del gateway.

## 3. Endpoints del backend sin uso en el frontend

| Endpoint                                                                           | Motivo / observación                                                                                 |
| ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `POST /auth/change-password`                                                       | No hay pantalla de cambio de contraseña.                                                             |
| `GET /users`, `GET /users/{id}` (otros roles), gestión de jefes/administradores    | La UI solo gestiona técnicos y operarios; el backend soporta todos los roles.                        |
| `GET /tasks`                                                                       | El catálogo usa `/lines/{id}/tasks`; `GET /tasks` devuelve solo las tareas propias del técnico.      |
| `GET /plans` con filtros `id_line`, `status`, `id_creator_technician` y paginación | La UI pide `limit=200` y filtra en cliente.                                                          |
| `DELETE /plans/{id}/assignments/{id_operator}/{fecha}`                             | No hay acción de desasignar en la UI.                                                                |
| `GET /lines/{id}/authorizations`, `GET /technicians/me/authorizations`             | El primero no se usa; el segundo sí se usa en auth/dashboard/tasks.                                  |
| `GET /health`, `GET /health/ready`                                                 | No consumidos por la SPA.                                                                            |
| `GET /reports/validated-plans?id_technician=&format=json`                          | Sustituido por la lectura de `validations` del detalle de cada plan; el endpoint solo se usa en PDF. |
| `GET /equipment/{id}/readings` (crudas/estadísticas) por el operario               | No aplica: el backend le deniega `_can_analyze`; la UI solo le muestra estado operativo.             |
| Migración `POST/PUT` no expuestos                                                  | —                                                                                                    |

## 4. Inventario completo de endpoints del backend (referencia)

Resumen integrado de `docs/*.md` y `apps/backend/app/api/*.py`. **Quién** usa los códigos
de rol del backend: `admin`, `jefe` (`plant_manager`), `técnico` (`technician`),
`operario` (`operator`).

### 4.1 Salud

`GET /health`, `GET /health/ready`.

### 4.2 Autenticación y usuarios (Fase 2)

| Método y ruta                                       | Quién       | Qué hace                                                                       |
| --------------------------------------------------- | ----------- | ------------------------------------------------------------------------------ |
| `POST /auth/login`                                  | Público     | `{email, password}` → `{access_token, token_type, expires_in}`.                |
| `GET /auth/me`                                      | Autenticado | Usuario con datos de su perfil según rol.                                      |
| `POST /auth/change-password`                        | Autenticado | `{current_password, new_password}` → 204.                                      |
| `POST /users`                                       | Admin       | Crea usuario y subtipo según rol.                                              |
| `GET /users`                                        | Admin       | Filtros `occupation`, `is_active`, `q`; paginación `limit` (1-200) y `offset`. |
| `GET /users/{id}`                                   | Admin       | Un usuario.                                                                    |
| `PATCH /users/{id}`                                 | Admin       | Nombre, correo, contraseña, perfil o `is_active` (baja/reactivación).          |
| `GET /lines/{id}/authorizations`                    | Admin       | Técnicos autorizados en la línea.                                              |
| `PUT /lines/{id}/authorizations/{id_technician}`    | Admin       | Concede/actualiza `{can_generate, can_validate}`.                              |
| `DELETE /lines/{id}/authorizations/{id_technician}` | Admin       | Quita la autorización (409 si el técnico ya creó planes en la línea).          |
| `GET /technicians/{id}/authorizations`              | Admin       | Líneas de un técnico.                                                          |
| `GET /technicians/me/authorizations`                | Técnico     | Sus propias líneas.                                                            |

Perfiles: `technician` exige `specialty` (no admite `age`/`shift`); `operator` exige
`age` y `shift` (no `specialty`); `plant_manager`/`administrator` no admiten ninguno. El
rol no se puede cambiar. Contraseñas de 8 a 128 caracteres. Login rechaza cuentas
inactivas con 403; tokens de inactivos dejan de valer (401) porque el usuario se consulta
en BD en cada petición. Baja = `PATCH /users/{id}` `{is_active:false}`; un admin no puede
desactivarse a sí mismo. Al dar de baja a un operario se le desasigna de planes no
finalizados y de líneas.

### 4.3 Líneas, equipos y tareas (Fase 3)

| Método y ruta                                                                                                 | Quién                                               | Qué hace                                                                                             |
| ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `POST /lines`, `GET /lines`, `GET /lines/{id}`, `PATCH /lines/{id}`, `DELETE /lines/{id}`                     | Admin escribe; autenticados leen                    | Líneas con sus equipos (`GET`); `DELETE` 409 si tiene algo asociado.                                 |
| `PUT /lines/{id}/equipment/{id_equipment}`, `DELETE ...`                                                      | Admin                                               | Asocia (idempotente) / quita equipo de la línea.                                                     |
| `POST /equipment`, `GET /equipment`, `GET /equipment/{id}`, `PATCH /equipment/{id}`, `DELETE /equipment/{id}` | Admin escribe; autenticados leen                    | Equipos; filtros `id_line`, `operational_status`, `q`; paginación.                                   |
| `PUT /equipment/{id}/status`                                                                                  | Técnico, admin                                      | `{operational_status}`: estado vigente y fecha (solo cambia fecha si cambia estado).                 |
| `GET /lines/{id}/operators`, `GET /operators/{id}/lines`                                                      | Admin, jefe                                         | Operarios de la línea / líneas de un operario.                                                       |
| `PUT`/`DELETE /lines/{id}/operators/{id_operator}`                                                            | Admin                                               | Asigna / quita operario activo.                                                                      |
| `GET /operators/me/lines`                                                                                     | Operario                                            | Sus líneas.                                                                                          |
| `POST /tasks`                                                                                                 | Técnico                                             | Crea tarea a su nombre (409 duplicado normalizado con id existente).                                 |
| `GET /tasks`                                                                                                  | Técnico                                             | Tareas creadas por el técnico autenticado; filtros `id_equipment`, `type`, `criticality_level`, `q`. |
| `GET /tasks/{id}`                                                                                             | Técnico (propias o líneas autorizadas), jefe, admin | Una tarea.                                                                                           |
| `PATCH /tasks/{id}`, `DELETE /tasks/{id}`                                                                     | Técnico creador                                     | Editar/eliminar (409 si está en un plan).                                                            |
| `GET /lines/{id}/tasks`                                                                                       | Técnico (líneas autorizadas), jefe, admin           | Tareas de equipos de la línea, de cualquier técnico; filtros + `id_creator_technician`.              |

### 4.4 Planes (Fase 4)

| Método y ruta               | Quién                                   | Qué hace                                                                                                                                                                                                                            |
| --------------------------- | --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /plans/generate`      | Técnico con `can_generate` en la línea  | Genera y guarda el plan (201). Parámetros: `id_line`, `criticality_level`, porcentajes, `system_coverage`, `total_task_count` (≤ 500), `task_ids?`, `id_origin_revision?`, `strategy?` (`proximity` por defecto o `most_critical`). |
| `GET /plans`                | Técnico (sus líneas), jefe, admin       | Lista con filtros `id_line`, `status`, `id_creator_technician`; paginación.                                                                                                                                                         |
| `GET /plans/{id}`           | Técnico, jefe, admin, operario asignado | Detalle: parámetros, tareas, distribución real, validaciones y revisión.                                                                                                                                                            |
| `POST /plans/{id}/validate` | Técnico con `can_validate` en la línea  | `{observations?}`: valida un plan `generated`.                                                                                                                                                                                      |
| `POST /plans/{id}/review`   | Jefe de planta                          | `{decision, observations?, new_generation_criteria?}`: aprueba o pide plan nuevo.                                                                                                                                                   |

Generador (`app/generators/`): candidatas = tareas de equipos de la línea (o `task_ids`);
un tipo con 0 % no se usa; la estrategia ordena (criticidad como preferencia, no filtro);
elige exactamente `system_coverage` equipos; cada equipo aporta primero su mejor tarea;
completa con el tipo más rezagado y, a igual preferencia, el equipo con menos tareas. Es
determinista; si no se puede responde 422 sin guardar nada. La creación es una sola
transacción. Porcentajes: redondeo al entero más cercano y suma 99-101 (si no, 422).

### 4.5 Asignación, ejecución y reinspecciones (Fase 5)

| Método y ruta                                          | Quién                                                       | Qué hace                                                                                                                                                             |
| ------------------------------------------------------ | ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /plans/{id}/assignments`                         | Admin                                                       | Asigna operario + fecha (201); plan `approved`/`in_execution`; operario activo de la línea (422); un plan por operario/día (409); idempotente.                       |
| `GET /plans/{id}/assignments`                          | Admin, jefe                                                 | Lista asignaciones.                                                                                                                                                  |
| `DELETE /plans/{id}/assignments/{id_operator}/{fecha}` | Admin                                                       | Quita asignación (204); 409 en planes finalizados.                                                                                                                   |
| `GET /operators/me/plans?from_date=`                   | Operario                                                    | Sus planes agrupados por línea.                                                                                                                                      |
| `POST /plans/{id}/interventions`                       | Operario asignado                                           | `{id_task, result, observations}` (201); tarea del plan (422); plan `approved`/`in_execution` (409); fecha/hora del servidor; primera intervención → `in_execution`. |
| `GET /plans/{id}/interventions?id_task=`               | Operario (solo las suyas), técnico de la línea, jefe, admin | Lista.                                                                                                                                                               |
| `POST /plans/{id}/complete`                            | Operario asignado, jefe, admin                              | Cierra el plan `in_execution` → `completed`.                                                                                                                         |
| `POST /interventions/{id}/reinspections`               | Operario autor de la intervención                           | `{reason, id_additional_technician?}` (201); sin dos pendientes por intervención (409); técnico de apoyo activo y autorizado en la línea (422).                      |
| `GET /reinspections?status=&id_plan=`                  | Todos con alcance por rol                                   | Lista paginada.                                                                                                                                                      |
| `GET /reinspections/{id}`                              | Autor, técnicos de la línea, jefe, admin                    | Estado y resultado.                                                                                                                                                  |
| `POST /reinspections/{id}/resolve`                     | Técnico autorizado en la línea                              | `{manual_result}`: `confirmed`/`corrected`/`discarded`; registra técnico y fecha; no modifica la intervención original.                                              |

### 4.6 Sensores y estado operativo (Fase 6)

| Método y ruta                           | Quién                         | Qué hace                                                                                                                                                                                                                                                                                                                           |
| --------------------------------------- | ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /equipment/{id}/readings`         | Técnico, admin                | Lote de 1 a 1000 lecturas → `{accepted, duplicates, rejected}` (201). Validación por lectura; rangos: temperatura −100 a 2000 °C, vibración 0 a 500 mm/s, presión 0 a 100 000 kPa; fecha ISO con zona horaria, ≤ 5 min en el futuro, normalizada a UTC y recortada a ms; duplicados (equipo+sensor+instante) ignorados y contados. |
| `GET /equipment/{id}/readings`          | Técnico, jefe, admin          | Lecturas más recientes primero; filtros `sensor_type`, `date_from`, `date_to`, `limit`, `offset`.                                                                                                                                                                                                                                  |
| `GET /equipment/{id}/readings/rejected` | Técnico, admin                | Lecturas rechazadas pendientes de revisión.                                                                                                                                                                                                                                                                                        |
| `GET /equipment/{id}/readings/stats`    | Técnico, jefe, admin          | Cantidad, mín, máx y promedio por sensor; `granularity=none\|hour\|day`; hasta 5000 filas.                                                                                                                                                                                                                                         |
| `GET /lines/{id}/readings/stats`        | Técnico, jefe, admin          | Igual por equipo y sensor para los equipos de la línea (agregación MongoDB `$match`→`$group`→`$sort`, `$dateTrunc` UTC).                                                                                                                                                                                                           |
| `GET /equipment/{id}/status`            | Cualquier usuario autenticado | Estado vigente (`source: "cache" \| "database"`).                                                                                                                                                                                                                                                                                  |
| `GET /lines/{id}/equipment-status`      | Cualquier usuario autenticado | Estado de todos los equipos de la línea (MGET a Redis; PostgreSQL para los que faltan).                                                                                                                                                                                                                                            |
| `PUT /equipment/{id}/status`            | Técnico, admin                | Cambia el estado (PostgreSQL y luego caché).                                                                                                                                                                                                                                                                                       |

MongoDB: colección time-series `sensor_readings` con
`timeseries={timeField:"measured_at", metaField:"meta", granularity:"minutes"}` e índice
`ix_reading_equipment_sensor_moment` sobre `(meta.id_equipment, meta.sensor_type, measured_at)`;
colección normal `sensor_readings_rejected` `{id_equipment, received_at, reason, raw}`.
Redis: clave `equipment:status:{id_equipment}`, JSON `{id_equipment, operational_status,
status_date}`, TTL 300 s, tolerante a fallos.

### 4.7 Reportes (Fase 7)

| Endpoint (`GET /reports/...`)           | RF  | Contenido                                                                                                                                |
| --------------------------------------- | --- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `line-plans?id_line=`                   | 26  | Planes de la línea: creador, fecha y parámetros.                                                                                         |
| `top-tasks?id_line=&limit=10`           | 27  | Tareas con más intervenciones en planes finales (`approved`, `in_execution`, `completed`), criticidad y sistema; resumen por criticidad. |
| `validated-plans?id_technician=`        | 28  | Planes validados por un revisor, fecha y observaciones (solo líneas visibles).                                                           |
| `operator-performance?id_plan=`         | 29  | Cumplimiento por operario y criticidad dentro de un plan y comparación por criticidad.                                                   |
| `lines-comparison?id_line=&only_final=` | 30  | Por plan: tareas por criticidad, sistemas cubiertos, % reales, veredicto de equilibrio y motivos; tareas por sistema.                    |
| `criticality-performance?id_line=`      | 31  | Cumplimiento por línea y criticidad y coeficiente de Pearson.                                                                            |
| `top-non-compliance?id_line=`           | 31  | 10 tareas con más incumplimiento por línea, técnico creador y línea.                                                                     |
| `reinspection-vs-shift?id_line=`        | 32  | Operarios que pidieron reinspección frente al promedio de cumplimiento de su turno en la línea.                                          |

Estructura común `Report`: `{ title, generated_at, filters, tables: [{name, title,
columns: [{key,label,type}], rows}], chart }`; tipos de columna `text`, `number`,
`percent`, `date`, `boolean`; porcentajes 0-100 o `null`; `sort_by` (clave de columna; si
ninguna tabla la tiene → 422 con opciones), `order` (`asc` por defecto / `desc`), `format`
(`json` o `pdf`: A4 apaisado con tablas y gráfico de barras de hasta 30 barras).

Visibilidad: admin y jefe → todas las líneas; técnico → líneas autorizadas; operario →
líneas asignadas. Línea ajena 403; inexistente 404. Reglas: cumplimiento = `fulfilled` /
intervenciones registradas; equilibrio según `plan_balance.py`; Pearson entre criticidad
(1/2/3) y resultado (1/0) por línea con `corr` de PostgreSQL (`null` si una variable no
varía); ranking de incumplimiento = 100 − % cumplimiento con al menos una intervención;
turno = promedio agrupado de todos los operarios del mismo turno en la línea incluido el
propio operario.

## 5. Brechas y desajustes detectados en la integración

### 5.1 Resueltos en la alineación de la UI con el backend

| #   | Observación original                                                                                                                               | Resolución                                                                                                                                                                                                                                |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | La UI restringía `/reports` al rol admin (`reports.view`), mientras el backend permite reportes a cualquier autenticado con alcance por líneas.    | `reports.view` concedido a los cuatro roles; alcance de líneas replicado con `ReportFilter.lineIds` / `useReportFilters`; índice y páginas de reportes accesibles para todos.                                                             |
| 2   | La UI impedía a un operario abrir `/sensors` y `/sensors/readings` (sin `sensors.view`), pero el backend le permite consultar el estado operativo. | `sensors.view` concedido al operario; `/sensors` lo redirige a `/sensors/readings`, donde solo ve paneles de estado operativo (sin lecturas ni estadísticas, que el backend le deniega).                                                  |
| 3   | `LoginPage` mostraba “Sesión JWT · acceso 8 h” (backend: 60 min por defecto).                                                                      | Texto cambiado a “Sesión JWT · vigencia definida por el servidor”.                                                                                                                                                                        |
| 4   | `DashboardService.loadLines()` no filtraba por `scope.lineIds`.                                                                                    | Filtra líneas (y alertas/equipos en riesgo) por `scope.lineIds` para roles distintos de admin/jefe.                                                                                                                                       |
| 7   | `useSensorAutoSimulation` inyectaba lecturas simuladas reales cada segundo mientras la vista estaba abierta.                                       | Opt-in explícito: `useSensorAutoSimulation(enabled = false)` y botón “Simular lecturas”/“Detener simulación” solo para `canManageSensors`.                                                                                                |
| 8   | Reportes recalculados en cliente con el texto “Datos calculados por el backend” en el índice.                                                      | El índice y las páginas describen la fuente real por rol; el reporte 03 deriva del detalle de planes; 02/04/06 usan los JSON del backend cuando el rol no puede leer planes o (06) para técnico/operario.                                 |
| 9   | `AssignPlanModal` no excluía operarios inactivos y usaba la fecha UTC.                                                                             | Filtra operarios activos, calcula la fecha local con `localDateString()` y permite asignar desde `aprobado`, `asignado` y `en-ejecucion`.                                                                                                 |
| 10  | `ExecutionReinspection.status` incluía `cerrada` y el flujo `close` inexistentes en backend.                                                       | Eliminados `cerrada`/`close`; estados `pendiente`/`atendida`, transición única `resolve` y filtro `pendiente` como abierta.                                                                                                               |
| 12  | Textos de UI desactualizados o imprecisos.                                                                                                         | Corregidos: login, toast/botón/descripción de generación, insignia “Validaciones”, hint de tareas, notas de planes/detalle/panel, texto de asignación, “Responsables”, notas de reportes y textos de “Cumplimiento”.                      |
| 13  | `SystemDetailModal`/`useSystem` consultaban criticidad aunque el rol no pudiera leerla.                                                            | Parcial: los enlaces y la carga de criticidad de la lista se condicionan a `canReadSensorCriticality` y los enlaces de lecturas a `canReadSensors`; `useSystem` sigue consultando criticidad al abrir el detalle (403 absorbido, `null`). |
| 15  | `TechnicianMapper` colapsaba autorizaciones por línea en dos booleanos y al editar se homogeneizaban.                                              | Modelo `Technician.authorizations` por línea, formulario con checks independientes por línea, `TechnicianService` sincroniza solo los cambios (`syncAuthorizationEntries`) y el DTO agregado se mantiene por compatibilidad.              |
| 16  | `SensorService.getHistory` y `useReadingsWorkspace` usaban solo la primera línea del equipo.                                                       | Filtran/anexan por todos los `lineIds` del equipo (con compatibilidad con `lineId` primario).                                                                                                                                             |

### 5.2 Brechas vigentes (no bloquean la alineación; mejoras recomendadas)

| #   | Observación                                                                                                                                                                                                                                                              | Evidencia                                                                                 | Impacto                                                                                                                     |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| 5   | Listados truncados a 200 elementos (`/lines?limit=200`, `/plans?limit=200`, `/equipment?limit=200`, `/users?occupation=…&limit=200`) y filtros/paginación en cliente.                                                                                                    | Servicios de línea, panel, tareas, operarios, técnicos, turnos, sensores, reportes        | Datos incompletos si el volumen supera 200.                                                                                 |
| 6   | `TaskService.loadMetrics()` y `LineService`, `OperatorService`, `TechnicianService`, `ShiftService`, `ExecutionService`, `ReportGateway` hacen N+1 peticiones por plan (detalle, intervenciones, asignaciones).                                                          | Servicios citados                                                                         | Latencia y carga en backend con muchos planes.                                                                              |
| 11  | Los candidatos a técnico de apoyo se derivan de creadores de tareas y validadores del plan, no del endpoint de autorizaciones de la línea.                                                                                                                               | `ExecutionMapper.supportTechniciansFromDetail`, `ExecutionService.getSupportTechnicians`  | Puede incluir técnicos no autorizados en la línea o inactivos (el backend los rechaza).                                     |
| 14  | Endpoints del backend sin uso en la UI (cambio de contraseña, desasignar operario de un plan, filtros de `/plans`, gestión de jefes/admins, `GET /lines/{id}/authorizations`).                                                                                           | Ver §3                                                                                    | Funcionalidades del backend no accesibles desde la SPA.                                                                     |
| 15  | Reporte 03: el alcance por revisor no usa `/reports/validated-plans` en JSON porque requiere `id_technician` y `/users?occupation=technician` es solo admin; se deriva de `validations` de cada detalle de plan (puede requerir N+1 detalles).                           | `validatedPlansReport.ts`                                                                 | Coste de red para admin/jefe; el PDF sigue pidiendo por revisor.                                                            |
| 16  | Reportes 02/04/06 para técnico/operario: los contratos JSON no exponen algunos campos del cálculo en cliente (p. ej. `planCodes`/`lastExecutedAt` en `top-tasks`, `operatorId`/`taskCompliance` en `operator-performance`, tipos de tarea en `criticality-performance`). | `executedTasksReport.ts`, `operatorSeverityReport.ts`, `criticalityReinspectionReport.ts` | Columnas vacías/`null` o desglose parcial en esos roles; documentado en la nota de alcance de cada página.                  |
| 17  | `useSystem`/`SystemService.getSystemById` sigue consultando lecturas de criticidad aunque el rol no pueda leerlas (el 403 se absorbe).                                                                                                                                   | `SystemService.loadCriticality`                                                           | Petición innecesaria que falla silenciosamente en el detalle de equipo para el operario.                                    |
| 18  | `PlanService.validatePlan`/`reviewPlan` ya omiten propiedades `undefined`; `updateSystem`/`updateOperator`/`updateTechnician` aún podrían omitir campos vacíos en otros servicios.                                                                                       | `PlanService.ts`, servicios de catálogos                                                  | Mejora de limpieza de payloads pendiente en algunos servicios.                                                              |
| 19  | `useSensorAutoSimulation` sigue invocándose en `SensorsPage` y `useReadingsWorkspace` (ambas ahora con `enabled` explícito y `false` por defecto).                                                                                                                       | `SensorsPage.tsx`, `useReadingsWorkspace.ts`                                              | Si ambos componentes coexistieran y ambos activaran el botón, se duplicaría el bucle; en la práctica son páginas distintas. |

---

<!-- ===== Capítulo 10: authentication.md ===== -->

# Autenticación, sesión y autorización

Este documento integra el funcionamiento real de la autenticación en el frontend con la
documentación del backend (`docs/seguridad-y-usuarios.md`).

## 1. Resumen

- Inicio de sesión con **correo y contraseña** contra `POST /auth/login`.
- La API entrega un **JWT** (`access_token`, `token_type`, `expires_in`).
- Cada petición protegida lleva `Authorization: Bearer <token>`.
- Cuatro roles (`Occupation` en backend, `Role` en frontend):

| Backend (`occupation`) | Frontend (`Role`) | Etiqueta UI   | Descripción                                                                                                                                     |
| ---------------------- | ----------------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `administrator`        | `admin`           | Administrador | Gestiona usuarios, líneas, equipos y asignaciones; ve todo.                                                                                     |
| `plant_manager`        | `boss`            | Jefe          | Revisa/aprueba planes, consulta operarios/líneas y reportes con alcance de todas las líneas.                                                    |
| `technician`           | `technician`      | Tecnico       | Crea/edita sus tareas, genera/valida planes en líneas autorizadas, resuelve reinspecciones en su línea y consulta reportes de sus líneas.       |
| `operator`             | `operator`        | Operador      | Ejecuta planes asignados, registra intervenciones y solicita reinspecciones; consulta el estado operativo de sensores y reportes de sus líneas. |

- **Solo el administrador crea y gestiona usuarios.** No hay registro público.
- No hay refresh token ni revocación en servidor: el token vale hasta que expira
  (`ACCESS_TOKEN_EXPIRE_MINUTES`, 60 por defecto) o hasta que el usuario es desactivado
  (en ese caso el backend responde 401 en cualquier endpoint protegido porque consulta el
  usuario en BD en cada petición).

## 2. Flujo de inicio de sesión (frontend + backend)

```mermaid
sequenceDiagram
    actor U as Usuario
    participant LP as LoginPage
    participant UL as useLogin (TanStack Mutation)
    participant AS as AuthService
    participant HC as HttpClient
    participant API as FastAPI
    participant TS as sessionStorageTokenStorage
    participant SS as useSessionStore
    participant NAV as Router

    U->>LP: correo + contraseña (o cuenta demo)
    LP->>LP: validateForm(loginRequestSchema)
    LP->>UL: mutateAsync({email, password})
    UL->>AS: authUseCases.login(request)
    AS->>HC: POST /auth/login (auth=false)
    HC->>API: {email, password}
    alt credenciales válidas
        API-->>AS: {access_token, token_type, expires_in}
        AS->>TS: storeAccessToken(access_token)
        AS->>HC: GET /auth/me (Bearer)
        HC->>API: /auth/me
        API-->>AS: UserRead (occupation, id_technician/id_operator, ...)
        AS->>HC: loadLineAccess (según occupation)
        alt technician
            AS->>API: GET /technicians/me/authorizations
        else operator
            AS->>API: GET /operators/me/lines
        else boss / admin
            AS->>API: GET /lines?limit=200
        end
        API-->>AS: líneas / autorizaciones (si falla → lineIds: [])
        AS-->>UL: Session { user, issuedAt, expiresAt }
        UL->>SS: setSession(session) (persistida en sessionStorage)
        LP->>LP: toast "Sesión iniciada"
        LP->>NAV: navigate({to: "/"})
    else 401
        API-->>AS: 401 {"detail": ...}
        AS-->>LP: InvalidCredentialsError (mensaje genérico)
    end
```

Detalles de `LoginPage`:

- Cuentas de demostración (solo autocompletan correo y contraseña `demo-clave-1`; coinciden
  con las creadas por `seed_demo` del backend): `admin@demo.cell`, `jefe@demo.cell`,
  `tecnico1@demo.cell`, `operario1@demo.cell`.
- Validación de formulario con `loginRequestSchema` (correo normalizado a minúsculas y
  contraseña no vacía de hasta 128 caracteres) y `validateForm`; errores por campo y error
  general (`role="alert"`).
- Muestra “Sesión JWT · vigencia definida por el servidor”, alineado con
  `ACCESS_TOKEN_EXPIRE_MINUTES` del backend (60 min por defecto; el texto anterior decía
  “acceso 8 h”).
- No guarda credenciales en el cliente; el token queda solo en `sessionStorage` de la
  pestaña.

## 3. Sesión en el frontend

### 3.1 Modelo `Session`

```ts
interface Session {
  user: SessionUser; // id, name, email, role, lineIds, generateLineIds?, validateLineIds?, technicianId?, operatorId?
  issuedAt: string; // ISO calculado en login
  expiresAt: string; // issuedAt + expires_in * 1000
}
```

`SessionUser` se construye con `loginMapper(me, access)`:

- `id` = `String(id_user)`, `name`, `email`.
- `role` = `API_ROLES[occupation]`.
- `lineIds` = líneas visibles; `generateLineIds`/`validateLineIds` para técnicos.
- `technicianId` = `String(id_technician)` si existe; `operatorId` = `String(id_operator)`.

### 3.2 Persistencia y restauración

- **Token:** `SessionStorageTokenStorage` en `sessionStorage`, clave
  `mantenia.jwt.access`; tolera errores de almacenamiento (modo privado) devolviendo
  `null`/ignorando escrituras.
- **Sesión:** `useSessionStore` (Zustand + `persist`) en `sessionStorage`, clave
  `mantenia.session`; solo persiste `session`; al rehidratar valida con `sessionSchema`
  y descarta sesiones corruptas.
- **Validación de acceso:** `getActiveSession()` exige sesión válida + token presente +
  `expiresAt` futuro; si algo falla, limpia token y sesión. Se usa en:
  - `beforeLoad` de `/_authenticated` (redirige a `/login`);
  - `beforeLoad` de `/login` (redirige a `/` si ya hay sesión activa).

### 3.3 Expiración y cierre de sesión

| Disparador                     | Cómo se detecta                                                                                                               | Qué hace                                                                                                           |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Expiración local               | `AppShell` ejecuta `checkExpiry()` al montar y cada 60 s (`setInterval`); compara `new Date(session.expiresAt) <= Date.now()` | `clearPrivateState()` + toast “Sesión finalizada” + `navigate({to:"/login"})`                                      |
| 401 del backend                | `HttpClient` limpia tokens y emite `mantenia:session-expired`                                                                 | `AppShell` escucha el evento: `clearPrivateState()` + toast + `navigate({to:"/login"})`                            |
| Logout manual                  | Botón de cierre de sesión en `AppShell` → `useLogout`                                                                         | `authUseCases.logout()` (borra token) → `clearPrivateState()` (token + sesión + caché) → `navigate({to:"/login"})` |
| Recarga sin sesión restaurable | `beforeLoad` de `/_authenticated`                                                                                             | Redirección a `/login`                                                                                             |
| Sin `user` en `AppShell`       | render de `AppShell`                                                                                                          | `SessionUnavailableState` (iniciar sesión / recargar)                                                              |

`clearPrivateState()` (`features/auth/presentation/utils/clearPrivateState.ts`):
`sessionStorageTokenStorage.clearTokens()`, `useSessionStore.getState().clearSession()`,
`queryClient.clear()`.

> El backend no tiene endpoint de logout/revocación: el logout es puramente local. Un
> token robado sigue siendo válido hasta su expiración, salvo que la cuenta se desactive.

## 4. Autorización de UI en el frontend

### 4.1 Matriz de permisos (`ROLE_PERMISSIONS`)

Fuente: `src/shared/domain/auth/permissions.ts`.

| Permiso                                        | admin | boss | technician | operator |
| ---------------------------------------------- | ----- | ---- | ---------- | -------- |
| `dashboard.view`                               | ✓     | ✓    | ✓          | ✓        |
| `plans.view`                                   | ✓     | ✓    | ✓          | —        |
| `plans.generate`                               | —     | —    | ✓          | —        |
| `plans.validate`                               | —     | —    | ✓          | —        |
| `plans.review`                                 | —     | ✓    | —          | —        |
| `plans.assign`                                 | ✓     | —    | —          | —        |
| `tasks.view`                                   | ✓     | ✓    | ✓          | —        |
| `tasks.create` / `tasks.edit` / `tasks.delete` | —     | —    | ✓          | —        |
| `lines.view`                                   | ✓     | ✓    | ✓          | ✓        |
| `lines.manage`                                 | ✓     | —    | —          | —        |
| `systems.view`                                 | ✓     | ✓    | ✓          | ✓        |
| `systems.manage`                               | ✓     | —    | —          | —        |
| `technicians.view` / `technicians.manage`      | ✓     | —    | —          | —        |
| `operators.view`                               | ✓     | ✓    | —          | —        |
| `operators.manage`                             | ✓     | —    | —          | —        |
| `shifts.view`                                  | ✓     | ✓    | —          | —        |
| `execution.view`                               | ✓     | ✓    | ✓          | ✓        |
| `execution.execute`                            | —     | —    | —          | ✓        |
| `execution.resolveReinspection`                | —     | —    | ✓          | —        |
| `sensors.view`                                 | ✓     | ✓    | ✓          | ✓        |
| `reports.view`                                 | ✓     | ✓    | ✓          | ✓        |

`roleHasPermission(role, permission)` devuelve `false` si `role` es `undefined`.

### 4.2 Reglas de `accessSpecs.ts`

Predicados evaluables sobre `SessionUser` (`can(rule)` en `useAuthorization`):

| Regla                                             | Condición                                                                                                           |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `isAdmin`, `isBoss`, `isTechnician`, `isOperator` | Rol igual al indicado.                                                                                              |
| `isAdminOrBoss`                                   | `admin` o `boss`.                                                                                                   |
| `canViewAllLines`                                 | `isAdminOrBoss` (admin y jefe ven todas las líneas).                                                                |
| `canAccessLine(lineId)`                           | `canViewAllLines(user)` o `user.lineIds.includes(lineId)`.                                                          |
| `canManageSensors`                                | técnico o admin (ingerir/actualizar/leer rechazadas y estado).                                                      |
| `canReadSensors` / `canReadSensorCriticality`     | `canManageSensors` o jefe (lecturas, estadísticas, criticidad); el operario no lee lecturas, solo estado operativo. |
| `canCompleteExecutionPlan`                        | operario, jefe o admin (botón de cierre de plan).                                                                   |
| `canViewPlanOperators`                            | `!isTechnician` (técnico no ve asignaciones).                                                                       |
| `canResolveReinspection`                          | técnico (resolver reinspecciones).                                                                                  |

### 4.3 Puntos de aplicación

1. **Rutas:** `staticData.permission` + `AuthenticatedLayout` + `PermissionGate`.
2. **Navegación:** `NavListSection` y `CommandPaletteItem` filtran por
   `hasPermission`.
3. **Botones y secciones:** `PlansPage` (generar si `plans.generate`), `PlanDetailPage`
   (validar/revisar/asignar con `canPlanAction`; asignar habilitado en `aprobado`,
   `asignado` y `en-ejecucion`), `TasksPage` (crear/editar/eliminar + solo tareas
   propias), `LinesPage`/`SystemsPage`/`OperatorsPage`/`TechnicianPage` (gestión con
   `*.manage`), `ExecutionPage` (vista operario vs general; cierre; resolver
   reinspecciones), `SensorsPage`/`SensorsReadingsPage` (botón de simulación si
   `canManageSensors`; bloques de lectura vs gestión; el operario solo ve estado
   operativo), `DashboardHero`, `DashboardBottomStrip` y `SystemDetailModal` (enlaces a
   reportes, lecturas de sensores o estado operativo según `canReadSensors`).
4. **Datos:** `SystemsPage` solo pide criticidad si `canReadSensorCriticality` y enlaza a
   lecturas o a estado operativo según `canReadSensors`; `GeneratePlanModal` filtra
   líneas por `generateLineIds ?? []`; `planWorkflow` valida con `validateLineIds ?? []`;
   `LinesPage` filtra líneas con `canAccessLine`; `PlanDetailPage` muestra asignaciones
   según `plans.assign || plans.review`; `DashboardService` acota las líneas a
   `scope.lineIds` salvo admin/jefe; `useReportContext`/`useReportFilters` añaden
   `lineIds` al filtro y a las opciones de línea para técnico y operario (admin/jefe ven
   todas).

### 4.4 Limitaciones conocidas de la autorización de UI

- **No es seguridad:** todas las comprobaciones de UI son cosméticas; el backend repite
  las validaciones (rol, línea, propiedad, estado).
- **`plans.validate` es global por rol:** la UI concede el permiso a todo técnico y
  comprueba la autorización por línea con `validateLineIds ?? []`
  (`planWorkflow.isLineAuthorizedForValidation`). Si `validateLineIds` no viniera en la
  sesión, no se asume autorización de validación (el backend siempre lo envía y rechaza
  con 403 si falta).
- **`generatePlan`:** el modal filtra por `generateLineIds ?? []`; si la sesión no trae
  líneas de generación no se ofrecen opciones. El backend valida `can_generate`.
- **Reinspecciones:** `ActiveReinspectionsPanel` ya no restringe el botón por el nombre
  del técnico de apoyo: cualquier técnico con `execution.resolveReinspection` puede
  resolver una reinspección `pendiente`, igual que el backend.
- **Operario y sensores:** la UI concede `sensors.view` al operario, pero `SensorsPage`
  lo redirige a `/sensors/readings` y allí solo ve estado operativo (sin lecturas ni
  estadísticas, coherente con `_can_analyze` del backend).
- **Reportes:** la UI concede `reports.view` a todos los roles; el alcance de líneas se
  replica con `lineIds` en los filtros (admin/jefe: todas; técnico/operario: sus líneas).
  Los reportes que dependen de endpoints restringidos para algún rol usan los reportes
  JSON del backend o `/operators/me/plans` como respaldo (ver
  [`api-integration.md`](./api-integration.md)).

## 5. Seguridad y usuarios en el backend (integrado de `docs/seguridad-y-usuarios.md`)

### 5.1 Implementación

| Tema                | Decisión                                                                                                                            |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Hash de contraseñas | `bcrypt` directo (sin `passlib`) con SHA-256 + Base64 previo para evitar el límite de 72 bytes de bcrypt.                           |
| Contraseñas         | 8 a 128 caracteres.                                                                                                                 |
| Token               | JWT HS256 con `sub` (id de usuario), `role` (informativo), `iat`, `exp`. Expiración `ACCESS_TOKEN_EXPIRE_MINUTES` (60 por defecto). |
| Rol efectivo        | Se lee de la base de datos en cada petición, no del token.                                                                          |
| Cuenta desactivada  | Login rechazado 403; tokens previos dejan de valer al instante (401).                                                               |
| Mensaje de login    | Igual para correo inexistente o contraseña incorrecta (401), con tiempo de respuesta igualado.                                      |
| Correos             | En minúsculas; unicidad sin distinguir mayúsculas.                                                                                  |
| Falta de token      | 401 con `{"detail": "..."}`.                                                                                                        |
| Formato de error    | `{"detail": "mensaje"}` para 401, 403, 404, 409 y 422.                                                                              |

Excepciones de dominio (`app/core/exceptions.py`): `AuthenticationError` (401),
`PermissionDeniedError` (403), `NotFoundError` (404), `ConflictError` (409),
`BusinessRuleError` (422).

### 5.2 Baja de trabajadores (`users.is_active`)

- Los usuarios **no se eliminan** (no hay endpoint de borrado; FK `NOT NULL RESTRICT`).
- Baja: `PATCH /users/{id}` con `{"is_active": false}`; reactivación con `{"is_active": true}`.
- Un usuario inactivo: no inicia sesión (403), sus tokens no valen (401), no puede
  recibir autorizaciones nuevas, `AuthorizationPolicy` lo trata sin permisos, las listas
  de candidatos lo excluyen y los reportes históricos lo siguen mostrando.
- Si es operario: se le desasigna de todos los planes no finalizados (todo menos
  `completed`) y de sus asignaciones a líneas (`line_assignment`), en la misma
  transacción; reactivarlo no restituye nada. Sus intervenciones no se tocan.
- Un administrador no puede desactivar su propia cuenta.
- El correo sigue ocupado tras la baja.

### 5.3 Política de autorización por línea

La política vive en la tabla `line_authorization` y se consulta con
`AuthorizationPolicy` (`app/services/authorization_policy.py`):

```python
policy = AuthorizationPolicy(db)
policy.can_generate(id_technician, id_line)       # bool
policy.require_validate(id_technician, id_line)   # lanza PermissionDeniedError
policy.technicians_who_can_generate(id_line)      # lista de técnicos
```

- Un técnico inactivo nunca puede generar ni validar.
- La FK compuesta de `plan` solo comprueba que exista la fila de autorización; que
  `can_generate`/`can_validate` sean verdaderos lo comprueba la política en los servicios
  (Fase 4 ya la invoca).
- No se puede quitar la autorización a un técnico que ya creó planes en esa línea (409).

### 5.4 Dependencias de FastAPI (`app/api/deps.py`)

`get_current_user` (JWT + usuario activo en BD), `require_role(*roles)` y derivados:
`require_admin`, `require_technician`, `require_operator`, `require_manager`,
`get_current_technician`, `get_current_operator`, `get_current_manager`,
`get_status_cache`.

### 5.5 Primer administrador

```bash
docker compose exec api python -m app.scripts.create_admin --name "Ana Pérez" --email ana@planta.com
```

Pide la contraseña dos veces por consola. Fuera de Docker, desde `apps/backend` con el
entorno virtual activado: `python -m app.scripts.create_admin --name ... --email ...`.

### 5.6 Limitaciones conocidas del backend

- **Sin cierre de sesión en el servidor:** el token vale hasta caducar; desactivar la
  cuenta sí lo invalida al instante; cambiar la contraseña no invalida tokens emitidos.
- **Sin límite de intentos de login** (podría añadirse `slowapi` o contador en Redis).
- **`SECRET_KEY`:** el valor por defecto es solo de desarrollo; usar una cadena aleatoria
  de al menos 32 caracteres en entornos compartidos (PyJWT avisa si es más corta).
- Un plan rechazado cuenta como “no finalizado”: si su operario se da de baja también se
  le desasigna.
- No se puede cambiar el rol de un usuario: hay que crear otro.

## 6. Cambio de contraseña

El backend expone `POST /auth/change-password` (`current_password`, `new_password` → 204),
pero **el frontend no tiene pantalla ni caso de uso para invocarlo**. El administrador
puede cambiar la contraseña de técnicos y operarios desde sus formularios de edición
(campo contraseña opcional → `PATCH /users/{id}`).

---

<!-- ===== Capítulo 11: data-models.md ===== -->

# Modelo de datos

Este documento integra el modelo relacional implementado en el backend
(`apps/backend/app/models/`, antes en `docs/modelo-de-datos.md`), los almacenes NoSQL
(MongoDB y Redis, antes en `docs/sensores-y-cache.md`) y los modelos de dominio/DTO del
frontend con sus mapeos.

## 1. Modelo relacional (PostgreSQL 16)

Los nombres del código están en inglés; el informe usaba español.

### 1.1 Glosario informe → código

| Informe                                          | Tabla                                                         | Clase SQLAlchemy                                             |
| ------------------------------------------------ | ------------------------------------------------------------- | ------------------------------------------------------------ |
| USUARIO                                          | `users`                                                       | `User`                                                       |
| TECNICO / OPERARIO / JEFE_PLANTA / ADMINISTRADOR | `technician` / `operator` / `plant_manager` / `administrator` | `Technician` / `Operator` / `PlantManager` / `Administrator` |
| LÍNEA_PRODUCCIÓN                                 | `production_line`                                             | `ProductionLine`                                             |
| EQUIPO_SISTEMA                                   | `equipment_system`                                            | `EquipmentSystem`                                            |
| PERTENECE_EQUIPO_LINEA                           | `equipment_line_membership`                                   | `EquipmentLineMembership`                                    |
| ASIGNADO (operario-línea)                        | `line_assignment`                                             | `LineAssignment`                                             |
| _(no estaba en el informe v3)_                   | `line_authorization`                                          | `LineAuthorization`                                          |
| TAREA                                            | `task`                                                        | `Task`                                                       |
| PLAN                                             | `plan`                                                        | `Plan`                                                       |
| PERTENECE_TAREA_PLAN                             | `task_plan_membership`                                        | `TaskPlanMembership`                                         |
| ASIGNACION_PLAN_OPERARIO                         | `plan_operator_assignment`                                    | `PlanOperatorAssignment`                                     |
| REVISION                                         | `revision`                                                    | `Revision`                                                   |
| VALIDACION                                       | `validation`                                                  | `Validation`                                                 |
| INTERVENCION                                     | `intervention`                                                | `Intervention`                                               |
| REINSPECCION                                     | `reinspection`                                                | `Reinspection`                                               |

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

| Enum                 | Valores                                                                       | Notas de traducción a UI                                                                                                   |
| -------------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `Occupation`         | `technician`, `operator`, `plant_manager`, `administrator`                    | `plant_manager`→`boss`; `administrator`→`admin`.                                                                           |
| `Shift`              | `morning`, `afternoon`, `night`                                               | Etiquetas `Mañana`, `Tarde`, `Noche`.                                                                                      |
| `OperationalStatus`  | `operational`, `under_maintenance`, `faulty`, `stopped`                       | UI: `operational`→`operative`; `under_maintenance`/`faulty`→`in-risk`; `stopped`→`stoped` (grafía del código frontend).    |
| `TaskType`           | `preventive`, `corrective`, `predictive`                                      | Igual en UI.                                                                                                               |
| `Criticality`        | `low`, `medium`, `high`                                                       | Igual en UI.                                                                                                               |
| `PlanStatus`         | `generated`, `validated`, `approved`, `rejected`, `in_execution`, `completed` | UI: `borrador`, `pendiente-revision`, `aprobado`, `rechazado`, `en-ejecucion`, `completado`; `asignado` es derivado en UI. |
| `InterventionResult` | `fulfilled`, `partial`, `unfulfilled`                                         | UI: `conforme`, `con-observaciones`, `no-ejecutada`.                                                                       |
| `DecisionRevision`   | `approve`, `request_new_plan`                                                 | UI: `aprobar`, `rechazar`.                                                                                                 |
| `ReinspectionStatus` | `pending`, `attended`                                                         | UI: `pendiente`, `atendida` (únicos estados; la UI ya no define `cerrada`).                                                |
| `ManualResult`       | `confirmed`, `corrected`, `discarded`                                         | Igual en UI.                                                                                                               |
| `SensorType`         | `temperature`, `vibration`, `pressure`                                        | Solo MongoDB; igual en UI.                                                                                                 |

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

| Regla                                               | Implementación                                                                                                                                    |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cobertura_sistemas` = número de sistemas distintos | `plan.system_coverage`; `CHECK 1 ≤ system_coverage ≤ total_task_count`. UI lo muestra como `% = round(system_coverage / total_task_count * 100)`. |
| Porcentajes por tipo                                | `plan.preventive_percentage`, `corrective_percentage`, `predictive_percentage` enteros; suma 99-101 (CHECK/validación).                           |
| Doble asignación de plan                            | PK `(id_operator, assignment_date)` en `plan_operator_assignment`; 409 con el otro plan.                                                          |
| Duplicados de tarea                                 | Normalización de texto por equipo y tipo (`app/core/text.py`); restricción única `uq_task_equipment_type_desc` como defensa.                      |
| Una validación por plan                             | Solo en estado `generated`; una revisión solo en `validated`.                                                                                     |
| Plan rechazado                                      | Estado `rejected` final; se desasigna a operarios; tareas y revisión siguen consultables.                                                         |
| Reinspección                                        | Sin dos pendientes por intervención; la resolución no modifica la intervención original.                                                          |
| Historial de estados operativos                     | Solo se guarda el estado vigente (`equipment_system.operational_status`, `status_date`); el histórico de sensores está en MongoDB.                |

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

| Regla        | Detalle                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------ |
| Tipo         | `temperature`, `vibration` o `pressure`.                                                               |
| Fecha y hora | ISO 8601 con zona horaria; no más de 5 min en el futuro; normalizada a UTC y recortada a milisegundos. |
| Valor        | Número finito (no texto ni booleano) dentro del rango plausible.                                       |
| Rangos       | Temperatura −100 a 2000 °C; vibración 0 a 500 mm/s; presión 0 a 100 000 kPa.                           |
| Unidades     | Los valores llegan ya convertidos a °C, mm/s y kPa.                                                    |
| Repetidas    | Mismo equipo + sensor + instante: se ignoran y se cuentan en `duplicates`.                             |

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

| Tipo                 | Valores                                                                                                         |
| -------------------- | --------------------------------------------------------------------------------------------------------------- |
| `TaskType`           | `preventive` \| `corrective` \| `predictive`                                                                    |
| `Criticality`        | `low` \| `medium` \| `high`                                                                                     |
| `EquipmentStatus`    | `operative` \| `in-risk` \| `stoped`                                                                            |
| `SensorMetric`       | `temperature` \| `vibration` \| `pressure`                                                                      |
| `InterventionResult` | `conforme` \| `con-observaciones` \| `no-ejecutada`                                                             |
| `PlanStatus`         | `borrador` \| `pendiente-revision` \| `rechazado` \| `aprobado` \| `asignado` \| `en-ejecucion` \| `completado` |
| `BadgeTone`          | `neutral` \| `info` \| `success` \| `warning` \| `danger` \| `primary` \| `accent`                              |

Mapas de etiquetas: `TASK_TYPE_LABELS`, `CRITICALITY_LABELS`, `EQUIPMENT_STATUS_LABELS`,
`SENSOR_METRIC_LABELS`, `INTERVENTION_RESULT_LABELS`, `PLAN_STATUS_LABELS`,
`PLAN_STATUS_TONES`.

### 3.2 Modelos por feature

| Feature     | Modelo de dominio                                                                                                                                                                  | Campos principales                                                                                                                                                                                                                                                                                                                                                  | Origen / mapeo                                                 |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| auth        | `Session`, `SessionUser`                                                                                                                                                           | `user{id,name,email,role,lineIds,generateLineIds?,validateLineIds?,technicianId?,operatorId?}`, `issuedAt`, `expiresAt`                                                                                                                                                                                                                                             | `loginMapper(UserAPI, LineAccess)`                             |
| dashboard   | `DashboardSummary`                                                                                                                                                                 | KPIs (`activePlans`, `pendingReview`, `inExecution`, `compliance`, `equipmentAtRisk`, `openReinspections`, `totalTasks`, `totalEquipment`), `activity[]`, `pipeline[]`, `priorityPlans[]`, `equipmentAlerts[]`, `recentInterventions[]`, `lines[]`                                                                                                                  | `DashboardMapper.toDomain`                                     |
| lines       | `Line`, `LineSystemSummary`                                                                                                                                                        | `id`, `name`, `process`, `equipment[]`, `equipmentCount`, `atRiskCount`, `activePlans`, `compliance`                                                                                                                                                                                                                                                                | `LineMapper.toDomain(api, activePlans, compliance)`            |
| systems     | `System`                                                                                                                                                                           | `id`, `name`, `description`, `lineId`, `lineName`, `lineIds[]`, `lineNames[]`, `criticality`, `status`, `statusUpdatedAt`                                                                                                                                                                                                                                           | `SystemMapper.toDomain(api, lines, criticality)`               |
| tasks       | `Task`                                                                                                                                                                             | `id`, `title(null)`, `description`, `systemId`, `systemName`, `lineId`, `lineName`, `type`, `criticality`, `createdById`, `createdByName`, `duration(null)`, `timesExecuted`, `createdAt(null)`, `usageCount`                                                                                                                                                       | `TaskMapper.toDomain`                                          |
| operators   | `Operator`                                                                                                                                                                         | `id`, `name`, `email`, `isActive`, `age`, `shiftId`, `shiftName`, `lineIds[]`, `lineNames[]`, `compliance`, `assignedPlans`, `reinspections`                                                                                                                                                                                                                        | `OperatorMapper.toDomain`                                      |
| technicians | `Technician`, `TechnicianLineAuthorization`                                                                                                                                        | `id`, `name`, `specialty`, `email`, `isActive`, `lineIds[]`, `lineNames[]`, `authorizations[{lineId, lineName, canGenerate, canValidate}]`, `canGenerate`/`canValidate` (agregados `every`, compatibilidad), `activePlans`, `createdTasks`                                                                                                                          | `TechnicianMapper.toDomain`                                    |
| shifts      | `Shift`                                                                                                                                                                            | `id`, `name`, `operators[{id,name,compliance}]`, `lineNames[]`, `activePlans`, `averageCompliance`, `reinspections`                                                                                                                                                                                                                                                 | `ShiftMapper.fromRecords`                                      |
| plans       | `Plan`, `PlanTask`, `PlanReview`, `PlanValidation`, `PlanAssignedOperator`                                                                                                         | `id`, `code`, `lineId`, `lineName`, `createdAt`, `createdByName`, `status`, `criticality`, `parameters{preventiveShare, correctiveShare, predictiveShare, systemCoverage(% ), totalTasks}`, `progress`, `tasks[]`, `reviews[]`, `assignedOperators[]`, `validations[]`                                                                                              | `PlanMapper.toDomain(detail, interventions, assignments)`      |
| execution   | `ExecutionPlan`, `ExecutionTask`, `ExecutionIntervention`, `ExecutionReinspection`, `OperatorLinePlans`, `OperatorLine`, `SupportTechnician`                                       | Plan: `id`, `code`, `lineName`, `status` (`asignado`/`en-ejecucion`/`completado`), `progress`, `tasks[]`, `operators[]`, `reinspections[]`; tarea: `completed`, `assigneeId?`, `result?`, `notes?`, `completedAt?`; reinspección: `status` (`pendiente`/`atendida`), `manualResult?`, `supportTechnicianName?`, `resolverTechnicianName?`, `createdAt`, `closedAt?` | `ExecutionMapper`                                              |
| sensores    | `SensorSeries`, `LiveSensorSnapshot`, `SystemReading`, `RejectedReading`, `ReadingStatsRow`, `SystemOperationalStatus`, `IngestReadingInput/Result`                                | Ver §3.3                                                                                                                                                                                                                                                                                                                                                            | `SensorService` / `SensorReadingService` (mappers locales)     |
| reports     | `GeneratedPlanReport`, `ExecutedTaskReport`, `ValidatedPlanReport`, `OperatorSeverityReport`, `PlanPerformanceReport`, `CriticalityReinspectionReport`, `ReportFilter` y sus filas | `ReportFilter { lineId?, lineIds?, days }`: `lineIds` acota las líneas visibles para técnico/operario (lo añade `useReportContext`). Ver `features/reports/domain/entities/reports.ts` y [`functional-modules.md`](./functional-modules.md#12-reportes-reports)                                                                                                     | Módulos `infrastructure/reports/*` y reportes JSON del backend |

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

| Métrica          | Normal  | Warning           | Critical      |
| ---------------- | ------- | ----------------- | ------------- |
| Temperatura (°C) | < 75    | 75–89             | ≥ 90          |
| Vibración (mm/s) | < 4.5   | 4.5–7.1           | > 7.1         |
| Presión (kPa)    | 500–700 | 400–500 o 700–800 | < 400 o > 800 |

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

---

<!-- ===== Capítulo 12: functional-modules.md ===== -->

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

| Acción  | Entrada                                                                                                  | Endpoint                                                              | Resultado                                                                                                 |
| ------- | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Listar  | search params `view/q/status/line`                                                                       | `GET /plans?limit=200` + detalle/intervenciones/asignaciones por plan | Tablero o tabla filtrada en cliente                                                                       |
| Generar | línea autorizada, criticidad, total (1-500), cobertura (≤ total), porcentajes con suma redondeada 99-101 | `POST /plans/generate`                                                | Plan en `borrador` (`generated`); navegación al detalle                                                   |
| Validar | `observations?` ≤ 1000                                                                                   | `POST /plans/{id}/validate`                                           | Plan `pendiente-revision` (`validated`)                                                                   |
| Revisar | `aprobar` o `rechazar` + criterios obligatorios al rechazar                                              | `POST /plans/{id}/review`                                             | `aprobado` (`approved`) o `rechazado` (`rejected`)                                                        |
| Asignar | uno o varios operarios **activos** de la línea; fecha local actual (`localDateString`)                   | `POST /plans/{id}/assignments` (una por operario)                     | Plan con asignaciones → estado visual `asignado`; permitido desde `aprobado`, `asignado` y `en-ejecucion` |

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

| #   | Reporte                                   | Fuente de datos                                                                                                                                                                                                                                                                                                                              | Salida                                                                                                                                                                                                                                                                                                                 | Exportación PDF                                                          |
| --- | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| 01  | Planes generados por línea                | `/reports/line-plans` por línea visible + `/reports/lines-comparison` (equilibrio y sistemas); corte por fecha de creación en cliente                                                                                                                                                                                                        | Tabla (código, línea, estado, criticidad, creador, fecha, tareas, distribución, sistemas, equilibrio), barras por línea, resumen                                                                                                                                                                                       | `line-plans` por línea                                                   |
| 02  | Tareas más ejecutadas                     | Con acceso a `/plans`: planes finales + detalle + intervenciones (top 100 por línea, corte por fecha). Si `loadAllPlanSummaries` falla (operario → 403), usa el reporte JSON `top-tasks` por línea visible (`limit: 100`), sin códigos de plan ni última ejecución                                                                           | Ranking (ejecuciones, cumplidas, % cumplimiento, criticidad, tipo, sistema, línea, creador, planes, última ejecución), ejecuciones por equipo/criticidad, resumen                                                                                                                                                      | `top-tasks` por línea (limit 100)                                        |
| 03  | Planes validados por revisor              | Detecta `validations` del detalle (`GET /plans/{id}`) de cada plan accesible (`GET /plans` o, para operario, `GET /operators/me/plans`); sin `GET /users?occupation=technician` ni `/reports/validated-plans` en JSON; filtro por línea y fecha de validación en cliente                                                                     | Tabla con plan enlazado, línea, creador, criticidad, revisor, fecha, observaciones, estado; barras por revisor; resumen                                                                                                                                                                                                | `validated-plans` por revisor presente                                   |
| 04  | Desempeño de operarios                    | Con acceso a `/plans`: planes finales + detalle + intervenciones + asignaciones (corte por fecha). Si falla (operario), usa `GET /operators/me/plans` + `operator-performance` JSON por plan; `operatorId` usa el nombre y `taskCompliance` queda `null`                                                                                     | Tabla por plan/operario/criticidad (intervenciones, cumplidas, cumplimiento, tareas cumplidas), barras por criticidad, resumen                                                                                                                                                                                         | `operator-performance` por plan presente                                 |
| 05  | Desempeño por plan                        | `/reports/lines-comparison` (acotado por líneas visibles) + detalle de cada plan; corte por fecha de creación                                                                                                                                                                                                                                | Tarjetas por plan (estado, creador, cobertura, motivos de desequilibrio, tareas por sistema/criticidad, pastel por tipo y por sistema) + tabla plan-sistema; si el rol no puede leer el detalle de un plan (operario), se muestran los totales por sistema del reporte sin desglose de criticidad ni fecha de creación | `lines-comparison`                                                       |
| 06  | Criticidad, cumplimiento y reinspecciones | Admin y jefe (sin `lineIds`): planes finales + intervenciones + reinspecciones + operarios de línea + turnos (`/users?occupation=operator` solo admin). Técnico y operario (con `lineIds`): reportes JSON `criticality-performance`, `top-non-compliance` y `reinspection-vs-shift` del backend (que ya aplican visibilidad por rol y línea) | Por línea: cumplimiento global, Pearson, bullets por criticidad, barras por tipo, top 10 incumplimiento, brecha de reinspección vs promedio de turno; resumen                                                                                                                                                          | `criticality-performance`, `top-non-compliance`, `reinspection-vs-shift` |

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

| Fase | Alcance                                                             | Estado documentado                                                                                                                                                   |
| ---- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0–1  | Infraestructura Docker, configuración, CI, esquema inicial, Alembic | Implementado; migración y pruebas de integración pendientes de ejecutar contra BD real; falta script seed (F1-11) y actualizar informe (F1-10).                      |
| 2    | Seguridad, usuarios, roles, autorización por línea (RF35–RF37)      | Implementado; pendientes: revocar tokens, límite de intentos de login, recuperar contraseña, flujo de login/401/403 en frontend (ya resuelto en el frontend actual). |
| 3    | Líneas, equipos, tareas (RF1–RF8, RF41)                             | Implementado; pendientes: detección de duplicados por similitud, historial de estados operativos, `SECRET_KEY` segura fuera de desarrollo.                           |
| 4    | Generación, validación y revisión de planes (RF9–RF16)              | Implementado; decisiones de validación/revisión y estrategia marcadas como propuestas en docs (implementadas en código).                                             |
| 5    | Asignación, ejecución y reinspecciones (RF17–RF24)                  | Implementado; decisiones confirmadas; pruebas de integración pendientes contra PostgreSQL real.                                                                      |
| 6    | Sensores MongoDB y estado operativo con Redis (RF38–RF42)           | Implementado; pendientes: autenticación por clave API para sensores, agregados precalculados si crece el volumen, pruebas de integración con servicios reales.       |
| 7    | Reportes y consultas (RF25–RF34)                                    | Implementado; pendientes: confirmar decisiones propias de reportes, agregados precalculados, pruebas de integración.                                                 |
| 8    | Cierre                                                              | Pendiente según la documentación previa.                                                                                                                             |

> Esta tabla refleja lo indicado en la documentación previa del equipo; en esta auditoría
> no se ejecutaron las pruebas de integración del backend (requieren Docker/PostgreSQL/
> MongoDB/Redis). Solo se ejecutaron las validaciones del frontend indicadas en
> [`audit-report.md`](./audit-report.md).

---

<!-- ===== Capítulo 13: data-flows.md ===== -->

# Flujos de datos

Diagramas de secuencia y de flujo de los procesos principales, construidos a partir del
código real (frontend y endpoints del backend).

## 1. Arranque de la aplicación y restauración de sesión

```mermaid
sequenceDiagram
    participant B as Navegador (index.html)
    participant M as main.tsx
    participant R as Router (routeTree.gen)
    participant GS as getActiveSession()
    participant L as AuthenticatedLayout
    participant S as AppShell

    B->>M: carga módulo
    M->>M: getRouter(); new QueryClient()
    M->>R: render QueryClientProvider > RouterProvider + ToastViewport
    R->>GS: navegación a ruta protegida → beforeLoad
    GS->>GS: lee sessionStore + token sessionStorage + expiresAt
    alt sesión/token inválidos o expirados
        GS-->>R: null (y limpia token/sesión si existían)
        R-->>B: redirect /login
    else válidos
        GS-->>R: Session
        R->>L: render AuthenticatedLayout
        L->>L: useMatches → permiso de la ruta más específica
        L->>S: AppShell > PermissionGate(permiso)
        S->>S: efectos: título, atajo "/", intervalo 60 s, evento 401
        S-->>B: página + consultas TanStack Query
    end
```

## 2. Login y carga de permisos por línea

```mermaid
flowchart TD
    A[Usuario envía LoginPage] --> B{validateForm loginRequestSchema}
    B -- inválido --> B1[Errores por campo]
    B -- válido --> C[useLogin → authUseCases.login → AuthService.login]
    C --> D[POST /auth/login auth=false]
    D -- 401 --> E[InvalidCredentialsError → mensaje genérico]
    D -- otra red/HTTP --> F[ApiError / NetworkError / TimeoutError]
    D -- 200 --> G[guardar access_token en sessionStorage]
    G --> H[GET /auth/me]
    H --> I{occupation}
    I -- technician --> J[GET /technicians/me/authorizations<br/>lineIds + generateLineIds + validateLineIds]
    I -- operator --> K[GET /operators/me/lines<br/>lineIds]
    I -- boss/admin --> L[GET /lines?limit=200<br/>lineIds]
    J --> M[Session: user + issuedAt + expiresAt]
    K --> M
    L --> M
    J -. error .-> N[lineIds: [] sin invalidar sesión]
    K -. error .-> N --> M
    L -. error .-> N --> M
    M --> O[useSessionStore.setSession → persist sessionStorage]
    O --> P[toast + navigate /]
    H -- error --> Q[clearTokens y propaga error]
```

## 3. Petición autenticada, error y 401 global

```mermaid
sequenceDiagram
    participant C as Componente/Hook
    participant UC as Caso de uso
    participant S as Servicio (BaseHttpService)
    participant HC as HttpClient
    participant API as FastAPI
    participant AS as AppShell

    C->>UC: invoca operación
    UC->>S: método del repositorio
    S->>HC: get/post/... (auth=true)
    HC->>HC: lee token de sessionStorage
    HC->>API: request + Authorization: Bearer
    alt 2xx
        API-->>HC: JSON
        HC-->>S: AxiosResponse
        S->>S: validateSchema(Zod) + mapper
        S-->>UC: modelo de dominio
        UC-->>C: datos → caché TanStack Query
    else 401
        API-->>HC: 401 {"detail": ...}
        HC->>HC: clearTokens(); onSessionExpired()
        HC-->>AS: evento window "mantenia:session-expired"
        AS->>AS: clearPrivateState() + toast
        AS-->>C: navigate(/login)
        HC-->>S: throw SessionExpiredError
        S-->>C: error de mutación/consulta
    else 4xx/5xx
        API-->>HC: {"detail": "..."}
        HC-->>S: throw ApiError(status, detail)
        S-->>C: getErrorMessage(error) en formulario/toast/ErrorState
    else sin red / timeout
        HC-->>S: NetworkError / TimeoutError
    end
```

## 4. Mutación CRUD típica (catálogos)

```mermaid
sequenceDiagram
    participant F as Formulario modal
    participant H as Hook mutación (createCrudHooks)
    participant UC as Caso de uso
    participant S as Servicio
    participant API as API
    participant QC as QueryClient
    participant T as toastStore

    F->>F: submit → validateForm(schema, valores)
    alt inválido
        F-->>F: setFieldErrors(errors)
    else válido
        F->>H: mutateAsync(dto)
        H->>UC: create/update/remove
        UC->>UC: validateSchema(schema, dto)
        UC->>S: método
        S->>API: HTTP (POST/PATCH/DELETE)
        API-->>S: 200/201 JSON o 204
        alt éxito
            S-->>UC: modelo (o void)
            UC-->>H: resultado
            H->>QC: invalida keys.all + claves adicionales
            H-->>F: éxito
            F->>T: push toast de éxito
            F->>F: onClose()
        else error
            API-->>S: 4xx {"detail": "..."}
            S-->>H: ApiError
            H-->>F: error
            F->>F: setFormError(getErrorMessage(error)); modal abierto
        end
    end
```

## 5. Flujo completo de un plan (generación → ejecución → reportes)

```mermaid
flowchart LR
    T[Técnico] -->|POST /plans/generate<br/>parámetros| G[Plan generado<br/>status: generated / borrador]
    G -->|Técnico con can_validate<br/>POST /plans/{id}/validate| V[Plan validado<br/>status: validated / pendiente-revision]
    V -->|Jefe<br/>POST /plans/{id}/review approve| AP[Plan aprobado<br/>status: approved / aprobado]
    V -->|Jefe<br/>request_new_plan + criterios| RJ[Plan rechazado<br/>rejected / rechazado]
    AP -->|Admin<br/>POST /plans/{id}/assignments| AS[Plan asignado a operario(s)<br/>UI: asignado; se puede reasignar en approved/in_execution]
    AS -->|Operario asignado<br/>POST /plans/{id}/interventions| IE[Plan en ejecución<br/>in_execution / en-ejecucion]
    IE -->|Operario asignado / jefe / admin<br/>POST /plans/{id}/complete| CO[Plan completado<br/>completed / completado]
    IE -->|Operario autor de la intervención<br/>POST /interventions/{id}/reinspections| RP[Reinspección pending / pendiente]
    RP -->|Técnico autorizado en la línea<br/>POST /reinspections/{id}/resolve| RA[Reinspección attended / atendida]
    IE --> CR[Consumo en panel, líneas,<br/>operarios, turnos y reportes]
    CO --> CR
    RA --> CR
```

## 6. Generación de plan (frontend)

```mermaid
sequenceDiagram
    actor U as Técnico
    participant M as GeneratePlanModal
    participant LH as useLines
    participant PH as useGeneratePlan
    participant S as PlanService
    participant API as API
    participant R as Router

    U->>M: abre "Generar plan" (PlansPage, permiso plans.generate)
    M->>LH: carga líneas visibles
    M->>M: filtra por user.generateLineIds ?? []
    M->>M: selecciona línea, criticidad, total, cobertura, porcentajes
    U->>M: submit
    M->>M: validateForm(generatePlanSchema, ...)<br/>suma redondeada 99-101, cobertura ≤ total
    M->>PH: mutateAsync(dto)
    PH->>S: generatePlan(dto)
    S->>API: POST /plans/generate
    alt 201
        API-->>S: PlanDetail
        S->>API: GET /plans/{id} + intervenciones + asignaciones
        API-->>S: detalle completo
        S-->>PH: Plan mapeado
        PH->>PH: setQueryData(detalle) + invalida plans/dashboard
        M->>R: onCreated(plan) → /plans/$planId
    else 422/409/403
        API-->>S: {"detail": "..."}
        S-->>M: ApiError mostrado en el modal
    end
```

## 7. Asignación de plan

```mermaid
sequenceDiagram
    actor A as Administrador
    participant D as PlanDetailPage
    participant M as AssignPlanModal
    participant OH as useOperators
    participant PH as useAssignPlan
    participant API as API

    A->>D: "Asignar operarios" (canPlanAction assign: aprobado, asignado o en-ejecucion + plans.assign)
    D->>M: abre modal
    M->>OH: carga operarios (métricas incluidas)
    M->>M: compatibles = isActive && operator.lineIds.includes(plan.lineId)<br/>los de otras líneas se muestran no disponibles
    A->>M: selecciona operarios y confirma
    M->>M: validateForm(assignPlanFormSchema)
    loop por cada operario seleccionado
        M->>PH: mutateAsync({planId, operatorId, assignmentDate: localDateString()})
        PH->>API: POST /plans/{id}/assignments {id_operator, assignment_date}
        API-->>PH: 201 AssignmentRead (o 409/422)
        PH->>PH: onSuccess: setQueryData(detalle) + invalida plans/dashboard
    end
    M-->>D: toast y cierre
```

## 8. Ejecución: intervención y reinspección (vista del operario)

```mermaid
sequenceDiagram
    actor O as Operario
    participant EP as ExecutionPage / ExecutionPlanList
    participant IF as InterventionForm
    participant PI as PlanInterventionsPanel
    participant IM as InterventionReinspectionModal
    participant H as Hooks de ejecución
    participant API as API

    EP->>H: useExecutionPlans(scope) → GET /operators/me/plans + detalle + intervenciones + /reinspections
    EP->>EP: selecciona plan (search.plan / primer no completado) y tarea (reducer)
    O->>IF: elige resultado y escribe notas
    IF->>IF: validateForm(recordInterventionSchema)
    IF->>H: useRecordIntervention.mutateAsync
    H->>API: POST /plans/{id}/interventions {id_task, result, observations}
    API-->>H: 201 InterventionRead (primera → plan in_execution)
    H->>H: invalida execution, plans, reports
    IF-->>EP: onRecorded → reducer avanza a la siguiente tarea pendiente
    EP->>H: refetch de plan/intervenciones
    O->>PI: "Solicitar reinspección" sobre una intervención propia
    PI->>IM: abre modal
    IM->>H: useSupportTechnicians(planId) → candidatos del detalle del plan
    O->>IM: motivo + técnico de apoyo opcional
    IM->>H: useRequestInterventionReinspection.mutateAsync
    H->>API: POST /interventions/{id}/reinspections {reason, id_additional_technician?}
    API-->>H: 201 ReinspectionRead (status pending)
    H->>H: invalida execution, reports
```

## 9. Cierre de plan y resolución de reinspección

```mermaid
flowchart TD
    A[Plan en ejecución] --> B{¿Quién cierra?}
    B -- Operario --> C[Botón "Cerrar plan" en ExecutionPage<br/>visible si canExecuteAction complete]
    B -- Jefe/Admin --> D[Acción "Cerrar plan" en ExecutionOverviewTable]
    C --> E[useCompletePlan → POST /plans/{id}/complete]
    D --> E
    E -- 200 --> F[Plan completed; invalida execution/plans/reports; toast]
    E -- 409/403 --> G[Toast de error con detail]

    H[Reinspección pending] --> I{¿Quién resuelve?}
    I -- Técnico --> J[ReinspectionsPage o ActiveReinspectionsPanel<br/>"Registrar resultado"]
    J --> K[ResolveReinspectionModal: confirmed / corrected / discarded]
    K --> L[useResolveReinspection → POST /reinspections/{id}/resolve]
    L -- 200 --> M[Status attended + manual_result; invalida execution/reports]
    L -- 409/403/422 --> N[Error mostrado en modal]
```

## 10. Sensores: monitoreo en vivo, simulación e ingesta

```mermaid
sequenceDiagram
    participant SP as SensorsPage / useReadingsWorkspace
    participant SIM as useSensorAutoSimulation
    participant LS as useLiveSensors
    participant SER as SensorService
    participant RS as SensorReadingService
    participant HS as liveHistoryStore
    participant API as FastAPI + MongoDB

    Note over SP,SIM: Simulación opt-in: por defecto enabled=false (no hay peticiones)
    U2[Usuario técnico/admin] ->> SP: pulsa "Simular lecturas"
    SP->>SIM: useSensorAutoSimulation(true) (solo si canManageSensors)
    loop cada 1000 ms mientras simulation=true
        SIM->>RS: ingestReadings(systemId, buildSimulatedReadings(systemId, now)) × todos los sistemas
        RS->>API: POST /equipment/{id}/readings {readings: [temp, vib, presión]}
        API-->>RS: {accepted, duplicates, rejected}
    end
    U2->>SP: pulsa "Detener simulación"
    SP->>SIM: useSensorAutoSimulation(false) → detiene el bucle

    Note over SP,API: Monitoreo en vivo (/sensors)
    loop cada 1000 ms mientras haya sistema enfocado
        SP->>LS: useLiveSensors({systemId, lineId})
        LS->>SER: getLive({systemId})
        SER->>API: GET /equipment/{id}/readings?limit=100
        API-->>SER: últimas lecturas
        SER-->>LS: LiveSensorSnapshot (última por tipo + estado + umbral)
        LS->>HS: record(filterKey, systemId, snapshot)
        HS-->>SP: últimos 60 puntos (useSyncExternalStore)
    end

    Note over SP,API: Lecturas y estado (/sensors/readings)
    Note over SP: El operario se redirige desde /sensors y solo ve estado operativo
    SP->>RS: listSystemReadings / stats / rejected / status (según filtros y permisos)
    RS->>API: GET /equipment/{id}/readings* | /status | /lines/{id}/equipment-status
    API-->>RS: DTOs validados → modelo (lineSystems usa todos los lineIds del equipo)
    SP->>RS: handleIngest (lote manual validado) → POST /equipment/{id}/readings
    SP->>RS: handleUpdateStatus → PUT /equipment/{id}/status + GET /status
    API-->>RS: SystemOperationalStatus (source cache/database)
```

## 11. Reportes: consulta y exportación PDF

```mermaid
sequenceDiagram
    actor U as Usuario (cualquier rol con reports.view)
    participant P as Página de reporte
    participant RP as useReportPage
    participant RH as Hook de consulta / useReportContext
    participant RS as ReportService
    participant RG as ReportGateway
    participant API as API

    U->>P: elige línea y periodo (30/90/365)
    P->>RP: render con config (kind, useReport, initialSort, buildPdfContext)
    RP->>RH: useReport(lineId, days) → filter { days, lineId?, lineIds? }
    Note over RH: useReportContext añade lineIds=user.lineIds para técnico/operario;<br/>admin/jefe no lo añaden (ven todas las líneas)
    RH->>RS: getXxx(filter)
    RS->>RG: resolveLines(lineId, filter.lineIds) → GET /lines?limit=200 (acota a líneas visibles)
    alt reporte 01
        RS->>RG: fetchReport("line-plans" por línea) + "lines-comparison"
    else reporte 05
        RS->>RG: fetchReport("lines-comparison") + loadPlanDetails (si el rol puede)
    else reporte 03
        RS->>RG: loadAllPlanSummaries (o loadOperatorPlanSummaries si falla) + loadPlanDetails → validations
    else reportes 02/04/06 con acceso a /plans (admin/jefe, técnico)
        RS->>RG: loadAllPlanSummaries / loadPlanDetails / loadPlanInterventions / assignments / reinspections / operators
        RG->>API: GET /plans, /plans/{id}, /interventions, /assignments, /reinspections, /lines/{id}/operators, /users?occupation=operator (solo admin)
    else respaldo para roles sin /plans (operario) o reporte 06 con filter.lineIds
        RS->>RG: fetchReport("top-tasks" | "operator-performance" | "criticality-performance" | "top-non-compliance" | "reinspection-vs-shift")
        RS->>RG: loadOperatorPlanSummaries → GET /operators/me/plans (si aplica)
    end
    RG->>API: GET /reports/{kind}?format=json&...
    API-->>RG: Report genérico validado con Zod
    RG-->>RS: datos validados con Zod
    RS->>RS: cálculo/agregación en infrastructure/reports/* (corte por días en cliente)
    RS-->>P: modelo de reporte
    U->>P: "Exportar PDF"
    P->>RP: handleExportPdf()
    RP->>RP: getPdfStrategy(kind).buildRequests(contexto con lineIds/rows/sort)
    RP->>RG: exportPdfs(requests) → getReportPdf por petición
    RG->>API: GET /reports/{kind}?format=pdf&...
    API-->>RG: Blob PDF + Content-Disposition
    RG-->>P: descarga de archivo(s) + toast
```

## 12. Invalidación de caché tras mutaciones (resumen)

```mermaid
flowchart LR
    subgraph Catálogos
        L[Líneas] -->|invalida| DL[dashboard]
        SY[Sistemas] -->|invalida| DL
        TA[Tareas] -->|invalida| DL & RP[reports]
        OP[Operarios] -->|invalida| SH[shifts] & EX[execution] & DL
        TE[Técnicos] -->|invalida| DL
    end
    subgraph Operación
        PL[Planes] -->|setQueryData detalle + invalida| PLK[plans] & DL
        EJ[Ejecución: intervención/cierre] -->|invalida| EXK[execution] & PLK & RP
        RI[Reinspecciones] -->|invalida| EXK & RP
        SEN[Ingesta sensores] -->|invalida| SR[sensor-readings] & SK[sensors] & SYK[systems]
        EST[Estado operativo] -->|invalida| SRK[status] & SYK & SK & DL
    end
```

---

<!-- ===== Capítulo 14: dependencies.md ===== -->

# Dependencias, scripts y entorno

Información extraída de `package.json` (frontend y raíz), `requirements*.txt`,
`pyproject.toml`, `docker-compose.yml`, `.env.example` y configuración de herramientas.

## 1. Frontend (`apps/frontend/gestion-planes-mantenimiento/package.json`)

### 1.1 Scripts npm

| Script          | Comando                 | Uso                                                                                                                                      |
| --------------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `dev`           | `vite`                  | Servidor de desarrollo (por defecto puerto 5173).                                                                                        |
| `build`         | `tsc -b && vite build`  | Verificación de tipos y build de producción a `dist/`.                                                                                   |
| `lint`          | `oxlint`                | Linter (configuración en `.oxlintrc.json`).                                                                                              |
| `test`          | `vitest run`            | Suite de pruebas una vez.                                                                                                                |
| `test:watch`    | `vitest`                | Pruebas en modo watch.                                                                                                                   |
| `test:coverage` | `vitest run --coverage` | Cobertura V8 con umbrales (statements 85, branches 80, functions 85, lines 85) y reportes `text`, `json-summary`, `html` en `coverage/`. |
| `typecheck`     | `tsc -b`                | Verificación de TypeScript (project references).                                                                                         |
| `preview`       | `vite preview`          | Sirve el build de producción.                                                                                                            |

### 1.2 Dependencias de producción

| Paquete                  | Versión declarada | Uso real en el código                                                                                           |
| ------------------------ | ----------------- | --------------------------------------------------------------------------------------------------------------- |
| `react`                  | `^19.3.1`         | UI (componentes, hooks).                                                                                        |
| `react-dom`              | `^19.3.1`         | Render (`createRoot`, `createPortal`).                                                                          |
| `@tanstack/react-router` | `^1.170.46`       | Router file-based, `Link`, `useNavigate`, `useSearch`, `useParams`, `useRouterState`, `useMatches`, `redirect`. |
| `@tanstack/react-query`  | `^5.108.4`        | `QueryClient`, `QueryClientProvider`, `useQuery`, `useMutation`, `useQueryClient`.                              |
| `axios`                  | `^1.22.0`         | Cliente HTTP (`HttpClient`).                                                                                    |
| `zod`                    | `^4.6.7`          | Validación de entorno, respuestas API, formularios y casos de uso.                                              |
| `zustand`                | `^5.1.0`          | Stores `sessionStore` (con `persist`), `toastStore`, `uiStore`.                                                 |
| `lucide-react`           | `^1.87.0`         | Iconos de toda la interfaz.                                                                                     |

### 1.3 Dependencias de desarrollo

| Paquete                                                                              | Versión declarada                           | Uso                                                                                                    |
| ------------------------------------------------------------------------------------ | ------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `typescript`                                                                         | `~7.0.2`                                    | Tipado y `tsc -b` (TS 7 nativo).                                                                       |
| `vite`                                                                               | `^8.3.6`                                    | Bundler y servidor de desarrollo.                                                                      |
| `@vitejs/plugin-react`                                                               | `^6.1.2`                                    | Plugin React (transformación).                                                                         |
| `@rolldown/plugin-babel` + `@babel/core` + `babel-plugin-react-compiler`             | `^0.3.0` / `^7.29.7` / `^1.0.0`             | React Compiler en el build (`reactCompilerPreset()`).                                                  |
| `@tanstack/router-plugin`                                                            | `^1.170.0`                                  | Generación de `routeTree.gen.ts` y code splitting por ruta.                                            |
| `oxlint`                                                                             | `^1.90.0`                                   | Linter.                                                                                                |
| `vitest` + `@vitest/coverage-v8`                                                     | `^5.1.2`                                    | Runner de pruebas y cobertura.                                                                         |
| `jsdom`                                                                              | `^31.3.0`                                   | Entorno DOM para pruebas.                                                                              |
| `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom` | `^16.3.3` / `^14.6.15` / `^8.0.0`           | Pruebas de componentes y hooks.                                                                        |
| `fast-check`                                                                         | `^4.11.0`                                   | Pruebas basadas en propiedades (usado en `validationProperties.test.ts` y `domain.test.ts`/`reports`). |
| `msw`                                                                                | `^3.0.11`                                   | Mock Service Worker (declarado; las pruebas revisadas mockean servicios/hooks con `vi.mock`).          |
| `@types/node`, `@types/react`, `@types/react-dom`, `@types/babel__core`              | `^24.19.2`, `^19.3.0`, `^19.3.0`, `^7.20.5` | Tipos.                                                                                                 |

### 1.4 Configuración TypeScript / lint / test

- `tsconfig.json` referencia `tsconfig.app.json` y `tsconfig.node.json`.
- `tsconfig.app.json`: `target es2023`, `lib ["ES2023","DOM"]`, `module esnext`,
  `moduleResolution bundler`, `jsx react-jsx`, `verbatimModuleSyntax`, `noEmit`,
  `noUnusedLocals`, `noUnusedParameters`, `erasableSyntaxOnly`,
  `noFallthroughCasesInSwitch`, alias `#/* → ./src/*`.
- `.oxlintrc.json`: plugins `react`, `typescript`, `oxc`; `react/rules-of-hooks: error`;
  `react/only-export-components: warn` (permite exports constantes).
- `vitest.config.ts`: `environment: "jsdom"` con URL `http://localhost:8000/`,
  `globals: false`, `setupFiles: ["./src/test/setup.ts"]`,
  `include: ["src/**/*.{test,spec}.{ts,tsx}"]`, `restoreMocks`, `mockReset`,
  `unstubGlobals`, `unstubEnvs`; alias `#`.
- `vite.config.ts`: `tanstackRouter({ target: "react", autoCodeSplitting: true })`,
  `react()`, `babel({ presets: [reactCompilerPreset()] })`, `resolve.tsconfigPaths: true`.

### 1.5 Dependencia en la raíz del repositorio

`repo_IS_BD2_equipo_CELL/package.json` declara únicamente
`"dependencies": { "axios": "^1.22.0" }` con su `package-lock.json`, separado del
`package.json` del frontend (que también declara `axios`). No hay scripts ni workspace en
la raíz; el frontend debe instalarse y ejecutarse desde
`apps/frontend/gestion-planes-mantenimiento`. Es una duplicación de configuración a
limpiar en el futuro (ver [`audit-report.md`](./audit-report.md)).

## 2. Backend (`apps/backend`)

### 2.1 Dependencias de ejecución (`requirements.txt`)

| Paquete             | Restricción | Para qué                                                        |
| ------------------- | ----------- | --------------------------------------------------------------- |
| `fastapi`           | `>=0.115`   | Framework HTTP, inyección de dependencias, OpenAPI.             |
| `uvicorn[standard]` | `>=0.30`    | Servidor ASGI.                                                  |
| `pydantic-settings` | `>=2.4`     | Configuración desde entorno/`.env`.                             |
| `email-validator`   | `>=2.1`     | Validación de correos en Pydantic.                              |
| `sqlalchemy`        | `>=2.0`     | ORM y consultas síncronas.                                      |
| `psycopg[binary]`   | `>=3.2`     | Driver PostgreSQL (forzado por `Settings._use_psycopg_driver`). |
| `alembic`           | `>=1.13`    | Migraciones.                                                    |
| `pymongo`           | `>=4.8`     | Acceso síncrono a MongoDB.                                      |
| `redis`             | `>=5.0`     | Cliente Redis (caché de estado).                                |
| `pyjwt`             | `>=2.8`     | JWT HS256.                                                      |
| `bcrypt`            | `>=4.1`     | Hash de contraseñas (con SHA-256 + Base64 previo).              |
| `reportlab`         | `>=4.2`     | Generación de PDFs de reportes.                                 |

### 2.2 Dependencias de desarrollo (`requirements-dev.txt`)

`pytest>=8`, `pytest-cov`, `httpx`, `testcontainers[postgres,mongodb,redis]>=4`, `ruff`,
`mypy`, `pre-commit`.

### 2.3 Configuración de calidad (`pyproject.toml`)

- Ruff: `line-length = 100`, `target-version = "py312"`, reglas `E, F, I, B, UP, D`
  (docstrings obligatorios, convención Google); excluye `alembic/versions`; ignora `D`
  en tests, migraciones y alembic; `B008` permite `Depends/Query/Security`; `UP` ignorado
  en `app/models/*` por anotaciones de `relationship()`.
- mypy: `python_version = "3.12"`, `ignore_missing_imports = true` (solo `app`, no
  `tests`).
- pytest: `testpaths = ["tests"]`, marker `integration` (requiere Docker).
- Pre-commit (`.pre-commit-config.yaml`): `ruff --fix`, `ruff-format` sobre
  `^apps/backend/`, `check-yaml`, `check-added-large-files`, `trailing-whitespace` y
  `end-of-file-fixer` en backend.
- CI (`.github/workflows/backend-ci.yml`): en `pull_request`/`push` a `master`/`develop`
  (sin filtro de rutas), job `test` en `ubuntu-latest` con Python 3.12: instala
  `requirements-dev.txt`, ejecuta `ruff check .`, `ruff format --check .`, `mypy app`,
  `pytest --cov=app`. **No existe workflow de CI para el frontend** (lint, typecheck,
  tests y build del frontend no se ejecutan en GitHub Actions).

## 3. Infraestructura y servicios (`docker-compose.yml`)

| Servicio   | Imagen                                                     | Puertos                                | Notas                                                                                                                                                                                                                     |
| ---------- | ---------------------------------------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `postgres` | `postgres:16`                                              | `${POSTGRES_HOST_PORT:-5433}:5432`     | Volumen `pgdata`, healthcheck `pg_isready`; credenciales desde `.env`/valores por defecto. El host 5433 evita chocar con PostgreSQL local en 5432; dentro de Docker la API usa `postgres:5432`.                           |
| `mongo`    | `mongo:7`                                                  | `${MONGO_HOST_PORT:-27018}:27017`      | Volumen `mongodata`, healthcheck `mongosh ping`; dentro de Docker la API usa `mongo:27017`.                                                                                                                               |
| `redis`    | `redis:7`                                                  | `${REDIS_HOST_PORT:-6380}:6379`        | Healthcheck `redis-cli ping`; dentro de Docker la API usa `redis://redis:6379/0`.                                                                                                                                         |
| `api`      | build `./apps/backend`                                     | `8000:8000`                            | `env_file: .env`, URLs internas a `postgres`/`mongo`/`redis`, comando `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload`, volúmenes de `app/` y `alembic/`, healthcheck en `/health`, depende de servicios healthy. |
| `frontend` | build `./apps/frontend/gestion-planes-mantenimiento`      | `3000:80`                              | Imagen multi-stage: `node:24-alpine` ejecuta `npm ci` y `npm run build` con el build arg `VITE_API_URL`; `nginx:1.27-alpine` sirve `dist/`. `nginx.conf` aplica fallback del SPA (`try_files ... /index.html`) y caché a `/assets/`; `.dockerignore` excluye `node_modules`, `dist`, `.tanstack`, `coverage`. Depende de `api` healthy. |

## 4. Variables de entorno

### 4.1 Raíz / backend (`.env.example`)

| Variable                                              | Valor de ejemplo                                                              | Uso                                                                   |
| ----------------------------------------------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | `postgres` / `postgres` / `sistema_mantenimiento`                             | Inicialización de PostgreSQL y URLs de Docker Compose.                |
| `POSTGRES_HOST_PORT` / `MONGO_HOST_PORT` / `REDIS_HOST_PORT` | `5433` / `27018` / `6380`                                               | Puertos del host publicados por `docker-compose.yml` para las bases (opcionales; dentro de Docker se usan los nombres de servicio). |
| `POSTGRES_DATABASE_URL`                               | `postgresql+psycopg://postgres:postgres@localhost:5433/sistema_mantenimiento` | Conexión SQLAlchemy para la API local (Docker la sobrescribe a host `postgres`). |
| `MONGO_DB_URL`                                        | `mongodb://localhost:27018`                                                   | MongoDB para la API local (Docker: `mongodb://mongo:27017`).          |
| `MONGO_DB_NAME`                                       | `mantenimiento`                                                               | Base de MongoDB.                                                      |
| `REDIS_URL`                                           | `redis://localhost:6380/0`                                                    | Redis para la API local (Docker: `redis://redis:6379/0`).             |
| `APP_ENV`                                             | `development`                                                                 | `development`/`test` admiten la clave por defecto; otros valores exigen una `SECRET_KEY` propia de al menos 32 caracteres. |
| `SECRET_KEY`                                          | `change_this_secret_key`                                                      | Firma JWT; **cambiar en entornos no locales** (mínimo 32 caracteres). |
| `ALGORITHM`                                           | `HS256`                                                                       | Algoritmo JWT.                                                        |
| `ACCESS_TOKEN_EXPIRE_MINUTES`                         | `60`                                                                          | Expiración del token de acceso.                                       |
| `CORS_ORIGINS`                                        | `http://localhost:3000,http://localhost:5173`                                 | Orígenes permitidos (separados por comas).                            |
| `VITE_API_URL`                                        | `http://localhost:8000`                                                       | URL pública de la API que `docker compose` pasa como build arg al frontend. |

`Settings` lee, en este orden de prioridad (el último gana): `<raíz>/.env`,
`apps/backend/.env` y variables de entorno reales. `_use_psycopg_driver` convierte
`postgresql://`/`postgres://` a `postgresql+psycopg://`.

### 4.2 Frontend

| Variable       | Valor por defecto       | Uso                                                                                 |
| -------------- | ----------------------- | ----------------------------------------------------------------------------------- |
| `VITE_API_URL` | `http://localhost:8000` | URL base de la API; se valida con Zod al cargar el módulo (`shared/config/env.ts`). |

Vite incrusta `VITE_API_URL` en el bundle durante el build. En Docker se pasa como `ARG` desde
`docker-compose.yml` (`VITE_API_URL` del `.env` raíz o `http://localhost:8000` por defecto); si
cambia la URL pública de la API hay que reconstruir el frontend (`docker compose up --build -d`).
Dentro del frontend no hay `.env.example` propio.

## 5. Entorno verificado

| Herramienta     | Versión usada durante la auditoría                                |
| --------------- | ----------------------------------------------------------------- |
| Node.js         | v24.21.0                                                          |
| npm             | 11.19.0                                                           |
| SO              | Windows (PowerShell)                                              |
| Python / Docker | No ejecutados en la auditoría inicial; los archivos Docker del frontend se añadieron y el `docker-compose.yml` se validó como YAML, pero `docker compose up` no se ejecutó porque Docker no estaba instalado en el entorno. |

---

<!-- ===== Capítulo 15: audit-report.md ===== -->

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
documentación histórica `docs/\*\*`, no se añadieron dependencias y se actualizó toda la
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

| Comprobación                                            | Resultado         | Evidencia / observaciones                                                                                                                                                                                                                                                             |
| ------------------------------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Imports apuntan a archivos existentes                   | OK                | `tsc -b` y escaneo de imports locales: 0 imports locales sin resolver (salvo `routeTree.gen` generado).                                                                                                                                                                               |
| Exportaciones coinciden con imports                     | OK                | `tsc -b` sin errores; no hay exports huérfanos.                                                                                                                                                                                                                                       |
| Componentes reciben props correctas                     | OK                | `tsc -b` (props tipadas) y 853 pruebas de componentes/hooks en verde.                                                                                                                                                                                                                 |
| Hooks usados correctamente                              | OK                | `oxlint` con `react/rules-of-hooks: error` sin avisos; hooks de datos siempre dentro de `QueryClientProvider` (o `createTestQueryClient` en pruebas).                                                                                                                                 |
| Servicios llamados desde los lugares correctos          | OK                | Páginas → hooks → casos de uso → servicios → `HttpClient`; no hay llamadas directas a Axios fuera de `shared/http` y servicios.                                                                                                                                                       |
| Rutas apuntan a páginas existentes                      | OK                | `routes/-routes.test.ts` y `routes/-routePages.test.tsx`; todas las rutas del árbol montan componentes existentes.                                                                                                                                                                    |
| Providers envuelven a los componentes que los necesitan | OK                | `QueryClientProvider` en `main.tsx`; `RouterProvider`; `ExecutionProvider` en `ExecutionPage`; `ReadingsProvider` en `SensorsReadingsPage`; `ToastViewport` global.                                                                                                                   |
| Tipos compatibles entre módulos                         | OK                | `tsc -b` sin errores; `verbatimModuleSyntax` obliga a imports de tipo explícitos.                                                                                                                                                                                                     |
| Respuestas del backend procesadas correctamente         | OK con salvedades | Todas las respuestas pasan por Zod; los reportes usan ahora los JSON del backend cuando el rol no puede leer planes y el detalle de validaciones para el reporte 03; quedan aproximaciones documentadas (campos ausentes en algunos JSON para técnico/operario, topes de paginación). |
| Formularios conectados con su validación                | OK                | Todos los formularios usan `validateForm` + esquema Zod y muestran errores por campo/general; los casos de uso revalidan con `validateSchema`.                                                                                                                                        |
| Carga/actualización/eliminación conectadas              | OK con salvedades | CRUD de catálogos completo; en planes no hay edición/borrado (no existe en backend); en operarios/técnicos la “eliminación” es baja lógica; los técnicos sincronizan autorizaciones por línea; en reportes y panel hay consultas derivadas.                                           |
| Dependencias circulares                                 | OK                | 0 ciclos detectados en el grafo de imports de `src/`.                                                                                                                                                                                                                                 |
| Componentes/servicios importantes desconectados         | OK                | No se encontraron archivos muertos; `GET /tasks` del backend no se usa (decisión documentada); algunos endpoints del backend no tienen UI (§4.4).                                                                                                                                     |
| Pruebas                                                 | OK                | 56 archivos / 853 pruebas en verde.                                                                                                                                                                                                                                                   |
| Lint / tipos / build                                    | OK                | `oxlint` 0 avisos, `tsc -b` 0 errores, `vite build` exitoso.                                                                                                                                                                                                                          |

## 4. Hallazgos

Los hallazgos se detectaron en la auditoría inicial (fase 1, solo documentación). La
columna **Estado** refleja la situación tras la fase 2 de alineación de la UI con el
backend.

### 4.1 Correcciones necesarias (errores o riesgos reales)

| ID   | Hallazgo                                                                                                                                                                                                                                                                       | Ubicación                                                                                                                                                                      | Causa                                                                                                                                                                | Impacto                                                                                                                                                                                                                     | Estado y resolución                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| N-01 | **Simulación automática de sensores escribe datos reales**: al abrir `/sensors` o `/sensors/readings` con rol técnico/admin se envían lecturas simuladas de todos los sistemas cada segundo a MongoDB.                                                                         | `features/sensores/presentation/hooks/useSensorAutoSimulation.ts`, `SensorsPage.tsx`, `useReadingsWorkspace.ts`                                                                | Funcionalidad de demo pensada para alimentar las gráficas en vivo.                                                                                                   | Contamina el histórico real, distorsiona estadísticas/criticidad/reportes y genera una petición por sistema y segundo.                                                                                                      | **Resuelto.** `useSensorAutoSimulation(enabled = false)` es opt-in; solo técnico/admin ven el botón “Simular lecturas”/“Detener simulación” y las lecturas se envían únicamente mientras esté activo. `useReadingsWorkspace(simulationEnabled = false)` propaga el estado.                                                                                                                                                                                           |
| N-02 | **El reporte 03 (validaciones) falla para no administradores por diseño de datos**: `ValidatedPlansReport` carga técnicos con `GET /users?occupation=technician` (solo admin) y el resto de reportes dependen de `/plans` y `/plans/{id}` que el operario no puede leer.       | `features/reports/infrastructure/services/ReportGateway.ts`, `reports/validatedPlansReport.ts`                                                                                 | El frontend restringía `/reports` a admin (`reports.view`), por lo que no se manifestaba.                                                                            | Al habilitar `reports.view` a jefe/técnico/operario, los reportes fallarían o saldrían vacíos.                                                                                                                              | **Resuelto.** El reporte 03 deriva de `validations` del detalle de cada plan accesible (`GET /plans` o `GET /operators/me/plans` para operario) y ya no usa `/users?occupation=technician` ni `validated-plans` JSON; 02/04 usan `top-tasks`/`operator-performance` JSON como respaldo para el operario; 06 usa los tres JSON del backend (`criticality-performance`, `top-non-compliance`, `reinspection-vs-shift`) cuando hay `filter.lineIds` (técnico/operario). |
| N-03 | **Asignación de planes desde la UI queda bloqueada tras la primera asignación**: `PlanMapper` convierte `approved` + operarios asignados en estado visual `asignado`; `canPlanAction("assign")` solo permite asignar desde `aprobado`.                                         | `features/plans/infrastructure/mappers/PlanMapper.ts`, `features/plans/domain/state/planWorkflow.ts`, `PlanDetailPage.tsx`                                                     | El modelo visual con `asignado` no coincidía con el backend, que mantiene `approved` hasta la primera intervención y permite asignar en `approved` o `in_execution`. | El administrador no podía añadir un segundo operario ni reasignar desde la UI aunque el backend lo permita. Además, `PlanAssignmentPanel`/`PlanTasksPanel` solo mostraban responsable con un único operario (`assigneeId`). | **Resuelto.** `PLAN_TRANSITIONS` permite `assign` desde `aprobado`, `asignado` y `en-ejecucion`; `PlanAssignmentPanel` muestra la insignia “Asignado” sin conteos inventados y `PlanTasksPanel` muestra en “Responsables” todos los operarios asignados al plan.                                                                                                                                                                                                     |
| N-04 | **`AssignPlanModal` ofrece operarios inactivos y usa fecha UTC**: no filtraba `operator.isActive` y calculaba `assignmentDate` con `new Date().toISOString().slice(0,10)`.                                                                                                     | `features/plans/presentation/components/AssignPlanModal.tsx`                                                                                                                   | Filtro solo por `lineIds`; fecha tomada en UTC.                                                                                                                      | El backend rechaza operarios inactivos (422) y la fecha puede ser distinta a la local cerca de medianoche.                                                                                                                  | **Resuelto.** Filtra operarios activos, marca los de otras líneas como no disponibles, calcula la fecha local con `localDateString()` (`shared/utils/formatLocalDate.ts`) y el texto aclara que el backend solo asigna el plan.                                                                                                                                                                                                                                      |
| N-05 | **Pérdida de permisos por línea al editar técnicos**: `TechnicianMapper` reducía las autorizaciones a `canGenerate = every(...)` / `canValidate = every(...)` y `syncAuthorizations` aplicaba el mismo par booleano a todas las líneas.                                        | `features/technicians/infrastructure/mappers/TechnicianAPI.ts`, `TechnicianService.ts`, `TechnicianFormModal.tsx`                                                              | El modelo `Technician` no conservaba autorizaciones por línea.                                                                                                       | Un técnico con `can_generate` en una línea y `can_validate` en otra perdía esa granularidad al guardar; el formulario mostraba ambos checks marcados por defecto.                                                           | **Resuelto.** `Technician.authorizations` (`lineId`, `lineName`, `canGenerate`, `canValidate`) modela los permisos reales; `TechnicianFormModal` tiene casillas independientes por línea (“Autorizar/Generar/Validar <Línea>”); `TechnicianDetailModal` los muestra; `TechnicianService.syncAuthorizationEntries` solo hace `PUT`/`DELETE` en líneas nuevas, cambiadas o retiradas. El DTO agregado se mantiene por compatibilidad.                                  |
| N-06 | **El estado `cerrada` de reinspección no existe en el backend**: la UI definía `cerrada`, `ReinspectionAction = "resolve" \| "close"`, `canReinspectionAction("close")` y un filtro `cerrada` que `listCompatReinspections` cortaba devolviendo `[]`.                          | `features/execution/domain/entities/executionPlan.ts`, `executionWorkflow.ts`, `ExecutionService.ts`, `executionLabels.ts`                                                     | Evolución histórica del modelo de reinspecciones.                                                                                                                    | Estado muerto y filtro sin sentido; riesgo de asumir un cierre de reinspección que el backend no implementa.                                                                                                                | **Resuelto.** Eliminados `cerrada`/`close` de entidades, workflow, servicio, etiquetas y UI; estados `pendiente`/`atendida` y transición única `resolve` (`pendiente → atendida`); una reinspección está abierta solo en `pendiente`.                                                                                                                                                                                                                                |
| N-07 | **Filtro/visibilidad de líneas en sensores y panel**: `SensorService.getHistory` y `useReadingsWorkspace` usaban solo la primera línea del equipo (`system.lineId`); `DashboardService.loadLines()` no filtraba por `scope.lineIds`.                                           | `features/sensores/infrastructure/services/sensorService.ts`, `useReadingsWorkspace.ts`, `features/dashboard/infrastructure/services/DashboardService.ts`, `DashboardPage.tsx` | El backend permite equipos en varias líneas (`line_ids`) pero el frontend los reducía a la primera.                                                                  | Equipos multi-línea no aparecían en sus líneas secundarias; el panel de un técnico mostraba todas las líneas (con métricas vacías en las ajenas).                                                                           | **Resuelto.** `SensorService.getHistory`, `useReadingsWorkspace` (`lineSystems`) y las opciones de línea de `SystemsPage`/`SensorsPage` usan todos los `lineIds` del equipo (con compatibilidad con `lineId` primario); `DashboardService` filtra líneas y alertas por `scope.lineIds` salvo admin/jefe.                                                                                                                                                             |
| N-08 | **Acceso de UI desalineado con el backend en reportes y sensores**: `/reports` solo admin aunque el backend permite a todos los roles con alcance por línea; `/sensors` y `/sensors/readings` excluían al operario aunque el backend le permite consultar el estado operativo. | `shared/domain/auth/permissions.ts`, `routes/_authenticated/reports.tsx`, `routes/_authenticated/sensors/index.tsx`, `docs/reportes.md`, `docs/sensores-y-cache.md`            | Matriz de permisos de UI más restrictiva que el backend.                                                                                                             | Funcionalidades disponibles en la API no accesibles desde la SPA.                                                                                                                                                           | **Resuelto.** `reports.view` concedido a admin/jefe/técnico/operario y `sensors.view` al operario; `SensorsPage` redirige al operario a `/sensors/readings` donde solo ve estado operativo; los enlaces de lecturas/criticidad se condicionan a `canReadSensors`/`canReadSensorCriticality` (el operario ve “Ver estado operativo”); los reportes acotan líneas por rol.                                                                                             |

### 4.2 Mejoras recomendadas (rendimiento, mantenibilidad, UX)

| ID   | Hallazgo                                                                                                                                                                                                                                                                                                                                                                                                                   | Ubicación                                                                                                                                                                                   | Estado / recomendación                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R-01 | **Patrón N+1 generalizado**: planes, líneas, tareas, operarios, técnicos, turnos, ejecución y reportes consultan detalle/intervenciones/asignaciones por cada plan.                                                                                                                                                                                                                                                        | `PlanService`, `LineService`, `TaskService`, `OperatorService`, `TechnicianService`, `ShiftService`, `ExecutionService`, `ReportGateway`                                                    | **Pendiente.** Usar los filtros y paginación del backend (`/plans?id_line=&status=&limit=&offset=`), añadir endpoints de agregados o cargar en paralelo con límite de concurrencia; cachear catálogos estables con `staleTime` mayor. El reporte 03 añade una lectura de detalle por plan (ver §5.2 de `api-integration.md`).                                                                                                                                 |
| R-02 | **Topes silenciosos de 200 elementos** en listados de líneas, planes, equipos, usuarios y tareas, y filtros/paginación en cliente.                                                                                                                                                                                                                                                                                         | Servicios citados; páginas de catálogos y planes                                                                                                                                            | **Pendiente.** Paginar en servidor o implementar `getAllPages` (ya existe en `ExecutionService`/`ReportGateway`) en el resto de servicios; mostrar el total real.                                                                                                                                                                                                                                                                                             |
| R-03 | **Reportes recalculados en el cliente** (02, 04, 06 y partes de 01/03/05) con muchos fetch y lógica duplicada del backend.                                                                                                                                                                                                                                                                                                 | `features/reports/infrastructure/reports/*`                                                                                                                                                 | **Parcial.** El reporte 03 deriva del detalle de planes; 02/04/06 usan los JSON del backend según rol; admin/jefe siguen calculando 02/04/06 desde datos base. Migrar del todo a los JSON o unificar una sola fuente de verdad.                                                                                                                                                                                                                               |
| R-04 | **Duplicación de esquemas y lógica de carga** entre features: `operatorLinePlansSchema`, `planDetailSchema`, `interventionSchema` reaparecen en varios `*Api.schema.ts`; `loadLines`/`loadAllPlanSummaries` repetidos.                                                                                                                                                                                                     | `features/*/infrastructure/schemas`, `features/*/services`                                                                                                                                  | **Pendiente.** Extraer esquemas y clientes de recursos compartidos a `shared/` o a un módulo `api/` común.                                                                                                                                                                                                                                                                                                                                                    |
| R-05 | **Textos de UI desactualizados/imprecisos**: “Sesión JWT · acceso 8 h”; toast “quedó en revisión” al generar; badge “Aprobaciones” para validaciones técnicas; hint de tareas “solo equipos de líneas autorizadas”; notas de planes/detalle “demostración”/“pendientes de confirmación”; texto de asignación “las tareas se distribuyen de forma equilibrada”; “Datos calculados por el backend” en el índice de reportes. | `LoginPage.tsx`, `GeneratePlanModal.tsx`, `ValidatedPlansPage.tsx`, `TaskFormModal.tsx`, `PlansPage.tsx`, `PlanDetailPage.tsx`, `AssignPlanModal.tsx`, `ReportsIndexPage.tsx`, `Dashboard*` | **Resuelto.** Textos corregidos: login “vigencia definida por el servidor”; botón “Generar plan” y toast “borrador pendiente de validación”; insignia “Validaciones”; hint “Se listan todos los equipos registrados…”; notas de planes/detalle/panel alineadas con reglas reales; asignación aclara que solo se asigna el plan y usa fecha local; índice y páginas de reportes describen la fuente y alcance por rol; “Cumplimiento” sin “demo/demostrativo”. |
| R-06 | **Candidatos a técnico de apoyo aproximados**: se derivan de creadores de tareas y validadores del plan, no de autorizaciones de la línea; pueden incluir técnicos no autorizados o inactivos.                                                                                                                                                                                                                             | `ExecutionMapper.supportTechniciansFromDetail`                                                                                                                                              | **Pendiente.** Exponer en backend un endpoint de técnicos autorizados por línea (o usar `GET /lines/{id}/authorizations`) y filtrar activos.                                                                                                                                                                                                                                                                                                                  |
| R-07 | **Restricción extra en `ActiveReinspectionsPanel`**: ocultaba “Registrar resultado” si había técnico de apoyo con otro nombre, aunque el backend permite resolver a cualquier técnico autorizado de la línea.                                                                                                                                                                                                              | `ActiveReinspectionsPanel.tsx`                                                                                                                                                              | **Resuelto.** Eliminada la prop/restricción `userName`; cualquier técnico con `execution.resolveReinspection` puede resolver una reinspección pendiente, igual que en `ReinspectionsPage`.                                                                                                                                                                                                                                                                    |
| R-08 | **Validación de UI de `planWorkflow`**: `isLineAuthorizedForValidation` caía a `user.lineIds` si `validateLineIds` no estaba presente, lo que podía mostrar el botón de validar en líneas no autorizadas para validar.                                                                                                                                                                                                     | `features/plans/domain/state/planWorkflow.ts`                                                                                                                                               | **Resuelto.** Usa `validateLineIds ?? []`; sin `validateLineIds` no se asume autorización de validación. `GeneratePlanModal` usa igualmente `generateLineIds ?? []`.                                                                                                                                                                                                                                                                                          |
| R-09 | **Carga innecesaria de criticidad** para roles sin acceso en `useSystem`/`SystemDetailModal`.                                                                                                                                                                                                                                                                                                                              | `SystemService.getSystemById`, `SystemDetailModal.tsx`                                                                                                                                      | **Parcial.** `SystemsPage` solo pide criticidad con `canReadSensorCriticality` y los enlaces a lecturas se condicionan a `canReadSensors`; `useSystem`/`getSystemById` siguen consultando criticidad al abrir el detalle (403 absorbido → `null`).                                                                                                                                                                                                            |
| R-10 | **`PlanService.validatePlan`/`reviewPlan` envían propiedades `undefined`** en el cuerpo; `updateSystem`/`updateOperator`/`updateTechnician` podrían omitir campos vacíos.                                                                                                                                                                                                                                                  | `PlanService.ts`, servicios de catálogos                                                                                                                                                    | **Parcial.** `validatePlan`/`reviewPlan` ya construyen el payload solo con campos definidos; queda revisar `updateSystem`/`updateOperator`.                                                                                                                                                                                                                                                                                                                   |
| R-11 | **Calidad de datos**: `OperatorService.loadReinspections` solo lee la primera página de 200; `TechnicianService` no pagina; `/lines?limit=200` etc.                                                                                                                                                                                                                                                                        | Servicios                                                                                                                                                                                   | **Pendiente.** Reutilizar paginación completa; validar totales.                                                                                                                                                                                                                                                                                                                                                                                               |
| R-12 | **Configuración del repositorio**: `package.json` en la raíz declara solo `axios` (duplicado con el frontend) y no hay CI de frontend; `docker-compose.yml` no incluye frontend.                                                                                                                                                                                                                                           | raíz, `.github/workflows/backend-ci.yml`                                                                                                                                                    | **Pendiente.** Eliminar el `package.json`/lock de la raíz o convertirlo en workspace; añadir workflow de frontend (`npm ci`, `lint`, `typecheck`, `test`, `build`) y, si se desea, Dockerfile/servicio del frontend.                                                                                                                                                                                                                                          |
| R-13 | **`useSensorAutoSimulation` se invoca en dos sitios** (`SensorsPage` y `useReadingsWorkspace`), lo que duplicaría el bucle si ambos componentes coexistieran.                                                                                                                                                                                                                                                              | `SensorsPage.tsx`, `useReadingsWorkspace.ts`                                                                                                                                                | **Parcial.** Ambos puntos usan ahora `enabled` explícito con `false` por defecto y botón opt-in; sigue habiendo dos puntos de activación en páginas distintas. Mover la activación a un único punto si se unifican vistas.                                                                                                                                                                                                                                    |
| R-14 | **Duplicación de textos/etiquetas de estado**: `STATUS_ACCENT` repetido en `PlanBoard` y `PlanCard`; etiquetas de turno en `ShiftAPI` y `OperatorAPI`; `OperatorComplianceChart`/`EquipmentSeverityChart` recalculan máximos/ticks con lógica propia.                                                                                                                                                                      | archivos citados                                                                                                                                                                            | **Pendiente.** Centralizar en mapas compartidos (`shared/types/domain.ts` o utilidades de gráficos).                                                                                                                                                                                                                                                                                                                                                          |

### 4.3 Observaciones de documentación previa del backend (verificadas contra el código)

| Observación                                                                                                                                                                                                                                 | Evidencia                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| La clave de caché documentada en `docs/decisiones-backend.md` como `equipo:{id}` es en realidad `equipment:status:{id}` (como ya indica `docs/sensores-y-cache.md`).                                                                        | `apps/backend/app/services/status_cache.py` (`KEY_PREFIX = "equipment:status:"`).                              |
| Las decisiones de validación/revisión de planes y estrategia figuran como “Propuesta” en `docs/planes.md`, pero están implementadas en el código (`plan_generation.py`, `plan_states.py`, `generatePlanSchema`).                            | Código backend y frontend.                                                                                     |
| `docs/seguridad-y-usuarios.md` lista como pendiente el “flujo de login y manejo de 401/403 en el frontend (F2-12)”; el frontend actual ya lo implementa (`AuthService`, `HttpClient`, `AppShell`, `LoginPage`).                             | `features/auth/*`, `shared/http/httpClient.ts`, `app/layout/AppShell.tsx`.                                     |
| La documentación previa indica que las pruebas de integración y migraciones nunca se ejecutaron contra bases reales. No se contradice ni se verificó en esta auditoría (no se ejecutó Docker/Python).                                       | `docs/pendientes-fases-0-4.md`, `docs/reportes.md`, `docs/ejecucion-y-reinspecciones.md`.                      |
| Las notas de UI sobre estados “demostrativos” y “pendientes de confirmación” quedaron obsoletas frente a las reglas ya acordadas en la documentación del backend y se corrigieron en la fase 2.                                             | `PlansPage.tsx`, `PlanDetailPage.tsx`, `DashboardPage.tsx` vs `docs/planes.md` y `docs/decisiones-backend.md`. |
| La documentación previa describe la simulación de sensores como alimentación automática de gráficas; el backend no distingue lecturas simuladas de reales (todas se guardan en MongoDB), por lo que la UI la convirtió en opt-in explícita. | `docs/sensores-y-cache.md`, `useSensorAutoSimulation.ts`.                                                      |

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

| Archivo                              | Origen del contenido                                                                                                                       |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `README.md`                          | Índice y visión general (nuevo; actualizado con la alineación y 853 pruebas).                                                              |
| `architecture.md`                    | Arquitectura frontend + decisiones y reglas del backend (`docs/decisiones-backend.md`, `planes.md`, etc.).                                 |
| `project-structure.md`               | Estructura de ambos proyectos (nuevo + inventario de `docs/`).                                                                             |
| `routing.md`                         | Rutas, guards, permisos y search params (nuevo; matriz de acceso alineada).                                                                |
| `components.md`                      | Catálogo de componentes y jerarquías (nuevo).                                                                                              |
| `hooks.md`                           | Catálogo de hooks y claves de caché (nuevo).                                                                                               |
| `services.md`                        | Servicios frontend + resumen de servicios backend (nuevo).                                                                                 |
| `state-management.md`                | Zustand, TanStack Query, context/reducer, URL y store externo (nuevo).                                                                     |
| `api-integration.md`                 | Contrato HTTP, endpoints usados, inventario backend integrado de `docs/*.md`, brechas (nuevo + docs previos; §2.12 y §5 actualizadas).     |
| `authentication.md`                  | Auth frontend + `docs/seguridad-y-usuarios.md` integrado (matriz de permisos alineada).                                                    |
| `data-models.md`                     | `docs/modelo-de-datos.md` + `docs/sensores-y-cache.md` + modelos frontend (nuevo `authorizations`, `ReportFilter.lineIds`, sin `cerrada`). |
| `functional-modules.md`              | Funcionalidades frontend + reglas de fases 2–7 de `docs/*.md` + `docs/pendientes-fases-0-4.md` (secciones actualizadas con la alineación). |
| `data-flows.md`                      | Diagramas de secuencia/flujo (nuevo; flujos de reportes y simulación actualizados).                                                        |
| `dependencies.md`                    | `package.json`, `requirements*.txt`, `pyproject.toml`, compose, entorno y CI (sin cambios de dependencias).                                |
| `audit-report.md`                    | Este informe.                                                                                                                              |
| `documentacion-tecnica-unificada.md` | Concatenación de los documentos anteriores + anexo de los `docs/` originales del backend, regenerada tras la alineación.                   |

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

| Comando                                                            | Momento                  | Resultado real                                                                      | Observaciones                                                                                         |
| ------------------------------------------------------------------ | ------------------------ | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `npm run lint` (`oxlint`)                                          | Baseline (fase 1)        | **Exit 0**, sin avisos                                                              | —                                                                                                     |
| `npm run typecheck` (`tsc -b`)                                     | Baseline (fase 1)        | **Exit 0**                                                                          | —                                                                                                     |
| `npm test` (`vitest run`)                                          | Baseline (fase 1)        | **Exit 0** — 56 archivos, 842 pruebas                                               | —                                                                                                     |
| `npm run build` (`tsc -b && vite build`)                           | Baseline (fase 1)        | **Exit 0**                                                                          | Aviso informativo `[PLUGIN_TIMINGS]` preexistente.                                                    |
| `npm run lint`                                                     | Tras alineación (fase 2) | **Exit 0**, sin avisos                                                              | —                                                                                                     |
| `npm run typecheck`                                                | Tras alineación (fase 2) | **Exit 0**                                                                          | Incluye pruebas (`tsc -b`).                                                                           |
| `npm test` (`vitest run`)                                          | Tras alineación (fase 2) | **Exit 0** — **56 archivos, 853 pruebas aprobadas** (35,0 s en la última ejecución) | 11 pruebas nuevas; 0 fallos.                                                                          |
| `npm run build`                                                    | Tras alineación (fase 2) | **Exit 0** — construido en 7,6 s                                                    | El aviso `[PLUGIN_TIMINGS]` persiste (preexistente).                                                  |
| Escaneo de imports/ciclos (script Node propio)                     | Fase 1                   | 0 ciclos; 0 imports locales sin resolver (excepto `routeTree.gen` generado)         | —                                                                                                     |
| `git diff` filtrado (líneas añadidas no-comentario en `src/`)      | Fase 1                   | **0**                                                                               | Confirmó que la fase 1 solo añadió comentarios.                                                       |
| `git status --short -- apps/backend docs`                          | Fase 2                   | **Vacío**                                                                           | Confirma que backend y `docs/` no se tocaron.                                                         |
| `git status --short -- apps/frontend/gestion-planes-mantenimiento` | Fase 2                   | 407 entradas                                                                        | 385 archivos de código fuente (384 modificados + `formatLocalDate.ts` nuevo) y 22 archivos de prueba. |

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

---

## Nota sobre las fuentes

La documentación original del backend se conserva sin modificaciones en `docs/` (9 archivos: `decisiones-backend.md`, `ejecucion-y-reinspecciones.md`, `lineas-equipos-y-tareas.md`, `modelo-de-datos.md`, `pendientes-fases-0-4.md`, `planes.md`, `reportes.md`, `seguridad-y-usuarios.md`, `sensores-y-cache.md`). Su contenido está integrado en los capítulos correspondientes de este documento y de la carpeta `doc/`.
