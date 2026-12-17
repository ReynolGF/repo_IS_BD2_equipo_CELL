# Autenticación, sesión y autorización

Este documento integra el funcionamiento real de la autenticación en el frontend con la
documentación del backend (`docs/seguridad-y-usuarios.md`).

## 1. Resumen

- Inicio de sesión con **correo y contraseña** contra `POST /auth/login`.
- La API entrega un **JWT** (`access_token`, `token_type`, `expires_in`).
- Cada petición protegida lleva `Authorization: Bearer <token>`.
- Cuatro roles (`Occupation` en backend, `Role` en frontend):

| Backend (`occupation`) | Frontend (`Role`) | Etiqueta UI | Descripción |
|---|---|---|---|
| `administrator` | `admin` | Administrador | Gestiona usuarios, líneas, equipos y asignaciones; ve todo. |
| `plant_manager` | `boss` | Jefe | Revisa/aprueba planes, consulta operarios/líneas y reportes con alcance de todas las líneas. |
| `technician` | `technician` | Tecnico | Crea/edita sus tareas, genera/valida planes en líneas autorizadas, resuelve reinspecciones en su línea y consulta reportes de sus líneas. |
| `operator` | `operator` | Operador | Ejecuta planes asignados, registra intervenciones y solicita reinspecciones; consulta el estado operativo de sensores y reportes de sus líneas. |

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
  user: SessionUser;    // id, name, email, role, lineIds, generateLineIds?, validateLineIds?, technicianId?, operatorId?
  issuedAt: string;     // ISO calculado en login
  expiresAt: string;    // issuedAt + expires_in * 1000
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

| Disparador | Cómo se detecta | Qué hace |
|---|---|---|
| Expiración local | `AppShell` ejecuta `checkExpiry()` al montar y cada 60 s (`setInterval`); compara `new Date(session.expiresAt) <= Date.now()` | `clearPrivateState()` + toast “Sesión finalizada” + `navigate({to:"/login"})` |
| 401 del backend | `HttpClient` limpia tokens y emite `mantenia:session-expired` | `AppShell` escucha el evento: `clearPrivateState()` + toast + `navigate({to:"/login"})` |
| Logout manual | Botón de cierre de sesión en `AppShell` → `useLogout` | `authUseCases.logout()` (borra token) → `clearPrivateState()` (token + sesión + caché) → `navigate({to:"/login"})` |
| Recarga sin sesión restaurable | `beforeLoad` de `/_authenticated` | Redirección a `/login` |
| Sin `user` en `AppShell` | render de `AppShell` | `SessionUnavailableState` (iniciar sesión / recargar) |

`clearPrivateState()` (`features/auth/presentation/utils/clearPrivateState.ts`):
`sessionStorageTokenStorage.clearTokens()`, `useSessionStore.getState().clearSession()`,
`queryClient.clear()`.

> El backend no tiene endpoint de logout/revocación: el logout es puramente local. Un
> token robado sigue siendo válido hasta su expiración, salvo que la cuenta se desactive.

## 4. Autorización de UI en el frontend

### 4.1 Matriz de permisos (`ROLE_PERMISSIONS`)

Fuente: `src/shared/domain/auth/permissions.ts`.

| Permiso | admin | boss | technician | operator |
|---|---|---|---|---|
| `dashboard.view` | ✓ | ✓ | ✓ | ✓ |
| `plans.view` | ✓ | ✓ | ✓ | — |
| `plans.generate` | — | — | ✓ | — |
| `plans.validate` | — | — | ✓ | — |
| `plans.review` | — | ✓ | — | — |
| `plans.assign` | ✓ | — | — | — |
| `tasks.view` | ✓ | ✓ | ✓ | — |
| `tasks.create` / `tasks.edit` / `tasks.delete` | — | — | ✓ | — |
| `lines.view` | ✓ | ✓ | ✓ | ✓ |
| `lines.manage` | ✓ | — | — | — |
| `systems.view` | ✓ | ✓ | ✓ | ✓ |
| `systems.manage` | ✓ | — | — | — |
| `technicians.view` / `technicians.manage` | ✓ | — | — | — |
| `operators.view` | ✓ | ✓ | — | — |
| `operators.manage` | ✓ | — | — | — |
| `shifts.view` | ✓ | ✓ | — | — |
| `execution.view` | ✓ | ✓ | ✓ | ✓ |
| `execution.execute` | — | — | — | ✓ |
| `execution.resolveReinspection` | — | — | ✓ | — |
| `sensors.view` | ✓ | ✓ | ✓ | ✓ |
| `reports.view` | ✓ | ✓ | ✓ | ✓ |

`roleHasPermission(role, permission)` devuelve `false` si `role` es `undefined`.

### 4.2 Reglas de `accessSpecs.ts`

Predicados evaluables sobre `SessionUser` (`can(rule)` en `useAuthorization`):

| Regla | Condición |
|---|---|
| `isAdmin`, `isBoss`, `isTechnician`, `isOperator` | Rol igual al indicado. |
| `isAdminOrBoss` | `admin` o `boss`. |
| `canViewAllLines` | `isAdminOrBoss` (admin y jefe ven todas las líneas). |
| `canAccessLine(lineId)` | `canViewAllLines(user)` o `user.lineIds.includes(lineId)`. |
| `canManageSensors` | técnico o admin (ingerir/actualizar/leer rechazadas y estado). |
| `canReadSensors` / `canReadSensorCriticality` | `canManageSensors` o jefe (lecturas, estadísticas, criticidad); el operario no lee lecturas, solo estado operativo. |
| `canCompleteExecutionPlan` | operario, jefe o admin (botón de cierre de plan). |
| `canViewPlanOperators` | `!isTechnician` (técnico no ve asignaciones). |
| `canResolveReinspection` | técnico (resolver reinspecciones). |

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

| Tema | Decisión |
|---|---|
| Hash de contraseñas | `bcrypt` directo (sin `passlib`) con SHA-256 + Base64 previo para evitar el límite de 72 bytes de bcrypt. |
| Contraseñas | 8 a 128 caracteres. |
| Token | JWT HS256 con `sub` (id de usuario), `role` (informativo), `iat`, `exp`. Expiración `ACCESS_TOKEN_EXPIRE_MINUTES` (60 por defecto). |
| Rol efectivo | Se lee de la base de datos en cada petición, no del token. |
| Cuenta desactivada | Login rechazado 403; tokens previos dejan de valer al instante (401). |
| Mensaje de login | Igual para correo inexistente o contraseña incorrecta (401), con tiempo de respuesta igualado. |
| Correos | En minúsculas; unicidad sin distinguir mayúsculas. |
| Falta de token | 401 con `{"detail": "..."}`. |
| Formato de error | `{"detail": "mensaje"}` para 401, 403, 404, 409 y 422. |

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
