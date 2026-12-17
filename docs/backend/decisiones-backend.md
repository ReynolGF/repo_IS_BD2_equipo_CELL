# Decisiones del backend

Este documento registra las decisiones técnicas y las reglas de negocio que el informe de diseño
deja pendientes. Las filas marcadas **Propuesta** deben discutirse y confirmarse en equipo antes de
la Fase 4 (generador de planes) y la Fase 7 (reportes).

## Decisiones técnicas

| Tema | Decisión | Estado |
|---|---|---|
| Framework | FastAPI + Pydantic v2 | Acordada |
| Acceso a datos | SQLAlchemy 2.0 **síncrono** + `psycopg` 3; `pymongo` síncrono; `redis-py` síncrono | Acordada |
| Migraciones | Alembic; migración inicial explícita (sin `create_all`), verificada contra los modelos por test | Acordada |
| BD relacional | PostgreSQL 16 | Acordada |
| Series temporales (NoSQL) | MongoDB 7 con *time series collections* | Propuesta |
| Caché de estado operativo | Redis, patrón *cache-aside* con clave `equipo:{id}` | Propuesta |
| Dependencias | `requirements.txt` + `venv` | Acordada |
| Estilo | Ruff (incluye docstrings, regla `D`, convención Google) + mypy | Acordada |
| Multiplataforma | Docker Compose | Acordada |

**Por qué síncrono.** FastAPI ejecuta los endpoints `def` en un pool de hilos, el rendimiento sobra
para este proyecto y se evitan los errores típicos de async (sesiones perdidas, *lazy loading*,
pruebas más complejas). Cambiarlo más adelante es costoso.

## Reglas de negocio pendientes del informe

| Pendiente | Propuesta | Estado |
|---|---|---|
| Significado de `cobertura_sistemas` | Número de sistemas (equipos) distintos que cubre el plan, no un porcentaje. En la base de datos: `1 ≤ system_coverage ≤ total_task_count` | **Acordada** |
| Porcentajes por tipo | Se redondean al entero más cercano (los empates suben) y la suma de los tres enteros debe estar entre 99 y 101. En la base de datos: `BETWEEN 99 AND 101`. Si un tipo no tiene tareas suficientes, el hueco se completa con el tipo más rezagado | **Acordada (Fase 4)** |
| Criterios de equilibrio (consulta 5) | Plan equilibrado si la desviación entre el % real y el solicitado por tipo es ≤ 10 puntos y la cobertura es exacta y ningún equipo concentra más del doble de su parte equitativa de tareas | **Acordada (Fase 7)** |
| Doble asignación | La evita el administrador al asignar; la base de datos solo impide dos planes para un operario en la misma fecha (PK `(id_operator, assignment_date)`) | **Acordada** |
| Baja de un operario | Se le desasigna automáticamente de todos los planes no finalizados (todos menos `completed`); no se restituyen al reactivarlo | **Acordada** |
| Política de autorización por línea | Se guarda en la tabla `line_authorization` y se consulta con `AuthorizationPolicy` (ver `seguridad-y-usuarios.md`) | **Acordada (Fase 2)** |
| Duplicados semánticos de tareas | Comparar el texto normalizado (minúsculas, sin tildes, espacios colapsados) por equipo y tipo | **Acordada (Fase 3)** |
| Cumplimiento | Intervenciones «cumplida» / intervenciones registradas; no registrar nada no cuenta como incumplimiento | **Acordada (Fase 7)** |
| Plan rechazado | Se conserva como registro con estado `rejected`; se desasigna a todos sus operarios y no admite más cambios (estado final) | **Acordada (Fase 4)** |
| Generación, validación y revisión de planes (Fase 4) | Ver `planes.md`: criticidad como preferencia, una validación y una revisión por plan, jefe revisa solo planes validados, el creador puede validar | Propuesta |
| Eliminación de usuarios | No se eliminan: se desactivan con `users.is_active`. Las FK `id_user` de los perfiles son `NOT NULL` y `RESTRICT`; no hay endpoint de borrado | **Acordada** |
| Gestión de líneas, equipos y asignaciones de operarios | Solo el administrador | **Acordada (Fase 3)** |
| Permisos y borrado en la Fase 3 | Ver `lineas-equipos-y-tareas.md`: cualquier técnico crea tareas, estado operativo por técnicos y administradores, borrado solo si nada depende (409), quitar un equipo de una línea siempre permitido | **Acordada (Fase 3)** |
| Operarios dados de baja y líneas | No se asignan a líneas; al darlos de baja se eliminan sus asignaciones a líneas (además de sus planes no finalizados). Reactivarlos no las restituye | **Acordada (Fase 3)** |
| Hash de contraseñas (Fase 2) | `bcrypt` directo con SHA-256 previo (sin `passlib`) | **Acordada (Fase 2)** |

## Contrato con el frontend

- El contrato de la API es `/openapi.json`; los cambios que rompan endpoints publicados se avisan.
- Autenticación: cabecera `Authorization: Bearer <token>`.
- Errores: cuerpo `{"detail": "..."}` (formato por defecto de FastAPI).
- CORS: orígenes configurables con la variable `CORS_ORIGINS`.


## Fase 5 (propuestas)

Ver `docs/ejecucion-y-reinspecciones.md`: asignación solo por administrador, cierre explícito del plan, primera intervención → `in_execution`, resolución por cualquier técnico autorizado en la línea, técnico de apoyo autorizado en la línea.


## Fase 5 (confirmadas)

Las cinco decisiones propuestas quedaron confirmadas por el equipo.

## Fase 6 (propuestas)

Ver `docs/sensores-y-cache.md`: quién carga y quién analiza lecturas, rangos plausibles y unidades, lecturas repetidas ignoradas, caducidad de 300 s.


## Fase 6 – ajuste: series temporales

Las lecturas de sensores pasaron a una colección de series temporales de MongoDB (objetivo: soportar muchas consultas simultáneas). Consecuencia: sin índice único; la unicidad `(equipo, sensor, instante)` la comprueba la aplicación y dos lotes idénticos enviados a la vez podrían duplicarse. Ver `docs/sensores-y-cache.md`.


## Fase 7 (reportes)

Ver `docs/reportes.md`. Decisiones tomadas al implementarla (propuestas, pendientes de confirmar):
visibilidad por rol (técnico: líneas autorizadas; operario: líneas asignadas; jefe y administrador:
todas), correlación de Pearson entre criticidad y cumplimiento por intervención, ranking de 10 tareas
por línea, promedio del turno agrupado e incluyendo al propio operario, ejecución = intervención
registrada en planes finales, PDF con `reportlab`.


## Fase 8 (cierre)

Decisiones tomadas al implementarla (propuestas, pendientes de confirmar):

| Tema | Decisión | Estado |
|---|---|---|
| Patrón Observer | `EventBus` síncrono en `app/core/events.py`; `plan_states.transition` publica `PlanStatusChanged` y el observador por defecto lo registra en el log. Un observador que falla no interrumpe la operación | Propuesta |
| `SECRET_KEY` | Con `APP_ENV` distinto de `development` o `test`, la API no arranca con la clave por defecto ni con menos de 32 caracteres | Propuesta |
| Datos de demostración | Script idempotente `seed_demo`; contraseña común configurable; solo para demostraciones | Propuesta |
| Lecturas simuladas | Paseo aleatorio dentro de los rangos válidos, marcas alineadas al intervalo (repetir no duplica) | Propuesta |
| Prueba de carga | Script con biblioteca estándar (sin dependencias nuevas) contra `GET /equipment/{id}/status` | Propuesta |
| Versión | 1.0.0 | – |
