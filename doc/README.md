# Cell — Documentación técnica unificada (Backend + Frontend)

Sistema de gestión y generación automática de planes de mantenimiento industrial
(**MantenIA / Cell**). Esta carpeta `doc/` reúne en un solo cuerpo documental la
documentación del **frontend** (`apps/frontend/gestion-planes-mantenimiento`) y la
documentación existente del **backend** (`apps/backend`), que hasta ahora vivía en
`docs/`.

> **Alcance y método.** Todo lo aquí descrito se basa en inspección directa del código
> implementado y en las pruebas ejecutadas durante la auditoría (ver
> [`audit-report.md`](./audit-report.md)). No se documentan funcionalidades inexistentes;
> cuando una capacidad del backend no está expuesta en la interfaz o una etiqueta de la UI
> no coincide con el contrato real, se indica expresamente.

## 1. Visión general del sistema

| Capa | Tecnología | Ubicación |
|---|---|---|
| Frontend SPA | React 19 + TypeScript + Vite 8 + TanStack Router + TanStack Query + Zustand + Zod + Axios + CSS Modules | `apps/frontend/gestion-planes-mantenimiento` |
| API REST | FastAPI (Python 3.12) + Pydantic v2 + SQLAlchemy 2 síncrono + Alembic | `apps/backend/app` |
| Datos relacionales | PostgreSQL 16 (fuente de verdad del dominio) | `docker-compose.yml` |
| Series temporales | MongoDB 7 (colección time-series `sensor_readings` y colección `sensor_readings_rejected`) | `docker-compose.yml` |
| Caché | Redis 7 (estado operativo de equipos, TTL 300 s) | `docker-compose.yml` |
| Documentación previa del backend | Markdown | `docs/` (se conserva como fuente histórica) |

El **backend** expone una API REST con JWT bajo `/auth`, `/users`, `/lines`,
`/equipment`, `/tasks`, `/plans`, `/operators`, `/interventions`, `/reinspections`,
`/reports` y los endpoints de sensores y estado operativo
(`/equipment/{id}/readings*`, `/equipment/{id}/status`, `/lines/{id}/equipment-status`,
`/lines/{id}/readings/stats`). El
**frontend** consume esa API a través de una capa de servicios con validación Zod de
respuestas, gestión de caché con TanStack Query y control de acceso de UI basado en roles
(el backend sigue siendo la autoridad final).

## 2. Documentos de esta carpeta

| Documento | Contenido |
|---|---|
| [`architecture.md`](./architecture.md) | Arquitectura general frontend + backend, capas, patrones, flujo de arranque, manejo de errores, decisiones técnicas. |
| [`project-structure.md`](./project-structure.md) | Estructura de directorios, convenciones de nombres, responsabilidad de cada carpeta y archivo clave. |
| [`routing.md`](./routing.md) | Rutas file-based de TanStack Router, guards, permisos de UI, search params, navegación y 404/error. |
| [`components.md`](./components.md) | Catálogo de componentes compartidos, layout y componentes por feature; jerarquía de composición. |
| [`hooks.md`](./hooks.md) | Hooks personalizados: consultas, mutaciones, contexto, estado local y side effects. |
| [`services.md`](./services.md) | Servicios HTTP, repositorios, casos de uso, mappers, fábricas y estrategias PDF. |
| [`state-management.md`](./state-management.md) | Zustand, TanStack Query, Context + reducer, estado URL, stores externos. |
| [`api-integration.md`](./api-integration.md) | Contrato HTTP utilizado, endpoints frontend↔backend, errores, validación, PDFs y brechas detectadas. |
| [`authentication.md`](./authentication.md) | Login JWT, sesión, almacenamiento de token, roles, permisos y autorización por línea (frontend + backend). |
| [`data-models.md`](./data-models.md) | Modelo relacional PostgreSQL, MongoDB/Redis, modelos de dominio del frontend y mapeos. |
| [`functional-modules.md`](./functional-modules.md) | Funcionalidades reales por módulo (frontend y reglas de negocio del backend, fases 2–7). |
| [`data-flows.md`](./data-flows.md) | Diagramas de secuencia y flujo de datos de los procesos principales. |
| [`dependencies.md`](./dependencies.md) | Dependencias npm y Python, scripts, variables de entorno e infraestructura. |
| [`audit-report.md`](./audit-report.md) | Auditoría de conexiones, hallazgos, correcciones, mejoras recomendadas, registro de cambios y validaciones ejecutadas. |
| [`documentacion-tecnica-unificada.md`](./documentacion-tecnica-unificada.md) | Documento único que concatena todo el cuerpo documental (frontend + backend) para lectura o entrega lineal. |

