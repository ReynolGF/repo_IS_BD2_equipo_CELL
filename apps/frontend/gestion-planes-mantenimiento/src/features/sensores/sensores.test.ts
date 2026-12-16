import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fc from "fast-check";
import {
  SENSOR_METRIC_THRESHOLDS,
  SENSOR_METRIC_UNITS,
  sensorMetricStatus,
} from "./domain/entities/sensorMetrics";
import { buildSimulatedReadings } from "./domain/entities/sensorSimulation";
import {
  ingestReadingSchema,
  ingestReadingsBatchSchema,
  ingestReadingsInputSchema,
  readingStatsQuerySchema,
  rejectedReadingsQuerySchema,
  systemReadingsQuerySchema,
} from "./application/schemas/sensorReading.schema";
import {
  liveSensorQuerySchema,
  sensorHistoryQuerySchema,
} from "./application/schemas/sensorSeries.schema";
import { sensorsSearchSchema } from "./application/schemas/sensorsSearch.schema";
import { createSensorUseCases } from "./application/sensorUseCases";
import { createSensorReadingUseCases } from "./application/sensorReadingUseCases";
import { SensorService } from "./infrastructure/services/sensorService";
import { SensorReadingService } from "./infrastructure/services/sensorReadingService";
import {
  createInitialReadingsState,
  localDateTimeInput,
  readingsReducer,
  type ReadingsState,
} from "./presentation/state/readingsReducer";
import { liveHistoryStore } from "./presentation/state/liveHistoryStore";
import {
  aggregateStatus,
  average,
  buildHistoryChartData,
} from "./presentation/utils/sensorPresentation";
import { ValidationError } from "#/shared/errors/ValidationError";
import { makeSensorSeries } from "#/test/factories";
import type { HttpClient } from "#/shared/http/httpClient";
import type { SensorMetric } from "#/shared/types/domain";

afterEach(() => {
  vi.useRealTimers();
});

describe("sensorMetrics", () => {
  it("define unidades y umbrales de referencia", () => {
    expect(SENSOR_METRIC_UNITS).toEqual({
      temperature: "°C",
      vibration: "mm/s",
      pressure: "kPa",
    });
    expect(SENSOR_METRIC_THRESHOLDS).toEqual({
      temperature: 75,
      vibration: 4.5,
      pressure: 700,
    });
  });

  it("clasifica temperatura en límites exactos", () => {
    expect(sensorMetricStatus("temperature", 74.9)).toBe("normal");
    expect(sensorMetricStatus("temperature", 75)).toBe("warning");
    expect(sensorMetricStatus("temperature", 89.9)).toBe("warning");
    expect(sensorMetricStatus("temperature", 90)).toBe("critical");
    expect(sensorMetricStatus("temperature", -10)).toBe("normal");
  });

  it("clasifica vibración en límites exactos", () => {
    expect(sensorMetricStatus("vibration", -1)).toBe("normal");
    expect(sensorMetricStatus("vibration", 4.4)).toBe("normal");
    expect(sensorMetricStatus("vibration", 4.5)).toBe("warning");
    expect(sensorMetricStatus("vibration", 7.1)).toBe("warning");
    expect(sensorMetricStatus("vibration", 7.1001)).toBe("critical");
  });

  it("clasifica presión con zona normal 500-700 y crítica fuera de 400-800", () => {
    expect(sensorMetricStatus("pressure", 399.9)).toBe("critical");
    expect(sensorMetricStatus("pressure", 400)).toBe("warning");
    expect(sensorMetricStatus("pressure", 499.9)).toBe("warning");
    expect(sensorMetricStatus("pressure", 500)).toBe("normal");
    expect(sensorMetricStatus("pressure", 700)).toBe("normal");
    expect(sensorMetricStatus("pressure", 700.1)).toBe("warning");
    expect(sensorMetricStatus("pressure", 800)).toBe("warning");
    expect(sensorMetricStatus("pressure", 800.1)).toBe("critical");
  });
});

describe("buildSimulatedReadings", () => {
  it("genera tres lecturas deterministas con tipos, fecha y decimales esperados", () => {
    const timestamp = new Date("2026-06-15T10:00:00.000Z").getTime();
    const first = buildSimulatedReadings("10", timestamp);
    const second = buildSimulatedReadings("10", timestamp);
    expect(first).toEqual(second);
    expect(first).toHaveLength(3);
    expect(first.map((item) => item.sensor_type)).toEqual([
      "temperature",
      "vibration",
      "pressure",
    ]);
    expect(first.every((item) => item.measured_at === "2026-06-15T10:00:00.000Z")).toBe(true);
    for (const item of first) {
      expect(Number.isFinite(item.value)).toBe(true);
      expect(item.value).toBeGreaterThanOrEqual(0);
    }
    const temp = first[0]!.value;
    expect(Math.round(temp * 10) / 10).toBe(temp);
    expect(Math.round(first[1]!.value * 100) / 100).toBe(first[1]!.value);
    expect(Math.round(first[2]!.value * 10) / 10).toBe(first[2]!.value);
  });

  it("produce valores distintos para sistemas o instantes distintos", () => {
    const ts = Date.parse("2026-06-15T10:00:00.000Z");
    expect(buildSimulatedReadings("10", ts)).not.toEqual(
      buildSimulatedReadings("11", ts),
    );
    expect(buildSimulatedReadings("10", ts)).not.toEqual(
      buildSimulatedReadings("10", ts + 5000),
    );
  });

  it("propiedades: cualquier sistema/instante produce valores finitos dentro de rangos plausibles", () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 20 }),
        fc.integer({ min: 0, max: 2_000_000_000_000 }),
        (systemId, timestamp) => {
          const readings = buildSimulatedReadings(systemId, timestamp);
          const [temp, vibration, pressure] = readings;
          expect(readings).toHaveLength(3);
          expect(temp?.sensor_type).toBe("temperature");
          expect(vibration?.sensor_type).toBe("vibration");
          expect(pressure?.sensor_type).toBe("pressure");
          expect(temp?.value).toBeGreaterThanOrEqual(-100);
          expect(temp?.value).toBeLessThanOrEqual(2000);
          expect(vibration?.value).toBeGreaterThanOrEqual(0);
          expect(vibration?.value).toBeLessThanOrEqual(500);
          expect(pressure?.value).toBeGreaterThanOrEqual(0);
          expect(pressure?.value).toBeLessThanOrEqual(100000);
        },
      ),
      { numRuns: 60 },
    );
  });
});

