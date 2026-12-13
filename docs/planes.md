# Generación, validación y revisión de planes (Fase 4)

Cubre RF9–RF16 del informe.

## Flujo y estados

```
generated ──validar──▶ validated ──aprobar──▶ approved ──▶ in_execution ──▶ completed
                           │
                           └──pedir plan nuevo──▶ rejected
```

| Estado | Cómo se llega | Qué admite después |
|---|---|---|
| `generated` | Un técnico genera el plan | Validación |
| `validated` | Un técnico con `can_validate` en la línea lo valida | Revisión del jefe de planta |
| `approved` | El jefe aprueba | Asignación a operarios y ejecución (Fase 5) |
| `rejected` | El jefe pide un plan nuevo | **Nada**: estado final |
| `in_execution`, `completed` | Fase 5 | `completed` es final |

Todas las transiciones pasan por `app/services/plan_states.py`, que contiene la única tabla de
transiciones permitidas. Una transición no permitida da 409.

**Plan rechazado:** se desasigna a todos sus operarios, se conserva en la base de datos como
registro (sus tareas y su revisión siguen consultables) y no admite validación, revisión ni
asignación. Los planes no tienen endpoints para añadir o quitar tareas: las tareas quedan fijas al
generarlos.

## Endpoints

| Método y ruta | Quién | Qué hace |
|---|---|---|
| `POST /plans/generate` | Técnico con `can_generate` en la línea | Genera y guarda el plan (201). Devuelve el detalle |
| `GET /plans` | Técnico (sus líneas), jefe, administrador | Lista con filtros `id_line`, `status`, `id_creator_technician`; paginación |
| `GET /plans/{id}` | Igual | Detalle: parámetros, tareas, distribución real, validaciones y revisión |
| `POST /plans/{id}/validate` | Técnico con `can_validate` en la línea | `{observations?}`: valida un plan `generated` |
| `POST /plans/{id}/review` | Jefe de planta | `{decision, observations?, new_generation_criteria?}`: aprueba o pide plan nuevo |

El operario no consulta planes aquí: lo hará con sus planes asignados (Fase 5).

### Parámetros de `POST /plans/generate`

| Campo | Significado |
|---|---|
| `id_line` | Línea del plan |
| `criticality_level` | `low`, `medium` o `high`: nivel que se prefiere |
| `preventive_percentage`, `corrective_percentage`, `predictive_percentage` | Proporción por tipo; admiten decimales |
| `system_coverage` | Número de equipos distintos que cubre el plan (exacto) |
| `total_task_count` | Número de tareas del plan (exacto, máximo 500) |
| `task_ids` | Opcional: armar el plan solo con estas tareas |
| `id_origin_revision` | Opcional: revisión del jefe que pidió este plan nuevo |
| `strategy` | Opcional: `proximity` (por defecto) o `most_critical` |

**Porcentajes.** Cada uno se redondea al entero más cercano (33,5 → 34) y la suma de los tres
enteros debe estar entre 99 y 101; si no, 422. Se guardan los enteros. Por ejemplo, un tercio de
cada tipo (33,33 + 33,33 + 33,34) se guarda como 33 + 33 + 33 = 99.

## Cómo elige las tareas el generador

El código está en `app/generators/` y no depende de la base de datos.

1. **Candidatas:** tareas de los equipos de la línea, de cualquier técnico (RF8), o solo las de
   `task_ids`. Un tipo con 0 % no se usa nunca.
2. **Orden:** la estrategia ordena las candidatas. `proximity` prefiere las de criticidad más
   cercana a la pedida (con `medium`, las `high` antes que las `low`); `most_critical` prefiere
   siempre las más críticas. La criticidad es una preferencia, no un filtro.
3. **Equipos:** elige exactamente `system_coverage` equipos, los que tienen las mejores tareas; si
   no suman tareas suficientes, cambia el equipo con menos tareas por otro que tenga más.
4. **Cobertura:** cada equipo elegido aporta primero su mejor tarea.
5. **Completar:** añade tareas del tipo más rezagado respecto a la proporción pedida; dentro del
   tipo, la mejor según la estrategia y, a igual preferencia, la del equipo con menos tareas, para
   repartir.

El resultado es determinista. Si no se puede (menos equipos que la cobertura, menos tareas que el
total, ids de otra línea…), responde 422 con el motivo y no guarda nada. La creación del plan y
de sus tareas es una sola transacción.

Si un tipo no tiene tareas suficientes, el plan se completa con otros tipos: la distribución real
(`actual_type_counts`) puede diferir de la pedida. Esa diferencia es lo que mide el equilibrio de la
consulta 5 de los reportes.

## Decisiones tomadas en esta fase

| Tema | Decisión | Estado |
|---|---|---|
| Redondeo y tolerancia de porcentajes | Entero más cercano; suma entre 99 y 101 | **Acordada** |
| Plan rechazado | Se conserva, se desasignan sus operarios y no admite cambios | **Acordada** |
| Criticidad del plan | Preferencia, no filtro | **Acordada** |
| Validaciones y revisiones por plan | Una validación (solo en `generated`) y una revisión (solo en `validated`) | Propuesta |
| El jefe revisa | Solo planes ya validados por un técnico | Propuesta |
| Validar el propio plan | Permitido si el técnico tiene `can_validate` | Propuesta |
| Plan nuevo tras un rechazo | Un técnico lo genera con `id_origin_revision`; cada revisión origina como máximo un plan, en la misma línea | Propuesta |
| Estrategia de ordenación | Parámetro opcional `strategy` (patrón *Strategy*) | Propuesta |