## 3. Estado del proyecto en una vista

- **Frontend:** 21 rutas de página (20 internas + `/login`, más layouts y rutas padre), 12 features (`auth`,
  `dashboard`, `lines`, `systems`, `tasks`, `shifts`, `operators`, `technicians`,
  `plans`, `execution`, `sensores`, `reports`), 56 archivos de prueba y 853 pruebas
  unitarias/de componente (Vitest + Testing Library + jsdom).
- **Alineación con el backend:** tras la auditoría se ajustó la UI para reflejar el
  comportamiento real del backend: reportes disponibles para todos los roles con alcance
  de líneas por rol, estado operativo de sensores accesible al operario (solo lectura),
  simulación de lecturas opt-in, asignación de planes en estados permitidos con operarios
  activos y fecha local, autorizaciones por línea en técnicos, reinspecciones solo
  `pendiente`/`atendida`, filtrado por todas las líneas de un equipo y textos coherentes
  con las reglas reales. Detalle en [`audit-report.md`](./audit-report.md).
- **Backend:** FastAPI 0.7.0 con fases 2–7 implementadas (usuarios/seguridad, líneas/
  equipos/tareas, planes, ejecución/reinspecciones, sensores/caché, reportes). Las pruebas
  de integración requieren Docker/PostgreSQL/MongoDB/Redis y, según la documentación
  previa del equipo, no se habían ejecutado contra servicios reales en el entorno del
  asistente que las escribió.
- **Estado de validación del frontend tras la alineación:** `oxlint` sin errores,
  `tsc -b` sin errores, `vitest run` 56/56 archivos y 853/853 pruebas, `vite build`
  exitoso. Detalle en [`audit-report.md`](./audit-report.md).

## 4. Cómo leer esta documentación

1. Empezar por [`architecture.md`](./architecture.md) para el mapa mental.
2. Seguir por [`project-structure.md`](./project-structure.md) y [`routing.md`](./routing.md).
3. Para desarrollar una funcionalidad: [`functional-modules.md`](./functional-modules.md) →
   [`data-flows.md`](./data-flows.md) → [`services.md`](./services.md) y [`hooks.md`](./hooks.md).
4. Para tocar API, autenticación o datos: [`api-integration.md`](./api-integration.md),
   [`authentication.md`](./authentication.md), [`data-models.md`](./data-models.md).
5. Antes de abrir un PR, revisar [`audit-report.md`](./audit-report.md) (limitaciones
   conocidas, hallazgos abiertos y recomendaciones).

## 5. Arranque rápido (referencia)

```bash
# 1) Infraestructura + API (desde la raíz del repo)
copy .env.example .env            # Windows (cp en Linux/macOS)
docker compose up --build         # API en http://localhost:8000 (Swagger en /docs)

# 2) Primer administrador (solo consola)
docker compose exec api python -m app.scripts.create_admin --name "Ana Pérez" --email ana@planta.com

# 3) Frontend
cd apps/frontend/gestion-planes-mantenimiento
npm install
npm run dev                       # Vite en http://localhost:5173 (CORS permitido por .env.example)
```

Variables del frontend: `VITE_API_URL` (por defecto `http://localhost:8000`). El frontend
no está incluido todavía en `docker-compose.yml` (el servicio está comentado en el archivo).
