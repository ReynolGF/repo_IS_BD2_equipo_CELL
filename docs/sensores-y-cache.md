# Fase 6 – Sensores (MongoDB) y estado operativo con caché (Redis) (RF38–RF42)

PostgreSQL sigue siendo la fuente de verdad de equipos y líneas. MongoDB guarda el histórico de
lecturas y Redis acelera la consulta del estado operativo. Ninguno de los dos altera el modelo
relacional ni la 3FN.

## 1. Lecturas de sensores en MongoDB (RF38, RF39, RF40)

**Colección `sensor_readings`: serie temporal de MongoDB** (solo adición; nunca se borra). Se eligió
este tipo de colección porque el objetivo de usar MongoDB es soportar muchas escrituras y consultas
simultáneas sobre datos ordenados por tiempo: MongoDB agrupa las lecturas en *buckets* por equipo,
sensor y tramo de tiempo, lo que comprime el almacenamiento y acelera las consultas por período.

```json
{ "measured_at": "2026-11-01T10:00:00Z",
  "meta": { "id_equipment": 12, "sensor_type": "temperature" },
  "value": 70.5 }
```

- Se crea con `timeseries={timeField: "measured_at", metaField: "meta", granularity: "minutes"}`
  la primera vez que se guarda un lote (idempotente). La granularidad se ajusta en
  `TIMESERIES_OPTIONS` (`app/repositories/sensors.py`); `seconds` si los sensores midieran con
  mucha más frecuencia.
- Índice compuesto `ix_reading_equipment_sensor_moment` sobre
  `(meta.id_equipment, meta.sensor_type, measured_at)`: sirve a las consultas por equipo, sensor y
  período, y a las de línea con `$in` de equipos. Requiere MongoDB 5.0+ (el proyecto usa `mongo:7`).
- **Las series temporales no admiten índices únicos.** La clave lógica
  `(id_equipment, sensor_type, measured_at)` la hace cumplir la aplicación: antes de insertar se
  descartan las repetidas del lote y las que ya existen (una consulta con `$in` por lote).
  **Limitación:** dos lotes idénticos enviados exactamente a la vez podrían duplicar lecturas, y
  los agregados las contarían dos veces. Con un único proceso que ingiere cada sensor (lo normal)
  no ocurre; si hiciera falta una garantía total habría que serializar la ingesta por equipo.
- Tampoco se pueden modificar lecturas: es coherente con un histórico de solo adición.
- `id_equipment` es una referencia **lógica**: MongoDB no tiene claves foráneas, así que la
  aplicación comprueba en PostgreSQL que el equipo exista (404 si no).
- **Colección `sensor_readings_rejected`** (normal): `{id_equipment, received_at, reason, raw}`; las
  lecturas incorrectas se separan aquí para su revisión.
- **Migración desde la versión anterior** (colección normal con índice único): si `sensor_readings`
  ya existe como colección normal, la API lo indica con un error y se migra con
  `python -m app.scripts.migrate_sensor_readings` (renombra la vieja a `sensor_readings_old`, crea la
  serie temporal y copia las lecturas; no borra nada). En una base nueva no hace falta.

### Validación (por lectura, no por lote)

Una lectura incorrecta no hace fallar el lote: se guarda aparte y se cuenta en `rejected`.

| Regla | Detalle |
|---|---|
| Tipo de sensor | `temperature`, `vibration` o `pressure` |
| Fecha y hora | ISO 8601 **con zona horaria**; no puede estar más de 5 min en el futuro; se normaliza a UTC y se recorta a milisegundos (precisión de MongoDB) |
| Valor | número finito (no texto ni booleano) dentro del rango plausible |
| Rangos | temperatura −100 a 2000 °C · vibración 0 a 500 mm/s · presión 0 a 100 000 kPa |
| Unidades | los valores llegan **ya convertidos** a °C, mm/s y kPa |
| Repetidas | mismo equipo + sensor + instante: se ignoran (no se sobrescribe) y se cuentan en `duplicates` |

### Endpoints

