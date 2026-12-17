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
- **Backend:** FastAPI 0.7.0 con fases 2–7 implementadas (usuarios/seguridad, líneas/
  equipos/tareas, planes, ejecución/reinspecciones, sensores/caché, reportes). Las pruebas
  de integración requieren Docker/PostgreSQL/MongoDB/Redis y, según la documentación
  previa del equipo, no se habían ejecutado contra servicios reales en el entorno del
  asistente que las escribió.
- **Estado de validación del frontend tras la alineación:** `oxlint` sin errores,
  `tsc -b` sin errores, `vitest run` 56/56 archivos y 853/853 pruebas, `vite build`
  exitoso.

## Arranque rápido (todo el sistema con Docker)

Requisitos: Git y Docker (con Compose).

```bash
git clone <url-del-repo>
cd <repo>
cp .env.example .env
docker compose up --build
```

| URL                                | Qué es                                   |
| ---------------------------------- | ---------------------------------------- |
| http://localhost:8000/health       | La API está viva                         |
| http://localhost:8000/health/ready | Conexión con PostgreSQL, MongoDB y Redis |
| http://localhost:8000/docs         | Documentación Swagger                    |

En Windows, usar `copy .env.example .env` en lugar de `cp`.

### Crear el primer administrador

Solo un administrador puede crear usuarios, así que el primero se crea por consola (pide la
contraseña sin mostrarla):

```bash
docker compose exec api python -m app.scripts.create_admin --name "Ana Pérez" --email ana@planta.com
```

Después, en http://localhost:8000/docs: `POST /auth/login`, copiar el `access_token` y pulsar
**Authorize** para probar el resto de endpoints. Más detalles en
[docs/seguridad-y-usuarios.md](docs/seguridad-y-usuarios.md).

## Desarrollo del backend (sin Docker para la API)

Levantar solo las bases de datos y ejecutar la API en local:

```bash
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

## Migraciones de base de datos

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

## Arranque rapido Frontend

```bash
cd apps/frontend/gestion-planes-mantenimiento
npm install
npm run dev
# Vite en http://localhost:5173 (CORS permitido por .env.example)
```

## Datos de demostración, sensores simulados y prueba de carga

```bash
docker compose exec api python -m app.scripts.seed_demo              # usuarios, líneas, planes
docker compose exec api python -m app.scripts.simulate_readings      # lecturas de sensores
docker compose exec api python -m app.scripts.load_test --email operario1@demo.cell --equipment-id 1
```

Pasos completos en [docs/guia-de-demostracion.md](docs/guia-de-demostracion.md). Fuera de
desarrollo, define `APP_ENV=production` y una `SECRET_KEY` propia de 32 caracteres o más.

## Más información

- Convenciones de ramas, commits y PRs: [CONTRIBUTING.md](CONTRIBUTING.md)
- Decisiones del backend: [docs/decisiones-backend.md](docs/backend/decisiones-backend.md)
- Decisiones del backend: [docs/decisiones-backend.md](docs/decisiones-backend.md)
- Cobertura de requisitos (RF1–RF42 y requisitos de la asignatura): [docs/cobertura-de-requisitos.md](docs/cobertura-de-requisitos.md)
- Reportes y PDF: [docs/reportes.md](docs/reportes.md)
- Pendientes: [docs/pendientes.md](docs/pendientes.md)

### Cómo leer documentación Frontend

1. Empezar por [`architecture.md`](./architecture.md) para el mapa mental.
2. Seguir por [`project-structure.md`](./project-structure.md) y [`routing.md`](./routing.md).
3. Para desarrollar una funcionalidad: [`functional-modules.md`](./functional-modules.md) →
   [`data-flows.md`](./data-flows.md) → [`services.md`](./services.md) y [`hooks.md`](./hooks.md).
4. Para tocar API, autenticación o datos: [`api-integration.md`](./api-integration.md),
   [`authentication.md`](./authentication.md), [`data-models.md`](./data-models.md).