describe("schemas de lecturas y sensores", () => {
  const now = new Date("2026-06-15T12:00:00.000Z");

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(now);
  });

  const reading = (overrides: Record<string, unknown> = {}) => ({
    sensor_type: "temperature",
    measured_at: "2026-06-15T11:00:00.000Z",
    value: 60,
    ...overrides,
  });

  it("ingestReadingSchema acepta rangos plausibles y rechaza fuera de rango por sensor", () => {
    expect(
      ingestReadingSchema.parse(reading({ value: -100 })),
    ).toMatchObject({ value: -100 });
    expect(ingestReadingSchema.safeParse(reading({ value: 2000 })).success).toBe(true);
    expect(ingestReadingSchema.safeParse(reading({ value: -100.1 })).success).toBe(false);
    expect(ingestReadingSchema.safeParse(reading({ value: 2000.1 })).success).toBe(false);

    expect(
      ingestReadingSchema.safeParse(
        reading({ sensor_type: "vibration", value: 0 }),
      ).success,
    ).toBe(true);
    expect(
      ingestReadingSchema.safeParse(
        reading({ sensor_type: "vibration", value: 500 }),
      ).success,
    ).toBe(true);
    expect(
      ingestReadingSchema.safeParse(
        reading({ sensor_type: "vibration", value: -0.1 }),
      ).success,
    ).toBe(false);
    expect(
      ingestReadingSchema.safeParse(
        reading({ sensor_type: "vibration", value: 500.1 }),
      ).success,
    ).toBe(false);

    expect(
      ingestReadingSchema.safeParse(
        reading({ sensor_type: "pressure", value: 0 }),
      ).success,
    ).toBe(true);
    expect(
      ingestReadingSchema.safeParse(
        reading({ sensor_type: "pressure", value: 100000 }),
      ).success,
    ).toBe(true);
    expect(
      ingestReadingSchema.safeParse(
        reading({ sensor_type: "pressure", value: 100000.1 }),
      ).success,
    ).toBe(false);
    expect(
      ingestReadingSchema.safeParse(
        reading({ sensor_type: "pressure", value: -1 }),
      ).success,
    ).toBe(false);
  });

  it("ingestReadingSchema valida tipo, fecha no futura tolerada y valores finitos", () => {
    expect(
      ingestReadingSchema.safeParse(reading({ sensor_type: "humidity" })).success,
    ).toBe(false);
    expect(ingestReadingSchema.safeParse(reading({ value: "60" })).success).toBe(false);
    expect(ingestReadingSchema.safeParse(reading({ value: Number.NaN })).success).toBe(false);
    expect(
      ingestReadingSchema.safeParse(reading({ value: Number.POSITIVE_INFINITY })).success,
    ).toBe(false);
    expect(
      ingestReadingSchema.safeParse(reading({ measured_at: "no-fecha" })).success,
    ).toBe(false);
    expect(
      ingestReadingSchema.safeParse(
        reading({ measured_at: "2026-06-15T12:04:59.000Z" }),
      ).success,
    ).toBe(true);
    expect(
      ingestReadingSchema.safeParse(
        reading({ measured_at: "2026-06-15T12:05:01.000Z" }),
      ).success,
    ).toBe(false);
    expect(
      ingestReadingSchema.safeParse(reading({ extra: true })).success,
    ).toBe(false);
  });

  it("valida tamaño de lote entre 1 y 1000 lecturas", () => {
    expect(ingestReadingsBatchSchema.safeParse({ readings: [] }).success).toBe(false);
    expect(
      ingestReadingsBatchSchema.safeParse({ readings: [reading()] }).success,
    ).toBe(true);
    expect(
      ingestReadingsBatchSchema.safeParse({
        readings: Array.from({ length: 1000 }, () => reading()),
      }).success,
    ).toBe(true);
    expect(
      ingestReadingsBatchSchema.safeParse({
        readings: Array.from({ length: 1001 }, () => reading()),
      }).success,
    ).toBe(false);
    expect(
      ingestReadingsInputSchema.safeParse({ systemId: "0", readings: [reading()] }).success,
    ).toBe(false);
    expect(
      ingestReadingsInputSchema.safeParse({ systemId: "10", readings: [] }).success,
    ).toBe(false);
    expect(
      ingestReadingsInputSchema.safeParse({ systemId: "10", readings: [reading()] }).success,
    ).toBe(true);
  });

  it("valida consultas de lecturas: periodo, límites, offset y campos estrictos", () => {
    expect(systemReadingsQuerySchema.parse({})).toEqual({});
    expect(
      systemReadingsQuerySchema.parse({
        sensorType: "vibration",
        dateFrom: "2026-06-01T00:00:00Z",
        dateTo: "2026-06-02T00:00:00+02:00",
        limit: 1,
        offset: 0,
      }),
    ).toEqual({
      sensorType: "vibration",
      dateFrom: "2026-06-01T00:00:00Z",
      dateTo: "2026-06-02T00:00:00+02:00",
      limit: 1,
      offset: 0,
    });
    expect(systemReadingsQuerySchema.safeParse({ limit: 0 }).success).toBe(false);
    expect(systemReadingsQuerySchema.safeParse({ limit: 1001 }).success).toBe(false);
    expect(systemReadingsQuerySchema.safeParse({ limit: 1.5 }).success).toBe(false);
    expect(systemReadingsQuerySchema.safeParse({ offset: -1 }).success).toBe(false);
    expect(
      systemReadingsQuerySchema.safeParse({ dateFrom: "2026-06-01" }).success,
    ).toBe(false);
    const inverted = systemReadingsQuerySchema.safeParse({
      dateFrom: "2026-06-05T00:00:00Z",
      dateTo: "2026-06-01T00:00:00Z",
    });
    expect(inverted.success).toBe(false);
    if (!inverted.success) {
      expect(inverted.error.issues[0]?.message).toBe(
        "La fecha inicial no puede ser posterior a la final.",
      );
    }
    expect(
      systemReadingsQuerySchema.safeParse({
        dateFrom: "2026-06-01T00:00:00Z",
        dateTo: "2026-06-01T00:00:00Z",
      }).success,
    ).toBe(true);
    expect(systemReadingsQuerySchema.safeParse({ extra: 1 }).success).toBe(false);

    expect(rejectedReadingsQuerySchema.parse({ limit: 20, offset: 5 })).toEqual({
      limit: 20,
      offset: 5,
    });
    expect(rejectedReadingsQuerySchema.safeParse({ limit: 0 }).success).toBe(false);
    expect(rejectedReadingsQuerySchema.safeParse({ limit: 1001 }).success).toBe(false);
    expect(rejectedReadingsQuerySchema.safeParse({ offset: -1 }).success).toBe(false);
    expect(rejectedReadingsQuerySchema.safeParse({ extra: 1 }).success).toBe(false);

    expect(
      readingStatsQuerySchema.parse({
        sensorType: "pressure",
        granularity: "day",
        dateFrom: "2026-06-01T00:00:00Z",
      }),
    ).toMatchObject({ granularity: "day" });
    expect(readingStatsQuerySchema.safeParse({ granularity: "week" }).success).toBe(false);
    expect(
      readingStatsQuerySchema.safeParse({
        dateFrom: "2026-06-05T00:00:00Z",
        dateTo: "2026-06-01T00:00:00Z",
      }).success,
    ).toBe(false);
    expect(readingStatsQuerySchema.safeParse({ extra: 1 }).success).toBe(false);
  });

  it("valida consultas de series históricas y en vivo", () => {
    expect(
      sensorHistoryQuerySchema.parse({
        range: "24h",
        lineId: "1",
        systemId: "10",
        metric: "vibration",
      }),
    ).toEqual({
      range: "24h",
      lineId: "1",
      systemId: "10",
      metric: "vibration",
    });
    expect(sensorHistoryQuerySchema.safeParse({ range: "48h" }).success).toBe(false);
    expect(sensorHistoryQuerySchema.safeParse({}).success).toBe(false);
    expect(
      sensorHistoryQuerySchema.safeParse({ range: "1h", lineId: "" }).success,
    ).toBe(false);
    expect(
      sensorHistoryQuerySchema.safeParse({ range: "1h", metric: "humidity" }).success,
    ).toBe(false);
    expect(
      sensorHistoryQuerySchema.safeParse({ range: "30d", extra: 1 }).success,
    ).toBe(false);

    expect(liveSensorQuerySchema.parse({})).toEqual({});
    expect(liveSensorQuerySchema.parse({ lineId: "1", systemId: "10" })).toEqual({
      lineId: "1",
      systemId: "10",
    });
    expect(liveSensorQuerySchema.safeParse({ systemId: "" }).success).toBe(false);
    expect(liveSensorQuerySchema.safeParse({ extra: 1 }).success).toBe(false);
  });

  it("sensorsSearchSchema aplica valores por defecto y recupera de entradas inválidas", () => {
    expect(
      sensorsSearchSchema.parse({
        system: "10",
        line: "1",
        range: "7d",
        metric: "pressure",
      }),
    ).toEqual({ system: "10", line: "1", range: "7d", metric: "pressure" });
    expect(
      sensorsSearchSchema.parse({
        system: 1,
        line: [],
        range: "48h",
        metric: "humidity",
      }),
    ).toEqual({
      system: "",
      line: "",
      range: "24h",
      metric: "vibration",
    });
    expect(sensorsSearchSchema.parse(null)).toEqual({
      system: "",
      line: "",
      range: "24h",
      metric: "vibration",
    });
  });
});