| Método y ruta | Quién | Qué hace |
|---|---|---|
| `POST /equipment/{id}/readings` | técnico, administrador | Lote de 1 a 1000 lecturas → `{accepted, duplicates, rejected}` (201) |
| `GET /equipment/{id}/readings` | técnico, jefe, administrador | Lecturas, más recientes primero. Filtros `sensor_type`, `date_from`, `date_to`, `limit`, `offset` |
| `GET /equipment/{id}/readings/rejected` | técnico, administrador | Lecturas rechazadas pendientes de revisión |
| `GET /equipment/{id}/readings/stats` | técnico, jefe, administrador | Cantidad, mínimo, máximo y promedio por sensor |
| `GET /lines/{id}/readings/stats` | técnico, jefe, administrador | Lo mismo por equipo y sensor para todos los equipos de la línea |

`stats` admite `sensor_type`, `date_from`, `date_to` (extremos incluidos) y `granularity=none|hour|day`
(con `hour` o `day` cada fila trae `period_start`). Para una línea, los equipos se obtienen de
PostgreSQL y después se agregan sus lecturas con un pipeline de agregación (`$match` → `$group` →
`$sort`) sobre `meta.id_equipment` y `meta.sensor_type`. La agrupación por período usa `$dateTrunc` (MongoDB 5.0+; el proyecto usa `mongo:7`) en UTC.
Se devuelven como máximo 5000 filas.

## 2. Estado operativo con caché en Redis (RF41, RF42)

- Fuente de verdad: `equipment_system.operational_status` y `status_date` (PostgreSQL).
- **Clave:** `equipment:status:{id_equipment}`; valor JSON `{id_equipment, operational_status, status_date}`;
  caducidad 300 s.
- **Lectura (cache-aside):** si la clave está, se responde desde Redis (`source: "cache"`); si falta o
  expiró, se lee de PostgreSQL, se guarda en Redis y se responde (`source: "database"`).
- **Escritura:** `PUT /equipment/{id}/status` confirma el cambio en PostgreSQL y después actualiza la
  caché. Borrar un equipo invalida su clave.
- **Tolerancia a fallos:** si Redis no responde, se registra una advertencia y se sigue con
  PostgreSQL; la caché nunca impide consultar ni cambiar un estado.
- **Límite conocido:** si alguien cambiara la fila por fuera de la API, la caché mostraría el valor
  anterior hasta que expire (como máximo 5 minutos). Todos los cambios del sistema pasan por el servicio.

| Método y ruta | Quién | Qué hace |
|---|---|---|
| `GET /equipment/{id}/status` | cualquier usuario autenticado | Estado vigente del equipo |
| `GET /lines/{id}/equipment-status` | cualquier usuario autenticado | Estado de todos los equipos de la línea (una sola consulta `MGET` a Redis; PostgreSQL solo para los que faltan) |
| `PUT /equipment/{id}/status` | técnico, administrador | Cambia el estado (sin cambios respecto a la Fase 3) |

## 3. Decisiones (propuestas, pendientes de confirmar)

1. Quién carga lecturas: técnico y administrador. No existe un rol de dispositivo; en producción los
   sensores usarían una clave de API (ver pendientes).
2. Quién analiza: técnico, jefe de planta y administrador. El operario solo consulta el estado operativo.
3. Rangos plausibles y unidades canónicas de la tabla anterior (ajustables en
   `app/services/sensor_validation.py`).
4. Una lectura repetida se ignora; no se corrige (histórico de solo adición). La unicidad la
   comprueba la aplicación porque las series temporales no admiten índices únicos.
5. Caducidad de la caché: 300 s (`DEFAULT_TTL_SECONDS`).
6. No se precalculan agregados por hora/día: se calculan al consultar. Con volúmenes grandes, el
   informe sugiere agregados precalculados.

## 4. Pruebas

- Unitarias (se ejecutan sin servicios): `test_sensor_validation.py`, `test_sensor_queries.py`,
  `test_sensor_dedupe.py` (descarte de repetidas con un MongoDB falso),
  `test_status_cache.py` (con un Redis falso, incluido el caso «Redis caído»).
- Integración (requieren Docker: PostgreSQL, MongoDB y Redis con testcontainers):
  `test_sensors_api.py`, `test_equipment_status_api.py`.
- Las pruebas de la API usan un Redis falso en memoria; solo una prueba usa un Redis real.
