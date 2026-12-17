# Integración con la API (frontend ↔ backend)

Este documento describe el contrato HTTP real que consume el frontend, cómo se construye
cada petición, cómo se procesan respuestas y errores, y qué endpoints del backend existen
sin uso en la interfaz.

## 1. Contrato general

| Aspecto | Implementación |
|---|---|
| URL base | `VITE_API_URL` (por defecto `http://localhost:8000`), validada en `shared/config/env.ts`. |
| Formato | JSON (`Content-Type: application/json`) salvo descarga de PDF (`responseType: "blob"`). |
| Autenticación | `Authorization: Bearer <access_token>` en todas las peticiones salvo `POST /auth/login` (que se envía con `auth = false`). |
| Respuesta de error | `{"detail": "..."}` (cadena) o `{"detail": [{"msg": "...", ...}]}` (validación FastAPI); `httpClient` también acepta `message`. |
| Códigos de error de dominio (backend) | 401 `AuthenticationError`, 403 `PermissionDeniedError`, 404 `NotFoundError`, 409 `ConflictError`, 422 `BusinessRuleError`/validación. |
| CORS | Backend `CORSMiddleware` con `allow_origins=settings.cors_origins_list` (`CORS_ORIGINS`, por defecto `http://localhost:3000,http://localhost:5173`), `allow_credentials=True`, todos los métodos y cabeceras. |
| Documento de contrato | `/openapi.json` y Swagger `/docs` del backend (`docs/decisiones-backend.md`: el contrato es `/openapi.json`; los cambios que rompen endpoints publicados se avisan). |
| Paginación | Respuestas `Page[T]`: `{ items, total, limit, offset }`. El frontend suele pedir `limit=200` y, en ejecución/reportes, pagina con `limit=200&offset=…` hasta `total` (máximo 50 páginas). |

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

| Método y ruta | Consumidor | Uso en el frontend |
|---|---|---|
| `POST /auth/login` | `AuthService.login` | Login (sin Bearer). Espera `{ access_token, token_type, expires_in }`. |
| `GET /auth/me` | `AuthService.login` | Perfil del usuario autenticado (`id_user`, `name`, `email`, `occupation`, `is_active`, `id_technician`, `specialty`, `id_operator`, `age`, `shift`, `id_manager`, `id_admin`). |
| `GET /technicians/me/authorizations` | `AuthService.loadLineAccess` (técnico), `DashboardService.loadTotalTasks`, `TaskService.loadAuthorizedLineIds` | Líneas autorizadas y permisos `can_generate`/`can_validate`. |
| `GET /operators/me/lines` | `AuthService.loadLineAccess` (operario), `ExecutionService.getOperatorLines` | Líneas asignadas al operario. |
| `GET /lines?limit=200` | `AuthService.loadLineAccess` (jefe/admin), `DashboardService`, `LineService`, `SystemService`, `TaskService`, `ShiftService`, `OperatorService`, `TechnicianService`, `SensorService`, `ReportGateway`, filtros de reportes (`useLines`) | Listado de líneas con equipos. |

### 2.2 Panel (`DashboardService`)

| Método y ruta | Uso |
|---|---|
| `GET /plans?limit=200` | Planes visibles para admin/jefe/técnico. |
| `GET /operators/me/plans` | Planes asignados agrupados por línea (operario). |
| `GET /lines?limit=200` | Líneas y equipos para alertas y resumen. |
| `GET /reinspections?status=pending&limit=1` | Total de reinspecciones pendientes (`total`). |
| `GET /lines/{id}/tasks?limit=1` | Total de tareas por línea para el KPI de catálogo. |
| `GET /plans/{id}/interventions` | Intervenciones de hasta 30 planes recientes en estados finales. |

> `DashboardService` filtra las líneas del panel a `scope.lineIds` para roles distintos de
> admin/jefe (técnico: líneas autorizadas; operario: líneas asignadas), en lugar de mostrar
> todas con métricas vacías. `DashboardService` también filtra los equipos en riesgo a las
> líneas visibles.

### 2.3 Líneas (`LineService`)