describe("casos de uso de sensores", () => {
  function fakeRepo() {
    return {
      getLive: vi.fn(async () => ({
        timestamp: new Date(),
        systems: [],
      })),
      getHistory: vi.fn(async () => []),
    };
  }

  it("valida y delega consultas de sensores", async () => {
    const repo = fakeRepo();
    const useCases = createSensorUseCases(repo);
    await useCases.getLiveSensors({ systemId: "10" });
    expect(repo.getLive).toHaveBeenCalledWith({ systemId: "10" });
    expect(() => useCases.getLiveSensors({ systemId: "" })).toThrow(
      ValidationError,
    );
    const scope = { allLines: true, lineIds: [] };
    await useCases.getSensorSeries({ range: "24h", metric: "vibration" }, scope);
    expect(repo.getHistory).toHaveBeenCalledWith(
      { range: "24h", metric: "vibration" },
      scope,
    );
    expect(() =>
      useCases.getSensorSeries({ range: "48h" as never }, scope),
    ).toThrow(ValidationError);
    expect(repo.getHistory).toHaveBeenCalledTimes(1);
  });

  it("casos de uso de lecturas validan y delegan cada operación", async () => {
    const repo = {
      listSystemReadings: vi.fn(async () => ({
        items: [],
        total: 0,
        limit: 50,
        offset: 0,
      })),
      listRejectedReadings: vi.fn(async () => ({
        items: [],
        total: 0,
        limit: 20,
        offset: 0,
      })),
      getSystemReadingStats: vi.fn(async () => []),
      getLineReadingStats: vi.fn(async () => []),
      getSystemOperationalStatus: vi.fn(async () => ({
        idSystem: "10",
        operationalStatus: "operational" as const,
        statusDate: new Date(),
        source: "database" as const,
      })),
      updateSystemOperationalStatus: vi.fn(async () => ({
        idSystem: "10",
        operationalStatus: "faulty" as const,
        statusDate: new Date(),
        source: "database" as const,
      })),
      listLineSystemStatus: vi.fn(async () => []),
      ingestReadings: vi.fn(async () => ({
        accepted: 1,
        duplicates: 0,
        rejected: 0,
      })),
    };
    const useCases = createSensorReadingUseCases(repo);
    await useCases.listSystemReadings("10", { limit: 10, offset: 0 });
    expect(repo.listSystemReadings).toHaveBeenCalledWith("10", {
      limit: 10,
      offset: 0,
    });
    expect(() => useCases.listSystemReadings("0", {})).toThrow(ValidationError);
    expect(() => useCases.listSystemReadings("10", { limit: 0 })).toThrow(
      ValidationError,
    );

    await useCases.listRejectedReadings("10", { limit: 20, offset: 0 });
    expect(repo.listRejectedReadings).toHaveBeenCalledWith("10", {
      limit: 20,
      offset: 0,
    });
    expect(() => useCases.listRejectedReadings("0", {})).toThrow(ValidationError);

    await useCases.getSystemReadingStats("10", { granularity: "hour" });
    expect(repo.getSystemReadingStats).toHaveBeenCalledWith("10", {
      granularity: "hour",
    });
    expect(() => useCases.getSystemReadingStats("0", {})).toThrow(
      ValidationError,
    );
    await useCases.getLineReadingStats("1", { sensorType: "pressure" });
    expect(repo.getLineReadingStats).toHaveBeenCalledWith("1", {
      sensorType: "pressure",
    });
    expect(() => useCases.getLineReadingStats("0", {})).toThrow(
      ValidationError,
    );

    await useCases.getSystemOperationalStatus("10");
    expect(repo.getSystemOperationalStatus).toHaveBeenCalledWith("10");
    expect(() => useCases.getSystemOperationalStatus("0")).toThrow(
      ValidationError,
    );
    await useCases.listLineSystemStatus("1");
    expect(repo.listLineSystemStatus).toHaveBeenCalledWith("1");
    expect(() => useCases.listLineSystemStatus("0")).toThrow(ValidationError);

    await useCases.updateSystemOperationalStatus("10", "faulty");
    expect(repo.updateSystemOperationalStatus).toHaveBeenCalledWith(
      "10",
      "faulty",
    );
    expect(() =>
      useCases.updateSystemOperationalStatus("10", "roto" as never),
    ).toThrow(ValidationError);
    expect(() =>
      useCases.updateSystemOperationalStatus("0", "faulty"),
    ).toThrow(ValidationError);

    const input = [
      {
        sensor_type: "temperature" as const,
        measured_at: "2026-06-15T11:00:00.000Z",
        value: 60,
      },
    ];
    await useCases.ingestReadings("10", input);
    expect(repo.ingestReadings).toHaveBeenCalledWith("10", input);
    expect(() => useCases.ingestReadings("0", input)).toThrow(ValidationError);
    expect(() => useCases.ingestReadings("10", [])).toThrow(ValidationError);
  });
});

