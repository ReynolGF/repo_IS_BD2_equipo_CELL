# Dependencias, scripts y entorno

Información extraída de `package.json` (frontend y raíz), `requirements*.txt`,
`pyproject.toml`, `docker-compose.yml`, `.env.example` y configuración de herramientas.

## 1. Frontend (`apps/frontend/gestion-planes-mantenimiento/package.json`)

### 1.1 Scripts npm

| Script | Comando | Uso |
|---|---|---|
| `dev` | `vite` | Servidor de desarrollo (por defecto puerto 5173). |
| `build` | `tsc -b && vite build` | Verificación de tipos y build de producción a `dist/`. |
| `lint` | `oxlint` | Linter (configuración en `.oxlintrc.json`). |
| `test` | `vitest run` | Suite de pruebas una vez. |
| `test:watch` | `vitest` | Pruebas en modo watch. |
| `test:coverage` | `vitest run --coverage` | Cobertura V8 con umbrales (statements 85, branches 80, functions 85, lines 85) y reportes `text`, `json-summary`, `html` en `coverage/`. |
| `typecheck` | `tsc -b` | Verificación de TypeScript (project references). |
| `preview` | `vite preview` | Sirve el build de producción. |

### 1.2 Dependencias de producción

| Paquete | Versión declarada | Uso real en el código |
|---|---|---|
| `react` | `^19.3.1` | UI (componentes, hooks). |
| `react-dom` | `^19.3.1` | Render (`createRoot`, `createPortal`). |
| `@tanstack/react-router` | `^1.170.46` | Router file-based, `Link`, `useNavigate`, `useSearch`, `useParams`, `useRouterState`, `useMatches`, `redirect`. |
| `@tanstack/react-query` | `^5.108.4` | `QueryClient`, `QueryClientProvider`, `useQuery`, `useMutation`, `useQueryClient`. |
| `axios` | `^1.22.0` | Cliente HTTP (`HttpClient`). |
| `zod` | `^4.6.7` | Validación de entorno, respuestas API, formularios y casos de uso. |
| `zustand` | `^5.1.0` | Stores `sessionStore` (con `persist`), `toastStore`, `uiStore`. |
| `lucide-react` | `^1.87.0` | Iconos de toda la interfaz. |

### 1.3 Dependencias de desarrollo

| Paquete | Versión declarada | Uso |
|---|---|---|
| `typescript` | `~7.0.2` | Tipado y `tsc -b` (TS 7 nativo). |
| `vite` | `^8.3.6` | Bundler y servidor de desarrollo. |
| `@vitejs/plugin-react` | `^6.1.2` | Plugin React (transformación). |
| `@rolldown/plugin-babel` + `@babel/core` + `babel-plugin-react-compiler` | `^0.3.0` / `^7.29.7` / `^1.0.0` | React Compiler en el build (`reactCompilerPreset()`). |
| `@tanstack/router-plugin` | `^1.170.0` | Generación de `routeTree.gen.ts` y code splitting por ruta. |
| `oxlint` | `^1.90.0` | Linter. |
| `vitest` + `@vitest/coverage-v8` | `^5.1.2` | Runner de pruebas y cobertura. |
| `jsdom` | `^31.3.0` | Entorno DOM para pruebas. |
| `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom` | `^16.3.3` / `^14.6.15` / `^8.0.0` | Pruebas de componentes y hooks. |
| `fast-check` | `^4.11.0` | Pruebas basadas en propiedades (usado en `validationProperties.test.ts` y `domain.test.ts`/`reports`). |
| `msw` | `^3.0.11` | Mock Service Worker (declarado; las pruebas revisadas mockean servicios/hooks con `vi.mock`). |
| `@types/node`, `@types/react`, `@types/react-dom`, `@types/babel__core` | `^24.19.2`, `^19.3.0`, `^19.3.0`, `^7.20.5` | Tipos. |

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