| Método y ruta | Uso |
|---|---|
| `GET /lines?limit=200`, `GET /lines/{id}` | Listado y detalle. |
| `POST /lines`, `PATCH /lines/{id}`, `DELETE /lines/{id}` | Alta, edición y borrado (admin). |
| `GET /plans?limit=200` (o `GET /operators/me/plans` si 403) | Cálculo de planes activos y cumplimiento por línea. |
| `GET /plans/{id}/interventions` | Cumplimiento por línea. |

### 2.4 Sistemas / equipos (`SystemService`)

| Método y ruta | Uso |
|---|---|
| `GET /equipment?limit=200`, `GET /equipment/{id}` | Listado y detalle de equipos (`line_ids`, estado operativo). |
| `POST /equipment`, `PATCH /equipment/{id}`, `DELETE /equipment/{id}` | CRUD (admin). |
| `PUT /lines/{lineId}/equipment/{id}` y `DELETE /lines/{lineId}/equipment/{id}` | Asociar/quitar equipos de líneas al crear/editar. |
| `GET /equipment/{id}/readings?limit=300` | Últimas lecturas para calcular criticidad (roles con acceso a lecturas). |

### 2.5 Tareas (`TaskService`)

| Método y ruta | Uso |
|---|---|
| `GET /lines?limit=200` | Líneas visibles para localizar tareas de sus equipos. |
| `GET /lines/{id}/tasks?limit=200` | Tareas de los equipos de cada línea (fuente principal del catálogo). |
| `GET /tasks/{id}` | Detalle de tarea. |
| `POST /tasks`, `PATCH /tasks/{id}`, `DELETE /tasks/{id}` | CRUD (técnico dueño de la tarea; backend impone propiedad). |
| `GET /plans?limit=200`, `GET /plans/{id}`, `GET /plans/{id}/interventions` | Métricas de uso en planes y ejecuciones por tarea. |

> `GET /tasks` (tareas propias del técnico) **no se usa** en el frontend.

### 2.6 Operarios (`OperatorService`)

| Método y ruta | Uso |
|---|---|
| `GET /users?occupation=operator&limit=200` | Listado de usuarios operarios (admin); `PATCH /users/{id_user}` para editar/baja lógica. |
| `POST /users` | Alta de operario (`occupation: "operator"`, `age`, `shift`). |
| `GET /lines?limit=200`, `GET /lines/{id}/operators` | Listado alternativo para el jefe (sin acceso a `/users`). |
| `GET /operators/{id}/lines` | Líneas asignadas de cada operario. |
| `PUT /lines/{lineId}/operators/{id_operator}`, `DELETE /lines/{lineId}/operators/{id_operator}` | Asignación/sincronización de líneas del operario. |
| `GET /plans?limit=200`, `GET /plans/{id}/assignments`, `GET /plans/{id}`, `GET /plans/{id}/interventions` | Planes activos y cumplimiento. |
| `GET /reinspections?limit=200` | Conteo de reinspecciones por operario. |

### 2.7 Técnicos (`TechnicianService`)

| Método y ruta | Uso |
|---|---|
| `GET /users?occupation=technician&limit=200`, `POST /users`, `PATCH /users/{id_user}` | Listado, alta, edición y baja lógica de técnicos. |
| `GET /technicians/{id}/authorizations`, `PUT /lines/{lineId}/authorizations/{id_technician}`, `DELETE /lines/{lineId}/authorizations/{id_technician}` | Gestión de autorizaciones por línea (`can_generate`, `can_validate`). El alta/edición envía `authorizations` por línea (permisos independientes) y `syncAuthorizationEntries` solo hace `PUT`/`DELETE` en las líneas cuyo par de permisos cambia o que se añaden/quitan. |
| `GET /plans?limit=200` | Planes activos creados por cada técnico. |
| `GET /lines/{id}/tasks?limit=200` | Tareas creadas por cada técnico. |

### 2.8 Turnos (`ShiftService`)

| Método y ruta | Uso |
|---|---|
| `GET /lines?limit=200`, `GET /lines/{id}/operators` | Operarios por línea con su turno. |
| `GET /users?occupation=operator&limit=200` | Operarios adicionales (solo admin; el resto recibe `[]` al fallar 403). |
| `GET /plans?limit=200`, `GET /plans/{id}`, `GET /plans/{id}/interventions`, `GET /plans/{id}/assignments` | Métricas por plan. |
| `GET /reinspections?limit=200&offset=…` | Reinspecciones por operario (paginado). |