describe("SensorService", () => {
  function fakeHttp() {
    return {
      get: vi.fn(),
      post: vi.fn(),
      patch: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
      getBlob: vi.fn(),
    };
  }

  function createSensorService(backend: {
    systems?: Array<{ id_equipment: number; name: string; line_ids: number[] }>;
    lines?: Array<{ id_line: number; name: string }>;
    readings?: Record<string, Array<{ sensor_type: string; measured_at: string; value: number }>>;
  }) {
    const http = fakeHttp();
    const systems = backend.systems ?? [
      { id_equipment: 10, name: "Bomba", line_ids: [1, 2] },
      { id_equipment: 11, name: "Motor", line_ids: [2] },
    ];
    const lines = backend.lines ?? [
      { id_line: 1, name: "Línea 1" },
      { id_line: 2, name: "Línea 2" },
    ];
    const readings = backend.readings ?? {};
    http.get.mockImplementation(async (url: string) => {
      if (url === "/equipment?limit=200") {
        return {
          data: { items: systems, total: systems.length, limit: 200, offset: 0 },
        };
      }
      if (url === "/lines?limit=200") {
        return {
          data: { items: lines, total: lines.length, limit: 200, offset: 0 },
        };
      }
      const match = /^\/equipment\/(\d+)\/readings\?(.*)$/.exec(url);
      if (match) {
        const params = new URLSearchParams(match[2] ?? "");
        let items = readings[match[1]!] ?? [];
        const sensorType = params.get("sensor_type");
        if (sensorType) {
          items = items.filter((item) => item.sensor_type === sensorType);
        }
        return {
          data: { items, total: items.length, limit: 100, offset: 0 },
        };
      }
      throw new Error(`GET inesperado ${url}`);
    });
    return {
      service: new SensorService(http as unknown as HttpClient),
      http,
    };
  }

  it("getHistory sin métrica devuelve vacío sin llamadas HTTP", async () => {
    const { service, http } = createSensorService({});
    const result = await service.getHistory(
      { range: "24h" },
      { allLines: true, lineIds: [] },
    );
    expect(result).toEqual([]);
    expect(http.get).not.toHaveBeenCalled();
  });

  it("getHistory filtra por alcance, sistema y línea, ordena puntos y omite series vacías", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-15T12:00:00.000Z"));
    const { service, http } = createSensorService({
      readings: {
        "10": [
          { sensor_type: "vibration", measured_at: "2026-06-15T11:00:00.000Z", value: 3 },
          { sensor_type: "vibration", measured_at: "2026-06-15T10:00:00.000Z", value: 1 },
          { sensor_type: "vibration", measured_at: "fecha-mala", value: 99 },
          { sensor_type: "temperature", measured_at: "2026-06-15T11:00:00.000Z", value: 50 },
        ],
        "11": [
          { sensor_type: "vibration", measured_at: "2026-06-15T11:00:00.000Z", value: 2 },
        ],
      },
    });
    const all = await service.getHistory(
      { range: "24h", metric: "vibration" },
      { allLines: true, lineIds: [] },
    );
    expect(all).toHaveLength(2);
    const first = all.find((item) => item.systemId === "10")!;
    expect(first).toMatchObject({
      id: "10:vibration",
      systemName: "Bomba",
      lineId: "1",
      lineName: "Línea 1, Línea 2",
      metric: "vibration",
      unit: "mm/s",
      threshold: 4.5,
      systemCode: null,
    });
    expect(first.points.map((point) => point.value)).toEqual([1, 3]);
    const readingUrl = String(
      http.get.mock.calls.find(([url]) =>
        String(url).startsWith("/equipment/10/readings?"),
      )?.[0],
    );
    expect(readingUrl).toContain("sensor_type=vibration");
    expect(readingUrl).toContain("limit=1000");
    expect(readingUrl).toContain(
      encodeURIComponent("2026-06-14T12:00:00.000Z"),
    );

    const scoped = await service.getHistory(
      { range: "1h", metric: "vibration" },
      { allLines: false, lineIds: ["2"] },
    );
    expect(scoped.map((item) => item.systemId)).toEqual(["10", "11"]);

    const bySystem = await service.getHistory(
      { range: "24h", metric: "vibration", systemId: "10" },
      { allLines: true, lineIds: [] },
    );
    expect(bySystem.map((item) => item.systemId)).toEqual(["10"]);

    // El sistema 10 pertenece a las líneas 1 y 2: el filtro por línea usa todos sus line_ids.
    const byLine = await service.getHistory(
      { range: "24h", metric: "vibration", lineId: "2" },
      { allLines: true, lineIds: [] },
    );
    expect(byLine.map((item) => item.systemId)).toEqual(["10", "11"]);
  });

  it("getHistory devuelve vacío si no hay sistemas visibles o lecturas válidas", async () => {
    const { service, http } = createSensorService({
      readings: { "10": [], "11": [] },
    });
    const none = await service.getHistory(
      { range: "24h", metric: "temperature", systemId: "99" },
      { allLines: true, lineIds: [] },
    );
    expect(none).toEqual([]);
    expect(
      http.get.mock.calls.some(([url]) => String(url).includes("/readings?")),
    ).toBe(false);

    const noValid = await createSensorService({
      readings: {
        "10": [{ sensor_type: "temperature", measured_at: "mala", value: 1 }],
      },
    }).service.getHistory(
      { range: "24h", metric: "temperature" },
      { allLines: true, lineIds: [] },
    );
    expect(noValid).toEqual([]);
  });

  it("getLive sin sistema devuelve snapshot vacío", async () => {
    const { service, http } = createSensorService({});
    const snapshot = await service.getLive({});
    expect(snapshot.systems).toEqual([]);
    expect(http.get).not.toHaveBeenCalled();
  });

  it("getLive toma la lectura más reciente por métrica y calcula estado y umbrales", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-15T12:00:00.000Z"));
    const { service } = createSensorService({
      readings: {
        "10": [
          { sensor_type: "temperature", measured_at: "2026-06-15T11:00:00Z", value: 95 },
          { sensor_type: "temperature", measured_at: "2026-06-15T10:00:00Z", value: 30 },
          { sensor_type: "vibration", measured_at: "2026-06-15T10:30:00Z", value: 5 },
          { sensor_type: "pressure", measured_at: "invalid", value: 1 },
        ],
      },
    });
    const snapshot = await service.getLive({ systemId: "10" });
    expect(snapshot.timestamp).toEqual(new Date("2026-06-15T11:00:00Z"));
    expect(snapshot.systems).toHaveLength(1);
    const metrics = snapshot.systems[0]!.metrics;
    expect(metrics.temperature).toMatchObject({
      seriesId: "10:temperature",
      value: 95,
      unit: "°C",
      threshold: 75,
      status: "critical",
      updatedAt: new Date("2026-06-15T11:00:00Z"),
    });
    expect(metrics.vibration).toMatchObject({
      value: 5,
      status: "warning",
    });
    expect(metrics.pressure).toBeUndefined();
  });

  it("getLive sin lecturas devuelve sistemas sin métricas y fecha actual", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-15T12:00:00.000Z"));
    const { service } = createSensorService({ readings: { "10": [] } });
    const snapshot = await service.getLive({ systemId: "10" });
    expect(snapshot).toEqual({
      timestamp: new Date("2026-06-15T12:00:00.000Z"),
      systems: [{ systemId: "10", metrics: {} }],
    });
  });
});

