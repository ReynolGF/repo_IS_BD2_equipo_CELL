# Pendientes de las fases implementadas (0 a 4)

Estado a 14 de noviembre de 2026. Todo lo entregado pasa Ruff, mypy y compileall; **las pruebas de
integración y la migración nunca se han ejecutado contra una base de datos real**.

## 1. Verificaciones que solo puede hacer el equipo

| Qué | Cómo |
|---|---|
| Ejecutar las pruebas por primera vez | `pytest -m "not integration"` y `pytest -m integration` (con Docker encendido). Es lo primero: puede haber fallos que aquí no se vieron |
| Aplicar la migración inicial | `docker compose up --build`, o `alembic upgrade head`. La prueba `test_migrations.py` comprueba que coincide con los modelos |
| Confirmar que el CI funciona | Abrir un PR y ver que el check `test` pasa |
| Probar en Windows y Linux | Tarea F0-10 (requisito de IS: multiplataforma) |
| Sustituir los usuarios de ejemplo en `CODEOWNERS` | Por los usuarios reales de GitHub |
| Proteger `main` | Revisión obligatoria y check `test` obligatorio |

## 2. Funcionalidades que faltan

| Fase | Pendiente | Issue |
|---|---|---|
| 1 | Script de datos de ejemplo (seed), necesario para demostrar y para probar reportes | F1-11 |
| 1 | Actualizar el informe con el modelo final (`users`, `line_authorization`, `is_active`, RESTRICT) | F1-10 |
| 2 | Revocar tokens (cierre de sesión en el servidor) | – |
| 2 | Límite de intentos de login | – |
| 2 | Recuperar contraseña (hoy solo el administrador la cambia con `PATCH /users/{id}`) | – |
| 2 | Flujo de login y manejo de 401/403 en el frontend | F2-12 |
| 3 | Detección de duplicados por similitud (hoy solo texto normalizado) | – |
| 3 | Actualizar la caché de Redis al cambiar el estado operativo | F6-08 |
| 3 | Historial de estados operativos (hoy solo el vigente; el histórico de sensores irá en MongoDB) | F6 |
| 3 | Exigir una `SECRET_KEY` segura fuera de desarrollo (hoy solo hay un aviso de PyJWT) | – |

## 3. Decisiones por confirmar en equipo

Marcadas como **Propuesta** en `decisiones-backend.md` y `lineas-equipos-y-tareas.md`.

| Tema | Propuesta actual | Bloquea |
|---|---|---|
| Significado de `cobertura_sistemas` | **Acordada:** número de sistemas distintos que cubre el plan | – |
| Porcentajes por tipo | **Acordada:** redondeo al entero más cercano; suma entre 99 y 101 | – |
| Criterios de equilibrio (consulta 5) | Desviación ≤ 10 puntos, cobertura exacta y ningún equipo con más del doble de su parte equitativa. **Acordada** | F7 |
| Doble asignación | **Acordada:** la evita el administrador; la base de datos impide dos planes el mismo día | – |
| Duplicados semánticos de tareas | **Acordada** (texto normalizado) | – |
| Plan rechazado | **Acordada:** se conserva, se desasignan sus operarios y no admite cambios | – |
| Cumplimiento | **Acordada:** intervenciones «cumplida» / intervenciones registradas | F7 |
| Planes de un operario dado de baja | **Acordada:** se le desasigna de los planes no finalizados | – |
| Quién administra líneas, equipos y asignaciones | **Acordada:** solo el administrador | – |
| Quién crea tareas | **Acordada:** cualquier técnico activo sobre cualquier equipo | – |
| Quién cambia el estado operativo | **Acordada:** técnicos y administradores | – |
| Borrado de líneas, equipos y tareas | **Acordada:** solo si nada depende de ellos (409) | – |
| Operario dado de baja y líneas | **Acordada:** no se puede asignar y, al darlo de baja, se eliminan sus asignaciones a líneas | – |
| Quitar un equipo de una línea | **Acordada:** siempre permitido; no toca tareas ni planes | – |

## 4. Limitaciones conocidas

- La clave foránea compuesta de `plan` solo comprueba que exista la fila en `line_authorization`,
  no que `can_generate` sea verdadero: la Fase 4 ya llama a `require_generate` y
  `require_validate`; cualquier código nuevo que cree o valide planes debe hacer lo mismo.
- Un token vale hasta que caduca; cambiar la contraseña no invalida los ya emitidos (desactivar la
  cuenta sí).
- No se puede cambiar el rol de un usuario: hay que crear otro.
- Una fila de `users` sin fila de subtipo podría borrarse con SQL directo (la API no lo permite).
- Quitar un equipo de una línea puede dejar tareas en planes antiguos que ya no «corresponden» a
  la línea.
- mypy solo comprueba `app`, no `tests`.

## 5. Requisitos de Ingeniería de Software

| Requisito | Estado |
|---|---|
| Control de versiones | Listo; falta mantener commits y PR ordenados |
| Herramienta CASE de planificación | GitHub Projects: falta crearlo con la estructura propuesta |
| Multiplataforma | Docker Compose listo; falta verificar |
| Requisitos funcionales | RF1–RF16, RF35–RF37 y RF41 implementados; el resto pendiente |
| Buenas prácticas y docstrings | Ruff con regla `D` activo |
| Al menos 2 patrones de diseño | Repository y Strategy (`app/generators/strategies.py`) aplicados; Observer es opcional |


## Actualización Fase 5

RF17–RF24 implementados (ver `docs/ejecucion-y-reinspecciones.md`). La desasignación al dar de baja un operario ya la cubría la Fase 2. Pendientes de confirmar: las 5 decisiones propuestas de ese documento. Las pruebas de integración de la Fase 5 aún no se han ejecutado contra PostgreSQL.


## Actualización Fase 6

RF38–RF42 implementados (ver `docs/sensores-y-cache.md`). Decisiones 1–5 de la Fase 5 confirmadas por el equipo. Nuevos pendientes: autenticación por clave de API para los sensores (hoy ingiere un técnico o administrador); agregados precalculados por hora/día si crece el volumen; las pruebas de integración de las Fases 5 y 6 aún no se han ejecutado contra bases reales.


## Actualización: decisiones confirmadas

El equipo confirmó los criterios de equilibrio, la métrica de cumplimiento, quién crea tareas, el estado operativo, el borrado, quitar equipos de una línea y la criticidad como preferencia. Cambio de código: al dar de baja a un operario ahora también se eliminan sus asignaciones a líneas (`services/users.py::_release_operator_lines`). Siguen como propuesta: las decisiones de validación y revisión de la Fase 4 y las de la Fase 6.


## Actualización Fase 7

RF25–RF34 implementados (ver `docs/reportes.md`). Las decisiones del 10 de diciembre quedaron
aplicadas (criterios de equilibrio y métrica de cumplimiento en los reportes; baja de operarios
elimina sus asignaciones a líneas). Nuevos pendientes: confirmar las decisiones propias de los
reportes (ver `decisiones-backend.md`), agregados precalculados si crece el volumen, y ejecutar las
pruebas de integración de las Fases 5, 6 y 7 contra servicios reales. Queda la Fase 8 (cierre).