> No existe `/shifts` en el backend; el turno es `operator.shift`.

### 2.9 Planes (`PlanService`)

| Método y ruta | Uso |
|---|---|
| `GET /plans?limit=200`, `GET /plans/{id}` | Listado y detalle. |
| `GET /plans/{id}/interventions` | Avance y resultado por tarea (si 403/error → `[]`). |
| `GET /plans/{id}/assignments` | Operarios asignados (si 403/error → `null`; técnico/operario no tienen permiso). El estado visual «asignado» se deriva de `is_assigned` que el backend envía en `PlanRead`/`PlanDetail`, visible para todos los roles que leen el plan. |
| `POST /plans/generate` | Generación (`id_line`, `criticality_level`, `preventive_percentage`, `corrective_percentage`, `predictive_percentage`, `system_coverage`, `total_task_count`, opcionales `id_origin_revision`, `task_ids`, `strategy`). |
| `POST /plans/{id}/validate` | `{ observations }`. |
| `POST /plans/{id}/review` | `{ decision: "approve" \| "request_new_plan", observations, new_generation_criteria }`. |
| `POST /plans/{id}/assignments` | `{ id_operator, assignment_date }` (una petición por operario seleccionado). |

### 2.10 Ejecución y reinspecciones (`ExecutionService`)

| Método y ruta | Uso |
|---|---|
| `GET /operators/me/plans` | Planes del operario por línea. |
| `GET /plans` (paginado), `GET /plans/{id}`, `GET /plans/{id}/interventions`, `GET /plans/{id}/assignments` | Vista general de ejecución (estados `approved`, `in_execution`, `completed`). |
| `POST /plans/{id}/complete` | Cierre explícito del plan (`in_execution`). |
| `POST /plans/{id}/interventions` | Registro de intervención `{ id_task, result, observations }`. |
| `POST /interventions/{id}/reinspections` | Solicitud de reinspección `{ reason, id_additional_technician? }`. |
| `GET /reinspections` (paginado; filtros `status`, `id_plan`) | Bandeja de reinspecciones y adjunto a planes. |
| `GET /reinspections/{id}` | Detalle. |
| `POST /reinspections/{id}/resolve` | `{ manual_result: "confirmed" \| "corrected" \| "discarded" }`. |

### 2.11 Sensores y lecturas (`SensorService`, `SensorReadingService`)

| Método y ruta | Uso |
|---|---|
| `GET /equipment?limit=200`, `GET /lines?limit=200` | Referencias de sistemas/líneas para series históricas. |
| `GET /equipment/{id}/readings?sensor_type&date_from&limit` | Series históricas (1000 por sistema) y lectura en vivo (100 últimas). |
| `GET /equipment/{id}/readings?sensor_type&date_from&date_to&limit&offset` | Tabla de lecturas crudas. |
| `GET /equipment/{id}/readings/rejected?limit&offset` | Lecturas rechazadas. |
| `GET /equipment/{id}/readings/stats?...&granularity` | Estadísticas del sistema. |
| `GET /lines/{id}/readings/stats?...&granularity` | Estadísticas de la línea. |
| `GET /equipment/{id}/status` | Estado operativo vigente (Redis/PostgreSQL, campo `source`). |
| `PUT /equipment/{id}/status` `{ operational_status }` | Cambio de estado (técnico/admin); a continuación `GET` para leer la respuesta con `source`. |
| `GET /lines/{id}/equipment-status` | Estado de todos los equipos de la línea. |
| `POST /equipment/{id}/readings` `{ readings }` | Ingesta manual por lotes y **simulación opt-in** (`useSensorAutoSimulation(true)` solo mientras el botón “Simular lecturas” está activo; por defecto no se envía nada). |

> El filtro por línea de `SensorService.getHistory` y de `useReadingsWorkspace`
> (`lineSystems`) usa todos los `lineIds` del equipo (coincide también con `lineId`
> primario); antes solo usaba la primera línea y ocultaba equipos multi-línea en sus líneas
> secundarias.

### 2.12 Reportes (`ReportGateway`)