describe("SensorReadingService", () => {
  function fakeHttp() {
    const http = {
      get: vi.fn(
        async (_url: string, _auth?: boolean): Promise<{ data: unknown }> => ({
          data: {},
        }),
      ),
      put: vi.fn(async () => ({ data: {} })),
      post: vi.fn(async () => ({ data: {} })),
      patch: vi.fn(),
      delete: vi.fn(),
      getBlob: vi.fn(),
    };
    return http;
  }

  const dtoReading = {
    id_equipment: 10,
    sensor_type: "temperature",
    measured_at: "2026-06-15T11:00:00.000Z",
    value: 61.5,
  };

  it("lista lecturas del sistema con parámetros y mapeo a dominio", async () => {
    const http = fakeHttp();
    http.get.mockResolvedValueOnce({
      data: { items: [dtoReading], total: 1, limit: 50, offset: 0 },
    });
    const service = new SensorReadingService(http as unknown as HttpClient);
    const page = await service.listSystemReadings("10", {
      sensorType: "temperature",
      dateFrom: "2026-06-01T00:00:00Z",
      dateTo: "2026-06-02T00:00:00Z",
      limit: 50,
      offset: 0,
    });
    const url = String(http.get.mock.calls[0]?.[0]);
    expect(url).toContain("/equipment/10/readings?");
    expect(url).toContain("sensor_type=temperature");
    expect(url).toContain("limit=50");
    expect(url).toContain("offset=0");
    expect(http.get.mock.calls[0]?.[1]).toBe(true);
    expect(page).toEqual({
      items: [
        {
          idSystem: "10",
          sensorType: "temperature",
          measuredAt: new Date("2026-06-15T11:00:00.000Z"),
          value: 61.5,
        },
      ],
      total: 1,
      limit: 50,
      offset: 0,
    });
  });

  it("omite query string cuando no hay parámetros", async () => {
    const http = fakeHttp();
    http.get.mockResolvedValueOnce({
      data: { items: [], total: 0, limit: 50, offset: 0 },
    });
    const service = new SensorReadingService(http as unknown as HttpClient);
    await service.listSystemReadings("10", {});
    expect(http.get).toHaveBeenCalledWith("/equipment/10/readings", true);
  });

  it("mapea lecturas rechazadas, estadísticas por sistema y línea y estado", async () => {
    const http = fakeHttp();
    const service = new SensorReadingService(http as unknown as HttpClient);
    http.get.mockResolvedValueOnce({
      data: {
        items: [
          {
            id_equipment: 10,
            received_at: "2026-06-15T11:00:00.000Z",
            reason: "Fuera de rango",
            raw: "{}",
          },
        ],
        total: 1,
        limit: 20,
        offset: 0,
      },
    });
    const rejected = await service.listRejectedReadings("10", {
      limit: 20,
      offset: 0,
    });
    expect(rejected.items[0]).toEqual({
      idSystem: "10",
      receivedAt: new Date("2026-06-15T11:00:00.000Z"),
      reason: "Fuera de rango",
      raw: "{}",
    });
    expect(http.get.mock.calls.at(-1)?.[0]).toBe(
      "/equipment/10/readings/rejected?limit=20&offset=0",
    );

    const statsDto = {
      id_equipment: 10,
      sensor_type: "temperature",
      period_start: null,
      count: 5,
      min: 10,
      max: 20,
      avg: 15,
    };
    http.get.mockResolvedValueOnce({ data: [statsDto] });
    const stats = await service.getSystemReadingStats("10", {
      sensorType: "temperature",
      granularity: "hour",
    });
    expect(stats).toEqual([
      {
        idSystem: "10",
        sensorType: "temperature",
        periodStart: null,
        count: 5,
        min: 10,
        max: 20,
        avg: 15,
      },
    ]);
    const statsUrl = String(http.get.mock.calls.at(-1)?.[0]);
    expect(statsUrl).toContain("/equipment/10/readings/stats?");
    expect(statsUrl).toContain("sensor_type=temperature");
    expect(statsUrl).toContain("granularity=hour");

    http.get.mockResolvedValueOnce({
      data: [{ ...statsDto, period_start: "2026-06-15T10:00:00.000Z" }],
    });
    const lineStats = await service.getLineReadingStats("1", {
      dateFrom: "2026-06-01T00:00:00Z",
    });
    expect(lineStats[0]?.periodStart).toEqual(new Date("2026-06-15T10:00:00.000Z"));
    expect(String(http.get.mock.calls.at(-1)?.[0])).toContain(
      "/lines/1/readings/stats?date_from=",
    );

    http.get.mockResolvedValueOnce({
      data: {
        id_equipment: 10,
        operational_status: "faulty",
        status_date: "2026-06-15T10:00:00.000Z",
        source: "cache",
      },
    });
    const status = await service.getSystemOperationalStatus("10");
    expect(status).toEqual({
      idSystem: "10",
      operationalStatus: "faulty",
      statusDate: new Date("2026-06-15T10:00:00.000Z"),
      source: "cache",
    });
  });

  it("actualiza estado operativo con PUT y luego GET", async () => {
    const http = fakeHttp();
    http.get.mockResolvedValueOnce({
      data: {
        id_equipment: 10,
        operational_status: "under_maintenance",
        status_date: "2026-06-15T10:00:00.000Z",
        source: "database",
      },
    });
    const service = new SensorReadingService(http as unknown as HttpClient);
    const updated = await service.updateSystemOperationalStatus(
      "10",
      "under_maintenance",
    );
    expect(http.put).toHaveBeenCalledWith("/equipment/10/status", {
      operational_status: "under_maintenance",
    });
    expect(http.get).toHaveBeenCalledWith("/equipment/10/status", true);
    expect(updated.operationalStatus).toBe("under_maintenance");
  });

  it("lista estados de equipos de una línea e ingiere lecturas", async () => {
    const http = fakeHttp();
    const service = new SensorReadingService(http as unknown as HttpClient);
    http.get.mockResolvedValueOnce({
      data: [
        {
          id_equipment: 10,
          operational_status: "operational",
          status_date: "2026-06-15T10:00:00.000Z",
          source: "database",
        },
        {
          id_equipment: 11,
          operational_status: "stopped",
          status_date: "2026-06-15T10:00:00.000Z",
          source: "database",
        },
      ],
    });
    const statuses = await service.listLineSystemStatus("1");
    expect(statuses.map((item) => item.idSystem)).toEqual(["10", "11"]);
    expect(statuses[1]?.operationalStatus).toBe("stopped");

    http.post.mockResolvedValueOnce({
      data: { accepted: 2, duplicates: 1, rejected: 0 },
    });
    const result = await service.ingestReadings("10", [
      {
        sensor_type: "temperature",
        measured_at: "2026-06-15T10:00:00.000Z",
        value: 50,
      },
    ]);
    expect(http.post).toHaveBeenCalledWith(
      "/equipment/10/readings",
      {
        readings: [
          {
            sensor_type: "temperature",
            measured_at: "2026-06-15T10:00:00.000Z",
            value: 50,
          },
        ],
      },
      true,
    );
    expect(result).toEqual({ accepted: 2, duplicates: 1, rejected: 0 });
  });
});

