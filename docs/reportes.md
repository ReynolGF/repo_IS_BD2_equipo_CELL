# Reportes y consultas (Fase 7, RF25 a RF34)

Los reportes son **consultas sobre el esquema existente**: no hay tablas ni migraciones nuevas.
Todos los endpoints son `GET /reports/...`, los puede usar cualquier usuario autenticado y
devuelven la misma estructura (`Report`):

```json
{
  "title": "Tareas más ejecutadas de la línea Línea 1",
  "generated_at": "2026-12-10T20:00:00Z",
  "filters": {"id_line": 1, "limit": 10},
  "tables": [{"name": "tasks", "title": "...", "columns": [{"key": "executions", "label": "Ejecuciones", "type": "number"}], "rows": [{"executions": 4}]}],
  "chart": {"kind": "bar", "title": "...", "labels": ["low", "medium", "high"], "series": [{"name": "Ejecuciones", "values": [2, 0, 3]}]}
}
```

Los porcentajes van de 0 a 100; un porcentaje sin datos es `null`. Tipos de columna: `text`,
`number`, `percent`, `date`, `boolean`.

## Parámetros comunes

| Parámetro | Efecto |
|---|---|
| `sort_by` | Clave de una columna (RF34). Si ninguna tabla la tiene, 422 con las opciones válidas. Los vacíos van al final |
| `order` | `asc` (por defecto) o `desc` |
| `format` | `json` (por defecto) o `pdf` (RF33): descarga el mismo reporte, ya ordenado, como PDF A4 apaisado con tablas y gráfico |

## Visibilidad (RF25)

| Rol | Líneas que puede consultar |
|---|---|
| Administrador y jefe de planta | Todas |
| Técnico | Aquellas en las que tiene autorización |
| Operario | Aquellas a las que está asignado |

Pedir una línea ajena da 403; una línea inexistente, 404. Sin `id_line` (donde es opcional) el
reporte incluye todas las líneas visibles.

## Endpoints

| Endpoint | RF | Contenido |
|---|---|---|
| `GET /reports/line-plans?id_line=` | 26 | Planes de la línea: creador, fecha de creación y parámetros (porcentajes, cobertura, total de tareas) |
| `GET /reports/top-tasks?id_line=&limit=10` | 27 | Tareas con más intervenciones en los planes finales (aprobado, en ejecución, completado), con criticidad y sistema; resumen por criticidad |
| `GET /reports/validated-plans?id_technician=` | 28 | Planes validados por un revisor, con fecha y observaciones (solo líneas visibles) |
| `GET /reports/operator-performance?id_plan=` | 29 | Cumplimiento por operario y criticidad dentro de un plan, y comparación por criticidad |
| `GET /reports/lines-comparison?id_line=&only_final=` | 30 | Por plan: tareas por criticidad, sistemas cubiertos, % reales, veredicto de equilibrio y motivos; tabla de tareas por sistema |
| `GET /reports/criticality-performance?id_line=` | 31 | Cumplimiento por línea y criticidad y coeficiente de Pearson criticidad–cumplimiento |
| `GET /reports/top-non-compliance?id_line=` | 31 | Las 10 tareas con más incumplimiento por línea, con técnico creador y línea |
| `GET /reports/reinspection-vs-shift?id_line=` | 32 | Operarios que pidieron reinspección frente al promedio de cumplimiento de su turno en la línea |

## Reglas acordadas

- **Cumplimiento** = intervenciones `fulfilled` / intervenciones registradas. `partial` y
  `unfulfilled` cuentan como no cumplidas; no registrar nada nunca es un incumplimiento (RF20).
- **Equilibrio** (`app/services/plan_balance.py`): un plan está equilibrado si (1) el % real de
  cada tipo difiere del solicitado en ≤ 10 puntos, (2) cubre exactamente los sistemas solicitados y
  (3) ningún equipo tiene más del doble de su parte equitativa (total de tareas / sistemas).
- **Correlación**: Pearson entre la criticidad de la tarea (baja 1, media 2, alta 3) y el resultado
  de cada intervención (1 cumplida, 0 en otro caso), calculado por línea con `corr` de PostgreSQL.
  `null` («datos insuficientes») si una de las dos variables no varía. Un coeficiente negativo
  significa que a mayor criticidad, menos cumplimiento.
- **Ranking de incumplimiento**: tasa = 100 − % cumplimiento, solo tareas con al menos una
  intervención; desempates por más intervenciones y menor id. Diez por línea.
- **Turno** (RF32): promedio agrupado (cumplidas / intervenciones) de todos los operarios del mismo
  turno en esa línea, incluido el propio operario.
- Una intervención pertenece a la línea de su plan.

## Límites conocidos

- Las agregaciones se calculan al consultar; si el volumen crece habría que precalcularlas.
- El PDF dibuja un gráfico de barras (máximo 30 barras) y no admite plantillas personalizadas
  (mejora opcional del informe).
- Las pruebas de integración de esta fase necesitan Docker y aún no se han ejecutado contra
  PostgreSQL real.