| Método y ruta | Uso en frontend |
|---|---|
| `GET /reports/line-plans?id_line&format=json` | Reporte 01 (por línea) — JSON. |
| `GET /reports/lines-comparison?id_line&format=json` | Reportes 01 (equilibrio/sistemas) y 05 (acotado a líneas visibles) — JSON. |
| `GET /reports/top-tasks?id_line&limit=100&format=json` | Reporte 02 — respaldo para roles sin `GET /plans` (operario, 403): una petición por línea visible. |
| `GET /reports/operator-performance?id_plan&format=json` | Reporte 04 — respaldo para roles sin `GET /plans` (operario): una petición por plan de `GET /operators/me/plans`. |
| `GET /reports/criticality-performance`, `top-non-compliance`, `reinspection-vs-shift` con `format=json` | Reporte 06 — para técnico y operario (`filter.lineIds` presente); admin/jefe siguen calculando desde planes/intervenciones para conservar el desglose completo. |
| `GET /reports/line-plans`, `top-tasks`, `validated-plans`, `operator-performance`, `lines-comparison`, `criticality-performance`, `top-non-compliance`, `reinspection-vs-shift` con `format=pdf` | Exportación PDF (siempre con `format=pdf`, `id_line`/`id_plan`/`id_technician`/`only_final`/`limit`/`sort_by`/`order` según estrategia). |
| `GET /plans` (paginado), `GET /plans/{id}`, `GET /plans/{id}/interventions`, `GET /plans/{id}/assignments` | Cálculo en cliente de reportes 02, 04 y 06 para admin/jefe y enriquecimiento de 01/03/05. `GET /plans` es solo técnico/jefe/admin. |
| `GET /operators/me/plans` | Planes asignados del operario: respaldo de los reportes 03 (validaciones de sus planes) y 04, y fuente de planes para el reporte 05 cuando no puede leer el detalle. |
| `GET /lines/{id}/operators`, `GET /users?occupation=operator` (turnos, solo admin), `GET /reinspections` (paginado) | Enriquecimiento del reporte 06 en el cálculo de admin/jefe. |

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

| Endpoint | Motivo / observación |
|---|---|
| `POST /auth/change-password` | No hay pantalla de cambio de contraseña. |
| `GET /users`, `GET /users/{id}` (otros roles), gestión de jefes/administradores | La UI solo gestiona técnicos y operarios; el backend soporta todos los roles. |
| `GET /tasks` | El catálogo usa `/lines/{id}/tasks`; `GET /tasks` devuelve solo las tareas propias del técnico. |
| `GET /plans` con filtros `id_line`, `status`, `id_creator_technician` y paginación | La UI pide `limit=200` y filtra en cliente. |
| `DELETE /plans/{id}/assignments/{id_operator}/{fecha}` | No hay acción de desasignar en la UI. |
| `GET /lines/{id}/authorizations`, `GET /technicians/me/authorizations` | El primero no se usa; el segundo sí se usa en auth/dashboard/tasks. |
| `GET /health`, `GET /health/ready` | No consumidos por la SPA. |
| `GET /reports/validated-plans?id_technician=&format=json` | Sustituido por la lectura de `validations` del detalle de cada plan; el endpoint solo se usa en PDF. |
| `GET /equipment/{id}/readings` (crudas/estadísticas) por el operario | No aplica: el backend le deniega `_can_analyze`; la UI solo le muestra estado operativo. |
| Migración `POST/PUT` no expuestos | — |

## 4. Inventario completo de endpoints del backend (referencia)

Resumen integrado de `docs/*.md` y `apps/backend/app/api/*.py`. **Quién** usa los códigos
de rol del backend: `admin`, `jefe` (`plant_manager`), `técnico` (`technician`),
`operario` (`operator`).

### 4.1 Salud
`GET /health`, `GET /health/ready`.

### 4.2 Autenticación y usuarios (Fase 2)
| Método y ruta | Quién | Qué hace |
|---|---|---|
| `POST /auth/login` | Público | `{email, password}` → `{access_token, token_type, expires_in}`. |
| `GET /auth/me` | Autenticado | Usuario con datos de su perfil según rol. |
| `POST /auth/change-password` | Autenticado | `{current_password, new_password}` → 204. |
| `POST /users` | Admin | Crea usuario y subtipo según rol. |
| `GET /users` | Admin | Filtros `occupation`, `is_active`, `q`; paginación `limit` (1-200) y `offset`. |
| `GET /users/{id}` | Admin | Un usuario. |
| `PATCH /users/{id}` | Admin | Nombre, correo, contraseña, perfil o `is_active` (baja/reactivación). |
| `GET /lines/{id}/authorizations` | Admin | Técnicos autorizados en la línea. |
| `PUT /lines/{id}/authorizations/{id_technician}` | Admin | Concede/actualiza `{can_generate, can_validate}`. |
| `DELETE /lines/{id}/authorizations/{id_technician}` | Admin | Quita la autorización (409 si el técnico ya creó planes en la línea). |
| `GET /technicians/{id}/authorizations` | Admin | Líneas de un técnico. |
| `GET /technicians/me/authorizations` | Técnico | Sus propias líneas. |

