# Fase 5 – Asignación, ejecución y reinspecciones (RF17–RF24)

## Flujo

1. El jefe de planta aprueba un plan (Fase 4) → estado `approved`.
2. El **administrador** asigna el plan a operarios de su línea y a una fecha (RF17).
3. El operario consulta sus planes agrupados por línea (RF18).
4. El operario registra intervenciones sobre tareas del plan (RF19, RF20). La primera pasa el plan a `in_execution`.
5. El operario (o jefe/administrador) cierra el plan → `completed`.
6. Si una intervención no quedó bien, su autor pide una reinspección (RF21), opcionalmente con un técnico de apoyo (RF22). Un técnico autorizado en la línea la resuelve (RF23) y el operario consulta el resultado (RF24).

## Endpoints

| Método y ruta | Quién | Qué hace |
|---|---|---|
| `POST /plans/{id}/assignments` | administrador | Asigna operario + fecha (201) |
| `GET /plans/{id}/assignments` | administrador, jefe | Lista asignaciones |
| `DELETE /plans/{id}/assignments/{id_operator}/{fecha}` | administrador | Quita la asignación (204) |
| `GET /operators/me/plans?from_date=` | operario | Sus planes agrupados por línea |
| `GET /plans/{id}` | técnico, jefe, admin, operario asignado | Detalle del plan |
| `POST /plans/{id}/interventions` | operario asignado | Registra intervención (201) |
| `GET /plans/{id}/interventions?id_task=` | operario (solo las suyas), técnico de la línea, jefe, admin | Lista |
| `POST /plans/{id}/complete` | operario asignado, jefe, admin | Cierra el plan |
| `POST /interventions/{id}/reinspections` | operario autor | Solicita reinspección (201) |
| `GET /reinspections?status=&id_plan=` | todos, con alcance por rol | Lista paginada |
| `GET /reinspections/{id}` | autor, técnicos de la línea, jefe, admin | Estado y resultado |
| `POST /reinspections/{id}/resolve` | técnico autorizado en la línea | Resuelve |

`PlanRead` y `PlanDetail` (en `GET /plans` y `GET /plans/{id}`) incluyen `is_assigned: bool`,
derivado de `plan_operator_assignment`. Así cualquier rol que puede leer el plan conoce el estado
visual «asignado» sin acceder al listado nominal de asignaciones, que sigue siendo solo para
administrador y jefe de planta (`GET /plans/{id}/assignments` responde 403 a técnicos y operarios).

## Reglas

- **Asignación**: plan en `approved` o `in_execution`; operario activo y de la línea del plan (422 si no); un operario no puede tener dos planes el mismo día (409, indica el otro plan); repetir la misma asignación es idempotente. No se quitan asignaciones de planes finalizados (409).
- **Intervención**: solo el operario asignado (403); la tarea debe pertenecer al plan (422); plan en `approved`/`in_execution` (409). Fecha y hora las pone el servidor. Una tarea admite varias intervenciones.
- **RF20**: no registrar nada no equivale a incumplimiento; el sistema nunca crea intervenciones automáticas.
- **Reinspección**: solo sobre intervenciones propias; no puede haber dos pendientes sobre la misma intervención (409); el técnico de apoyo debe estar activo y autorizado en la línea (422). Resolver registra técnico, fecha y resultado manual y **no modifica** el resultado de la intervención original.
- **Baja de un operario** (Fase 2): se desasigna de todos los planes no finalizados.

## Decisiones (confirmadas por el equipo)

1. Solo el administrador asigna planes (coherente con las demás asignaciones).
2. Cierre explícito con `POST /plans/{id}/complete`; no se cierra solo.
3. La primera intervención pasa el plan a `in_execution`.
4. Cualquier técnico autorizado en la línea puede resolver, no solo el de apoyo.
5. El técnico de apoyo debe estar autorizado en la línea del plan.

## Pruebas

`tests/integration/test_execution_api.py` y `test_reinspections_api.py` (requieren PostgreSQL; no se pudieron ejecutar en el entorno de desarrollo del asistente, solo Ruff, mypy y compilación).