describe("readingsReducer", () => {
  it("localDateTimeInput formatea con ceros a la izquierda", () => {
    expect(localDateTimeInput(new Date(2026, 0, 5, 9, 7))).toBe(
      "2026-01-05T09:07",
    );
  });

  it("inicia con valores por defecto y borrador de temperatura", () => {
    const state = createInitialReadingsState();
    expect(state).toMatchObject({
      lineId: "",
      systemId: "",
      sensorType: "",
      granularity: "none",
      limit: 50,
      offset: 0,
      live: true,
      statusDraft: "operational",
      draftType: "temperature",
      draftValue: "55",
      draftErrors: {},
      batch: [],
    });
    expect(state.draftMeasuredAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  });

  it("sincroniza líneas y sistemas conservando selecciones válidas", () => {
    const initial = createInitialReadingsState();
    const sameEmpty = readingsReducer(initial, {
      type: "lines/synced",
      lineIds: [],
    });
    expect(sameEmpty).toBe(initial);
    const withLine = readingsReducer(initial, {
      type: "lines/synced",
      lineIds: ["1", "2"],
    });
    expect(withLine.lineId).toBe("1");
    expect(
      readingsReducer(withLine, { type: "lines/synced", lineIds: ["2"] }),
    ).toBe(withLine);
    expect(
      readingsReducer(withLine, { type: "line/selected", lineId: "1" }),
    ).toBe(withLine);
    expect(
      readingsReducer(withLine, { type: "line/selected", lineId: "2" }).lineId,
    ).toBe("2");

    const systems = readingsReducer(
      { ...initial, systemId: "", offset: 50 },
      { type: "systems/synced", systemIds: ["10", "11"] },
    );
    expect(systems.systemId).toBe("10");
    expect(systems.offset).toBe(0);
    const keep = readingsReducer(systems, {
      type: "systems/synced",
      systemIds: ["11", "10"],
    });
    expect(keep).toBe(systems);
    const cleared = readingsReducer(
      { ...systems, offset: 20 },
      { type: "systems/synced", systemIds: [] },
    );
    expect(cleared.systemId).toBe("");
    expect(cleared.offset).toBe(0);
    const same = readingsReducer(
      { ...initial, systemId: "" },
      { type: "systems/synced", systemIds: [] },
    );
    expect(same).toBeDefined();
    expect(
      readingsReducer(systems, { type: "system/selected", systemId: "10" }),
    ).toBe(systems);
    const selected = readingsReducer(
      { ...systems, offset: 50 },
      { type: "system/selected", systemId: "11" },
    );
    expect(selected.systemId).toBe("11");
    expect(selected.offset).toBe(0);
  });

  it("actualiza filtros de lecturas y reinicia paginación cuando corresponde", () => {
    const initial = { ...createInitialReadingsState(), offset: 30 };
    expect(
      readingsReducer(initial, { type: "sensorType/selected", sensorType: "" }),
    ).toBe(initial);
    const byType = readingsReducer(initial, {
      type: "sensorType/selected",
      sensorType: "pressure",
    });
    expect(byType.sensorType).toBe("pressure");
    expect(byType.offset).toBe(0);

    expect(
      readingsReducer(initial, {
        type: "granularity/selected",
        granularity: "none",
      }),
    ).toBe(initial);
    expect(
      readingsReducer(initial, {
        type: "granularity/selected",
        granularity: "day",
      }).granularity,
    ).toBe("day");
    expect(
      readingsReducer(initial, { type: "limit/selected", limit: 50 }),
    ).toBe(initial);
    const limit = readingsReducer(initial, { type: "limit/selected", limit: 100 });
    expect(limit.limit).toBe(100);
    expect(limit.offset).toBe(0);
    expect(readingsReducer(initial, { type: "offset/changed", offset: 30 })).toBe(
      initial,
    );
    expect(
      readingsReducer(initial, { type: "offset/changed", offset: 60 }).offset,
    ).toBe(60);
    expect(
      readingsReducer(initial, { type: "live/toggled", live: false }).live,
    ).toBe(false);
  });

  it("sincroniza y edita el estado operativo", () => {
    const state = createInitialReadingsState();
    expect(
      readingsReducer(state, { type: "status/synced", status: "operational" }),
    ).toBe(state);
    expect(
      readingsReducer(state, { type: "status/synced", status: "faulty" })
        .statusDraft,
    ).toBe("faulty");
    expect(
      readingsReducer(state, { type: "statusDraft/changed", status: "stopped" })
        .statusDraft,
    ).toBe("stopped");
  });

  it("gestiona borrador de ingesta, errores y lote", () => {
    const state: ReadingsState = {
      ...createInitialReadingsState(),
      draftErrors: { value: "malo", measured_at: "mala", readings: "lote" },
    };
    const typeChanged = readingsReducer(state, {
      type: "draft/typeChanged",
      sensorType: "pressure",
    });
    expect(typeChanged.draftType).toBe("pressure");
    expect(typeChanged.draftValue).toBe("550");
    expect(typeChanged.draftErrors).toEqual({
      measured_at: "mala",
      readings: "lote",
    });

    const dateChanged = readingsReducer(state, {
      type: "draft/measuredAtChanged",
      value: "2026-06-15T10:00",
    });
    expect(dateChanged.draftMeasuredAt).toBe("2026-06-15T10:00");
    expect(dateChanged.draftErrors).toEqual({ value: "malo", readings: "lote" });

    const valueChanged = readingsReducer(state, {
      type: "draft/valueChanged",
      value: "62",
    });
    expect(valueChanged.draftValue).toBe("62");
    expect(valueChanged.draftErrors).toEqual({ measured_at: "mala" });

    const cleared = readingsReducer(state, {
      type: "draft/errorCleared",
      field: "measured_at",
    });
    expect(cleared.draftErrors).toEqual({ value: "malo", readings: "lote" });
    expect(
      readingsReducer(cleared, { type: "draft/errorCleared", field: "otro" })
        .draftErrors,
    ).toEqual({ value: "malo", readings: "lote" });

    const errorsSet = readingsReducer(state, {
      type: "draft/errorsSet",
      errors: { value: "nuevo" },
    });
    expect(errorsSet.draftErrors).toEqual({ value: "nuevo" });

    const reading = {
      sensor_type: "temperature" as const,
      measured_at: "2026-06-15T10:00:00.000Z",
      value: 60,
    };
    const added = readingsReducer(errorsSet, {
      type: "batch/added",
      reading,
      measuredAt: "2026-06-15T11:00",
    });
    expect(added.batch).toEqual([reading]);
    expect(added.draftErrors).toEqual({});
    expect(added.draftMeasuredAt).toBe("2026-06-15T11:00");

    const withTwo = readingsReducer(added, {
      type: "batch/added",
      reading: { ...reading, value: 70 },
      measuredAt: "2026-06-15T11:05",
    });
    expect(withTwo.batch).toHaveLength(2);
    const removed = readingsReducer(withTwo, {
      type: "batch/removed",
      index: 0,
    });
    expect(removed.batch).toEqual([{ ...reading, value: 70 }]);
    expect(readingsReducer(withTwo, { type: "batch/cleared" }).batch).toEqual([]);
  });

  it("las acciones no mutan el estado original", () => {
    const state = createInitialReadingsState();
    const copy = structuredClone(state);
    readingsReducer(state, {
      type: "batch/added",
      reading: {
        sensor_type: "temperature",
        measured_at: "2026-06-15T10:00:00.000Z",
        value: 60,
      },
      measuredAt: "2026-06-15T11:00",
    });
    readingsReducer(state, { type: "draft/typeChanged", sensorType: "pressure" });
    expect(state).toEqual(copy);
  });
});

describe("liveHistoryStore y utilidades de presentación", () => {
  const snapshot = (
    timestamp: string,
    values: Partial<Record<SensorMetric, number>>,
    systemId = "10",
  ) => ({
    timestamp: new Date(timestamp),
    systems: [
      {
        systemId,
        metrics: Object.fromEntries(
          Object.entries(values).map(([metric, value]) => [
            metric,
            {
              seriesId: `${systemId}:${metric}`,
              value: value as number,
              unit: "x",
              threshold: 1,
              status: "normal" as const,
              updatedAt: new Date(timestamp),
            },
          ]),
        ),
      },
    ],
  });

  it("registra puntos, notifica suscriptores, deduplica por timestamp y recorta a 60", () => {
    expect(liveHistoryStore.getSnapshot()).toEqual([]);
    const listener = vi.fn();
    const unsubscribe = liveHistoryStore.subscribe(listener);
    const base = Date.parse("2026-06-15T10:00:00.000Z");
    liveHistoryStore.record(
      "store-test-a",
      "10",
      snapshot(new Date(base).toISOString(), { temperature: 60 }),
    );
    expect(liveHistoryStore.getSnapshot()).toHaveLength(1);
    expect(liveHistoryStore.getSnapshot()[0]).toMatchObject({
      filterKey: "store-test-a",
      values: { temperature: 60 },
    });
    expect(listener).toHaveBeenCalledTimes(1);

    // mismo timestamp no agrega ni notifica
    liveHistoryStore.record(
      "store-test-a",
      "10",
      snapshot(new Date(base).toISOString(), { temperature: 99 }),
    );
    expect(liveHistoryStore.getSnapshot()).toHaveLength(1);
    expect(listener).toHaveBeenCalledTimes(1);

    for (let index = 1; index <= 65; index += 1) {
      liveHistoryStore.record(
        "store-test-a",
        "10",
        snapshot(new Date(base + index * 1000).toISOString(), {
          temperature: 60 + index,
          vibration: 2,
        }),
      );
    }
    const points = liveHistoryStore.getSnapshot();
    expect(points).toHaveLength(60);
    expect(points[0]?.values.temperature).toBe(66);
    expect(points.at(-1)?.values.temperature).toBe(125);
    expect(points.at(-1)?.values.vibration).toBe(2);

    // cambiar filterKey reinicia el buffer
    liveHistoryStore.record(
      "store-test-b",
      "10",
      snapshot("2026-06-15T12:00:00.000Z", { pressure: 600 }),
    );
    expect(liveHistoryStore.getSnapshot()).toHaveLength(1);
    expect(liveHistoryStore.getSnapshot()[0]?.values).toEqual({ pressure: 600 });

    unsubscribe();
    const calls = listener.mock.calls.length;
    liveHistoryStore.record(
      "store-test-b",
      "10",
      snapshot("2026-06-15T12:00:01.000Z", { pressure: 610 }),
    );
    expect(listener).toHaveBeenCalledTimes(calls);
  });

  it("ignora snapshots sin sistemas o sin métricas y usa el primer sistema como respaldo", () => {
    const before = liveHistoryStore.getSnapshot();
    liveHistoryStore.record("store-test-c", "10", {
      timestamp: new Date(),
      systems: [],
    });
    expect(liveHistoryStore.getSnapshot()).toBe(before);
    liveHistoryStore.record(
      "store-test-c",
      "10",
      snapshot("2026-06-15T10:00:00.000Z", {}),
    );
    expect(liveHistoryStore.getSnapshot()).toBe(before);
    liveHistoryStore.record(
      "store-test-c",
      "999",
      snapshot("2026-06-15T10:00:00.000Z", { vibration: 3 }, "10"),
    );
    expect(liveHistoryStore.getSnapshot()[0]?.values).toEqual({ vibration: 3 });
  });

  it("average y aggregateStatus resumen valores y estados", () => {
    expect(average([])).toBe(0);
    expect(average([1, 2, 3])).toBe(2);
    expect(average([2, 2, 3, 3])).toBe(2.5);
    const reading = (status: "normal" | "warning" | "critical") => ({
      seriesId: "x",
      value: 1,
      unit: "x",
      threshold: 1,
      status,
      updatedAt: new Date(),
    });
    expect(aggregateStatus({ systemId: "10", metrics: {} })).toBe("normal");
    expect(
      aggregateStatus({
        systemId: "10",
        metrics: { temperature: reading("normal"), vibration: reading("warning") },
      }),
    ).toBe("warning");
    expect(
      aggregateStatus({
        systemId: "10",
        metrics: {
          temperature: reading("warning"),
          pressure: reading("critical"),
        },
      }),
    ).toBe("critical");
    expect(
      aggregateStatus({
        systemId: "10",
        metrics: { vibration: undefined, pressure: reading("normal") },
      }),
    ).toBe("normal");
  });

  it("buildHistoryChartData promedia series por instante, ordena y elige etiqueta por rango", () => {
    expect(buildHistoryChartData([], "24h")).toEqual([]);
    const t1 = new Date(2026, 5, 15, 10, 0);
    const t2 = new Date(2026, 5, 15, 11, 0);
    const series = [
      makeSensorSeries({
        id: "a",
        points: [
          { timestamp: t2, value: 4 },
          { timestamp: t1, value: 2 },
        ],
      }),
      makeSensorSeries({
        id: "b",
        points: [
          { timestamp: t1, value: 4 },
          { timestamp: t2, value: 8 },
        ],
      }),
    ];
    const day = buildHistoryChartData(series, "24h");
    expect(day).toEqual([
      { label: "10:00", value: 3 },
      { label: "11:00", value: 6 },
    ]);
    const week = buildHistoryChartData(series, "7d");
    expect(week[0]?.label).toBe("15 de jun de 2026");
    const decimal = buildHistoryChartData(
      [
        makeSensorSeries({
          id: "c",
          points: [
            { timestamp: t1, value: 1 },
            { timestamp: t1, value: 2 },
          ],
        }),
      ],
      "30d",
    );
    expect(decimal[0]?.value).toBe(1.5);
  });
});