Perfiles: `technician` exige `specialty` (no admite `age`/`shift`); `operator` exige
`age` y `shift` (no `specialty`); `plant_manager`/`administrator` no admiten ninguno. El
rol no se puede cambiar. Contraseñas de 8 a 128 caracteres. Login rechaza cuentas
inactivas con 403; tokens de inactivos dejan de valer (401) porque el usuario se consulta
en BD en cada petición. Baja = `PATCH /users/{id}` `{is_active:false}`; un admin no puede
desactivarse a sí mismo. Al dar de baja a un operario se le desasigna de planes no
finalizados y de líneas.

### 4.3 Líneas, equipos y tareas (Fase 3)
| Método y ruta | Quién | Qué hace |
|---|---|---|
| `POST /lines`, `GET /lines`, `GET /lines/{id}`, `PATCH /lines/{id}`, `DELETE /lines/{id}` | Admin escribe; autenticados leen | Líneas con sus equipos (`GET`); `DELETE` 409 si tiene algo asociado. |
| `PUT /lines/{id}/equipment/{id_equipment}`, `DELETE ...` | Admin | Asocia (idempotente) / quita equipo de la línea. |
| `POST /equipment`, `GET /equipment`, `GET /equipment/{id}`, `PATCH /equipment/{id}`, `DELETE /equipment/{id}` | Admin escribe; autenticados leen | Equipos; filtros `id_line`, `operational_status`, `q`; paginación. |
| `PUT /equipment/{id}/status` | Técnico, admin | `{operational_status}`: estado vigente y fecha (solo cambia fecha si cambia estado). |
| `GET /lines/{id}/operators`, `GET /operators/{id}/lines` | Admin, jefe | Operarios de la línea / líneas de un operario. |
| `PUT`/`DELETE /lines/{id}/operators/{id_operator}` | Admin | Asigna / quita operario activo. |
| `GET /operators/me/lines` | Operario | Sus líneas. |
| `POST /tasks` | Técnico | Crea tarea a su nombre (409 duplicado normalizado con id existente). |
| `GET /tasks` | Técnico | Tareas creadas por el técnico autenticado; filtros `id_equipment`, `type`, `criticality_level`, `q`. |
| `GET /tasks/{id}` | Técnico (propias o líneas autorizadas), jefe, admin | Una tarea. |
| `PATCH /tasks/{id}`, `DELETE /tasks/{id}` | Técnico creador | Editar/eliminar (409 si está en un plan). |
| `GET /lines/{id}/tasks` | Técnico (líneas autorizadas), jefe, admin | Tareas de equipos de la línea, de cualquier técnico; filtros + `id_creator_technician`. |

### 4.4 Planes (Fase 4)
| Método y ruta | Quién | Qué hace |
|---|---|---|
| `POST /plans/generate` | Técnico con `can_generate` en la línea | Genera y guarda el plan (201). Parámetros: `id_line`, `criticality_level`, porcentajes, `system_coverage`, `total_task_count` (≤ 500), `task_ids?`, `id_origin_revision?`, `strategy?` (`proximity` por defecto o `most_critical`). |
| `GET /plans` | Técnico (sus líneas), jefe, admin | Lista con filtros `id_line`, `status`, `id_creator_technician`; paginación. |
| `GET /plans/{id}` | Técnico, jefe, admin, operario asignado | Detalle: parámetros, tareas, distribución real, validaciones y revisión. |
| `POST /plans/{id}/validate` | Técnico con `can_validate` en la línea | `{observations?}`: valida un plan `generated`. |
| `POST /plans/{id}/review` | Jefe de planta | `{decision, observations?, new_generation_criteria?}`: aprueba o pide plan nuevo. |