| Paquete | Restricción | Para qué |
|---|---|---|
| `fastapi` | `>=0.115` | Framework HTTP, inyección de dependencias, OpenAPI. |
| `uvicorn[standard]` | `>=0.30` | Servidor ASGI. |
| `pydantic-settings` | `>=2.4` | Configuración desde entorno/`.env`. |
| `email-validator` | `>=2.1` | Validación de correos en Pydantic. |
| `sqlalchemy` | `>=2.0` | ORM y consultas síncronas. |
| `psycopg[binary]` | `>=3.2` | Driver PostgreSQL (forzado por `Settings._use_psycopg_driver`). |
| `alembic` | `>=1.13` | Migraciones. |
| `pymongo` | `>=4.8` | Acceso síncrono a MongoDB. |
| `redis` | `>=5.0` | Cliente Redis (caché de estado). |
| `pyjwt` | `>=2.8` | JWT HS256. |
| `bcrypt` | `>=4.1` | Hash de contraseñas (con SHA-256 + Base64 previo). |
| `reportlab` | `>=4.2` | Generación de PDFs de reportes. |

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

| Servicio | Imagen | Puertos | Notas |
|---|---|---|---|
| `postgres` | `postgres:16` | `5432:5432` | Volumen `pgdata`, healthcheck `pg_isready`; credenciales desde `.env`/valores por defecto. |
| `mongo` | `mongo:7` | `27017:27017` | Volumen `mongodata`, healthcheck `mongosh ping`. |
| `redis` | `redis:7` | `6380:6379` (host 6380) | Healthcheck `redis-cli ping`; dentro de Docker la API usa `redis://redis:6379/0`. |
| `api` | build `./apps/backend` | `8000:8000` | `env_file: .env`, URLs internas a `postgres`/`mongo`/`redis`, comando `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload`, volúmenes de `app/` y `alembic/`, depende de servicios healthy. |
| `frontend` | — | — | Servicio comentado en el archivo; no hay Dockerfile de frontend. |

## 4. Variables de entorno

### 4.1 Raíz / backend (`.env.example`)

| Variable | Valor de ejemplo | Uso |
|---|---|---|
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | `postgres` / `postgres` / `sistema_mantenimiento` | Inicialización de PostgreSQL y URLs de Docker Compose. |
| `POSTGRES_DATABASE_URL` | `postgresql+psycopg://postgres:postgres@localhost:5432/sistema_mantenimiento` | Conexión SQLAlchemy (Docker la sobrescribe a host `postgres`). |
| `MONGO_DB_URL` | `mongodb://localhost:27017` | MongoDB (Docker: `mongodb://mongo:27017`). |
| `MONGO_DB_NAME` | `mantenimiento` | Base de MongoDB. |
| `REDIS_URL` | `redis://localhost:6379/0` | Redis (Docker: `redis://redis:6379/0`). |
| `SECRET_KEY` | `change_this_secret_key` | Firma JWT; **cambiar en entornos no locales** (mínimo 32 caracteres). |
| `ALGORITHM` | `HS256` | Algoritmo JWT. |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `60` | Expiración del token de acceso. |
| `CORS_ORIGINS` | `http://localhost:3000,http://localhost:5173` | Orígenes permitidos (separados por comas). |

`Settings` lee, en este orden de prioridad (el último gana): `<raíz>/.env`,
`apps/backend/.env` y variables de entorno reales. `_use_psycopg_driver` convierte
`postgresql://`/`postgres://` a `postgresql+psycopg://`.

### 4.2 Frontend

| Variable | Valor por defecto | Uso |
|---|---|---|
| `VITE_API_URL` | `http://localhost:8000` | URL base de la API; se valida con Zod al cargar el módulo (`shared/config/env.ts`). |

No hay archivo `.env.example` dentro del frontend; la variable se documenta en
`shared/config/env.ts`.

## 5. Entorno verificado

| Herramienta | Versión usada durante la auditoría |
|---|---|
| Node.js | v24.21.0 |
| npm | 11.19.0 |
| SO | Windows (PowerShell) |
| Python / Docker | No ejecutados en esta auditoría (solo validaciones del frontend). |