Generador (`app/generators/`): candidatas = tareas de equipos de la línea (o `task_ids`);
un tipo con 0 % no se usa; la estrategia ordena (criticidad como preferencia, no filtro);
elige exactamente `system_coverage` equipos; cada equipo aporta primero su mejor tarea;
completa con el tipo más rezagado y, a igual preferencia, el equipo con menos tareas. Es
determinista; si no se puede responde 422 sin guardar nada. La creación es una sola
transacción. Porcentajes: redondeo al entero más cercano y suma 99-101 (si no, 422).

### 4.5 Asignación, ejecución y reinspecciones (Fase 5)
| Método y ruta | Quién | Qué hace |
|---|---|---|
| `POST /plans/{id}/assignments` | Admin | Asigna operario + fecha (201); plan `approved`/`in_execution`; operario activo de la línea (422); un plan por operario/día (409); idempotente. |
| `GET /plans/{id}/assignments` | Admin, jefe | Lista asignaciones (técnico/operario: 403). `is_assigned` viaja en el plan para todos los roles. |
| `DELETE /plans/{id}/assignments/{id_operator}/{fecha}` | Admin | Quita asignación (204); 409 en planes finalizados. |
| `GET /operators/me/plans?from_date=` | Operario | Sus planes agrupados por línea. |
| `POST /plans/{id}/interventions` | Operario asignado | `{id_task, result, observations}` (201); tarea del plan (422); plan `approved`/`in_execution` (409); fecha/hora del servidor; primera intervención → `in_execution`. |
| `GET /plans/{id}/interventions?id_task=` | Operario (solo las suyas), técnico de la línea, jefe, admin | Lista. |
| `POST /plans/{id}/complete` | Operario asignado, jefe, admin | Cierra el plan `in_execution` → `completed`. |
| `POST /interventions/{id}/reinspections` | Operario autor de la intervención | `{reason, id_additional_technician?}` (201); sin dos pendientes por intervención (409); técnico de apoyo activo y autorizado en la línea (422). |
| `GET /reinspections?status=&id_plan=` | Todos con alcance por rol | Lista paginada. |
| `GET /reinspections/{id}` | Autor, técnicos de la línea, jefe, admin | Estado y resultado. |
| `POST /reinspections/{id}/resolve` | Técnico autorizado en la línea | `{manual_result}`: `confirmed`/`corrected`/`discarded`; registra técnico y fecha; no modifica la intervención original. |

### 4.6 Sensores y estado operativo (Fase 6)
| Método y ruta | Quién | Qué hace |
|---|---|---|
| `POST /equipment/{id}/readings` | Técnico, admin | Lote de 1 a 1000 lecturas → `{accepted, duplicates, rejected}` (201). Validación por lectura; rangos: temperatura −100 a 2000 °C, vibración 0 a 500 mm/s, presión 0 a 100 000 kPa; fecha ISO con zona horaria, ≤ 5 min en el futuro, normalizada a UTC y recortada a ms; duplicados (equipo+sensor+instante) ignorados y contados. |
| `GET /equipment/{id}/readings` | Técnico, jefe, admin | Lecturas más recientes primero; filtros `sensor_type`, `date_from`, `date_to`, `limit`, `offset`. |
| `GET /equipment/{id}/readings/rejected` | Técnico, admin | Lecturas rechazadas pendientes de revisión. |
| `GET /equipment/{id}/readings/stats` | Técnico, jefe, admin | Cantidad, mín, máx y promedio por sensor; `granularity=none\|hour\|day`; hasta 5000 filas. |
| `GET /lines/{id}/readings/stats` | Técnico, jefe, admin | Igual por equipo y sensor para los equipos de la línea (agregación MongoDB `$match`→`$group`→`$sort`, `$dateTrunc` UTC). |
| `GET /equipment/{id}/status` | Cualquier usuario autenticado | Estado vigente (`source: "cache" \| "database"`). |
| `GET /lines/{id}/equipment-status` | Cualquier usuario autenticado | Estado de todos los equipos de la línea (MGET a Redis; PostgreSQL para los que faltan). |
| `PUT /equipment/{id}/status` | Técnico, admin | Cambia el estado (PostgreSQL y luego caché). |

MongoDB: colección time-series `sensor_readings` con
`timeseries={timeField:"measured_at", metaField:"meta", granularity:"minutes"}` e índice
`ix_reading_equipment_sensor_moment` sobre `(meta.id_equipment, meta.sensor_type, measured_at)`;
colección normal `sensor_readings_rejected` `{id_equipment, received_at, reason, raw}`.
Redis: clave `equipment:status:{id_equipment}`, JSON `{id_equipment, operational_status,
status_date}`, TTL 300 s, tolerante a fallos.

### 4.7 Reportes (Fase 7)
| Endpoint (`GET /reports/...`) | RF | Contenido |
|---|---|---|
| `line-plans?id_line=` | 26 | Planes de la línea: creador, fecha y parámetros. |
| `top-tasks?id_line=&limit=10` | 27 | Tareas con más intervenciones en planes finales (`approved`, `in_execution`, `completed`), criticidad y sistema; resumen por criticidad. |
| `validated-plans?id_technician=` | 28 | Planes validados por un revisor, fecha y observaciones (solo líneas visibles). |
| `operator-performance?id_plan=` | 29 | Cumplimiento por operario y criticidad dentro de un plan y comparación por criticidad. |
| `lines-comparison?id_line=&only_final=` | 30 | Por plan: tareas por criticidad, sistemas cubiertos, % reales, veredicto de equilibrio y motivos; tareas por sistema. |
| `criticality-performance?id_line=` | 31 | Cumplimiento por línea y criticidad y coeficiente de Pearson. |
| `top-non-compliance?id_line=` | 31 | 10 tareas con más incumplimiento por línea, técnico creador y línea. |
| `reinspection-vs-shift?id_line=` | 32 | Operarios que pidieron reinspección frente al promedio de cumplimiento de su turno en la línea. |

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

| # | Observación original | Resolución |
|---|---|---|
| 1 | La UI restringía `/reports` al rol admin (`reports.view`), mientras el backend permite reportes a cualquier autenticado con alcance por líneas. | `reports.view` concedido a los cuatro roles; alcance de líneas replicado con `ReportFilter.lineIds` / `useReportFilters`; índice y páginas de reportes accesibles para todos. |
| 2 | La UI impedía a un operario abrir `/sensors` y `/sensors/readings` (sin `sensors.view`), pero el backend le permite consultar el estado operativo. | `sensors.view` concedido al operario; `/sensors` lo redirige a `/sensors/readings`, donde solo ve paneles de estado operativo (sin lecturas ni estadísticas, que el backend le deniega). |
| 3 | `LoginPage` mostraba “Sesión JWT · acceso 8 h” (backend: 60 min por defecto). | Texto cambiado a “Sesión JWT · vigencia definida por el servidor”. |
| 4 | `DashboardService.loadLines()` no filtraba por `scope.lineIds`. | Filtra líneas (y alertas/equipos en riesgo) por `scope.lineIds` para roles distintos de admin/jefe. |
| 7 | `useSensorAutoSimulation` inyectaba lecturas simuladas reales cada segundo mientras la vista estaba abierta. | Opt-in explícito: `useSensorAutoSimulation(enabled = false)` y botón “Simular lecturas”/“Detener simulación” solo para `canManageSensors`. |
| 8 | Reportes recalculados en cliente con el texto “Datos calculados por el backend” en el índice. | El índice y las páginas describen la fuente real por rol; el reporte 03 deriva del detalle de planes; 02/04/06 usan los JSON del backend cuando el rol no puede leer planes o (06) para técnico/operario. |
| 9 | `AssignPlanModal` no excluía operarios inactivos y usaba la fecha UTC. | Filtra operarios activos, calcula la fecha local con `localDateString()` y permite asignar desde `aprobado`, `asignado` y `en-ejecucion`. |
| 10 | `ExecutionReinspection.status` incluía `cerrada` y el flujo `close` inexistentes en backend. | Eliminados `cerrada`/`close`; estados `pendiente`/`atendida`, transición única `resolve` y filtro `pendiente` como abierta. |
| 12 | Textos de UI desactualizados o imprecisos. | Corregidos: login, toast/botón/descripción de generación, insignia “Validaciones”, hint de tareas, notas de planes/detalle/panel, texto de asignación, “Responsables”, notas de reportes y textos de “Cumplimiento”. |
| 13 | `SystemDetailModal`/`useSystem` consultaban criticidad aunque el rol no pudiera leerla. | Parcial: los enlaces y la carga de criticidad de la lista se condicionan a `canReadSensorCriticality` y los enlaces de lecturas a `canReadSensors`; `useSystem` sigue consultando criticidad al abrir el detalle (403 absorbido, `null`). |
| 15 | `TechnicianMapper` colapsaba autorizaciones por línea en dos booleanos y al editar se homogeneizaban. | Modelo `Technician.authorizations` por línea, formulario con checks independientes por línea, `TechnicianService` sincroniza solo los cambios (`syncAuthorizationEntries`) y el DTO agregado se mantiene por compatibilidad. |
| 16 | `SensorService.getHistory` y `useReadingsWorkspace` usaban solo la primera línea del equipo. | Filtran/anexan por todos los `lineIds` del equipo (con compatibilidad con `lineId` primario). |

### 5.2 Brechas vigentes (no bloquean la alineación; mejoras recomendadas)

| # | Observación | Evidencia | Impacto |
|---|---|---|---|
| 5 | Listados truncados a 200 elementos (`/lines?limit=200`, `/plans?limit=200`, `/equipment?limit=200`, `/users?occupation=…&limit=200`) y filtros/paginación en cliente. | Servicios de línea, panel, tareas, operarios, técnicos, turnos, sensores, reportes | Datos incompletos si el volumen supera 200. |
| 6 | `TaskService.loadMetrics()` y `LineService`, `OperatorService`, `TechnicianService`, `ShiftService`, `ExecutionService`, `ReportGateway` hacen N+1 peticiones por plan (detalle, intervenciones, asignaciones). | Servicios citados | Latencia y carga en backend con muchos planes. |
| 11 | Los candidatos a técnico de apoyo se derivan de creadores de tareas y validadores del plan, no del endpoint de autorizaciones de la línea. | `ExecutionMapper.supportTechniciansFromDetail`, `ExecutionService.getSupportTechnicians` | Puede incluir técnicos no autorizados en la línea o inactivos (el backend los rechaza). |
| 14 | Endpoints del backend sin uso en la UI (cambio de contraseña, desasignar operario de un plan, filtros de `/plans`, gestión de jefes/admins, `GET /lines/{id}/authorizations`). | Ver §3 | Funcionalidades del backend no accesibles desde la SPA. |
| 15 | Reporte 03: el alcance por revisor no usa `/reports/validated-plans` en JSON porque requiere `id_technician` y `/users?occupation=technician` es solo admin; se deriva de `validations` de cada detalle de plan (puede requerir N+1 detalles). | `validatedPlansReport.ts` | Coste de red para admin/jefe; el PDF sigue pidiendo por revisor. |
| 16 | Reportes 02/04/06 para técnico/operario: los contratos JSON no exponen algunos campos del cálculo en cliente (p. ej. `planCodes`/`lastExecutedAt` en `top-tasks`, `operatorId`/`taskCompliance` en `operator-performance`, tipos de tarea en `criticality-performance`). | `executedTasksReport.ts`, `operatorSeverityReport.ts`, `criticalityReinspectionReport.ts` | Columnas vacías/`null` o desglose parcial en esos roles; documentado en la nota de alcance de cada página. |
| 17 | `useSystem`/`SystemService.getSystemById` sigue consultando lecturas de criticidad aunque el rol no pueda leerlas (el 403 se absorbe). | `SystemService.loadCriticality` | Petición innecesaria que falla silenciosamente en el detalle de equipo para el operario. |
| 18 | `PlanService.validatePlan`/`reviewPlan` ya omiten propiedades `undefined`; `updateSystem`/`updateOperator`/`updateTechnician` aún podrían omitir campos vacíos en otros servicios. | `PlanService.ts`, servicios de catálogos | Mejora de limpieza de payloads pendiente en algunos servicios. |
| 19 | `useSensorAutoSimulation` sigue invocándose en `SensorsPage` y `useReadingsWorkspace` (ambas ahora con `enabled` explícito y `false` por defecto). | `SensorsPage.tsx`, `useReadingsWorkspace.ts` | Si ambos componentes coexistieran y ambos activaran el botón, se duplicaría el bucle; en la práctica son páginas distintas. |
