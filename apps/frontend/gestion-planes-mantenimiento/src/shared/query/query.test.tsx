import { describe, expect, it, vi } from "vitest";
import type { QueryClient, QueryKey } from "@tanstack/react-query";
import { invalidateKeys } from "./invalidateKeys";
import {
  dashboardKeys,
  executionKeys,
  lineKeys,
  operatorKeys,
  planKeys,
  reportKeys,
  sensorKeys,
  sensorReadingKeys,
  shiftKeys,
  systemKeys,
  taskKeys,
  technicianKeys,
} from "./queryKeys";
import { createCrudHooks } from "./createCrudHooks";
import { renderHookWithQuery } from "#/test/render";
import { waitFor } from "@testing-library/react";

describe("invalidateKeys", () => {
  it("invalida cada clave recibida", () => {
    const invalidateQueries = vi.fn();
    const client = { invalidateQueries } as unknown as QueryClient;
    invalidateKeys(client, [["plans"], ["dashboard", "summary"]]);
    expect(invalidateQueries).toHaveBeenCalledTimes(2);
    expect(invalidateQueries).toHaveBeenNthCalledWith(1, {
      queryKey: ["plans"],
    });
    expect(invalidateQueries).toHaveBeenNthCalledWith(2, {
      queryKey: ["dashboard", "summary"],
    });
  });
});

describe("crossTabSync", () => {
  it("emite las claves invalidadas a otras pestañas del mismo navegador", async () => {
    vi.resetModules();
    const postMessage = vi.fn();
    class FakeChannel {
      postMessage = postMessage;
      addEventListener = vi.fn();
      removeEventListener = vi.fn();
      close = vi.fn();
    }
    vi.stubGlobal("BroadcastChannel", FakeChannel);
    const { invalidateKeys: invalidateWithSync } = await import(
      "./invalidateKeys"
    );
    const invalidateQueries = vi.fn();
    const client = { invalidateQueries } as unknown as QueryClient;
    invalidateWithSync(client, [["plans"], ["execution"]]);
    expect(invalidateQueries).toHaveBeenCalledTimes(2);
    expect(postMessage).toHaveBeenCalledWith({
      type: "invalidate",
      keys: [["plans"], ["execution"]],
    });
    vi.unstubAllGlobals();
  });

  it("invalida la caché local al recibir una invalidación de otra pestaña sin reemitirla", async () => {
    vi.resetModules();
    const handlers: Array<(event: { data: unknown }) => void> = [];
    const postMessage = vi.fn();
    class FakeChannel {
      postMessage = postMessage;
      addEventListener(type: string, callback: (event: { data: unknown }) => void) {
        if (type === "message") handlers.push(callback);
      }
      removeEventListener = vi.fn();
      close = vi.fn();
    }
    vi.stubGlobal("BroadcastChannel", FakeChannel);
    const { listenForCrossTabInvalidation } = await import("./crossTabSync");
    const invalidateQueries = vi.fn();
    const client = { invalidateQueries } as unknown as QueryClient;
    const stop = listenForCrossTabInvalidation(client);
    handlers[0]?.({
      data: { type: "invalidate", keys: [["plans"], ["dashboard"]] },
    });
    expect(invalidateQueries).toHaveBeenCalledTimes(2);
    expect(invalidateQueries).toHaveBeenNthCalledWith(1, {
      queryKey: ["plans"],
    });
    expect(invalidateQueries).toHaveBeenNthCalledWith(2, {
      queryKey: ["dashboard"],
    });
    expect(postMessage).not.toHaveBeenCalled();

    handlers[0]?.({ data: { type: "otro-mensaje" } });
    handlers[0]?.({ data: null });
    expect(invalidateQueries).toHaveBeenCalledTimes(2);
    stop();
    vi.unstubAllGlobals();
  });

  it("sin BroadcastChannel (jsdom) invalidar localmente no falla", async () => {
    vi.resetModules();
    vi.stubGlobal("BroadcastChannel", undefined);
    const { invalidateKeys: invalidateWithoutSync } = await import(
      "./invalidateKeys"
    );
    const { listenForCrossTabInvalidation } = await import("./crossTabSync");
    const invalidateQueries = vi.fn();
    const client = { invalidateQueries } as unknown as QueryClient;
    invalidateWithoutSync(client, [["plans"]]);
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["plans"] });
    const stop = listenForCrossTabInvalidation(client);
    expect(() => stop()).not.toThrow();
    vi.unstubAllGlobals();
  });
});

describe("queryKeys", () => {
  it("genera claves jerárquicas y estables por dominio", () => {
    expect(dashboardKeys.summary("admin", ["1", "2"], "20")).toEqual([
      "dashboard",
      "summary",
      "admin",
      ["1", "2"],
      "20",
    ]);
    expect(dashboardKeys.summary("operator", [])).toEqual([
      "dashboard",
      "summary",
      "operator",
      [],
      "",
    ]);
    expect(lineKeys.detail("5")).toEqual(["lines", "detail", "5"]);
    expect(systemKeys.list(true)).toEqual(["systems", "list", true]);
    expect(taskKeys.list()).toEqual(["tasks", "list"]);
    expect(operatorKeys.detail("3")).toEqual(["operators", "detail", "3"]);
    expect(technicianKeys.detail("4")).toEqual(["technicians", "detail", "4"]);
    expect(shiftKeys.all).toEqual(["shifts"]);
    expect(planKeys.detail("7")).toEqual(["plans", "detail", "7"]);
    expect(executionKeys.list({ role: "operator", operatorId: "20", lineIds: ["1"] })).toEqual([
      "execution",
      "list",
      "operator",
      "20",
      "1",
    ]);
    expect(executionKeys.list(null)).toEqual([
      "execution",
      "list",
      "guest",
      "",
      "",
    ]);
    expect(executionKeys.operatorOverview()).toEqual([
      "execution",
      "operator-overview",
      "guest",
    ]);
    expect(executionKeys.planInterventions("7", { role: "boss" })).toEqual([
      "execution",
      "plan-interventions",
      "7",
      "boss",
      "",
    ]);
    expect(executionKeys.supportTechnicians("7", null)).toEqual([
      "execution",
      "support-technicians",
      "7",
      "guest",
    ]);
    expect(
      executionKeys.compatReinspections({ status: "pendiente", planId: "7" }, null),
    ).toEqual([
      "execution",
      "compat-reinspections",
      "pendiente",
      "7",
      "guest",
      "",
      "",
    ]);
    expect(executionKeys.compatReinspection("9", null)).toEqual([
      "execution",
      "compat-reinspection",
      "9",
      "guest",
      "",
    ]);
  });

  it("las claves de reportes y sensores incluyen filtros y alcance", () => {
    const filter = { days: 90, lineId: "1" };
    expect(reportKeys.generatedPlans(filter)).toEqual([
      "reports",
      "generated-plans",
      filter,
    ]);
    expect(reportKeys.mostExecutedTasks(filter)[1]).toBe("executed-tasks");
    expect(reportKeys.validatedPlans(filter)[1]).toBe("validated-plans");
    expect(reportKeys.operatorSeverity(filter)[1]).toBe("operator-severity");
    expect(reportKeys.planPerformance(filter)[1]).toBe("plan-performance");
    expect(reportKeys.criticalityReinspection(filter)[1]).toBe(
      "criticality-reinspection",
    );
    expect(sensorKeys.live({ systemId: "10" }, { allLines: false })).toEqual([
      "sensors",
      "live",
      { systemId: "10" },
      { allLines: false },
    ]);
    expect(sensorKeys.history({ range: "24h" }, { allLines: true })).toEqual([
      "sensors",
      "history",
      { range: "24h" },
      { allLines: true },
    ]);
    expect(sensorReadingKeys.statusSystem("10")).toEqual([
      "sensor-readings",
      "status",
      "system",
      "10",
    ]);
    expect(sensorReadingKeys.statusLine("1")).toEqual([
      "sensor-readings",
      "status",
      "line",
      "1",
    ]);
    expect(sensorReadingKeys.statsSystem("10", { granularity: "day" })).toEqual([
      "sensor-readings",
      "stats",
      "system",
      "10",
      { granularity: "day" },
    ]);
    expect(sensorReadingKeys.statsLine("1", { granularity: "hour" })).toEqual([
      "sensor-readings",
      "stats",
      "line",
      "1",
      { granularity: "hour" },
    ]);
    expect(sensorReadingKeys.rejected("10", { limit: 20 })).toEqual([
      "sensor-readings",
      "rejected",
      "10",
      { limit: 20 },
    ]);
    expect(sensorReadingKeys.system("10", { limit: 30 })).toEqual([
      "sensor-readings",
      "system",
      "10",
      { limit: 30 },
    ]);
    expect(sensorReadingKeys.statusAll).toEqual([
      "sensor-readings",
      "status",
    ]);
  });
});

interface Item {
  id: string;
  name: string;
}

describe("createCrudHooks", () => {
  function buildConfig() {
    const invalidate: QueryKey[] = [["dashboard"]];
    return {
      keys: {
        all: ["items"] as QueryKey,
        list: (...args: [string?]) =>
          ["items", "list", args[0] ?? "all"] as QueryKey,
        detail: (id: string) => ["items", "detail", id] as QueryKey,
      },
      list: vi.fn(async (_filter?: string) => [{ id: "1", name: "Uno" }]),
      detail: vi.fn(async (id: string) => ({ id, name: "Detalle" })),
      create: vi.fn(async (dto: { name: string }) => ({ id: "2", name: dto.name })),
      update: vi.fn(async (dto: Item) => dto),
      remove: vi.fn(async (_id: string) => undefined),
      invalidate,
      listEnabled: (filter?: string) => filter !== "disabled",
    };
  }

  it("useList consulta y respeta enabled", async () => {
    const config = buildConfig();
    const hooks = createCrudHooks<Item, { name: string }, Item, [string?]>(config);
    const { result } = renderHookWithQuery(() => hooks.useList("x"));
    expect(result.current.isPending).toBe(true);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([{ id: "1", name: "Uno" }]);
    expect(config.list).toHaveBeenCalledWith("x");

    const disabled = renderHookWithQuery(() => hooks.useList("disabled"));
    expect(disabled.result.current.fetchStatus).toBe("idle");
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(config.list).toHaveBeenCalledTimes(1);
  });

  it("useDetail no consulta sin id y consulta con id", async () => {
    const config = buildConfig();
    const hooks = createCrudHooks<Item, { name: string }, Item, [string?]>(config);
    const noId = renderHookWithQuery(() => hooks.useDetail(undefined));
    expect(noId.result.current.fetchStatus).toBe("idle");
    expect(config.detail).not.toHaveBeenCalled();
    const withId = renderHookWithQuery(() => hooks.useDetail("9"));
    await waitFor(() => expect(withId.result.current.isSuccess).toBe(true));
    expect(withId.result.current.data).toEqual({ id: "9", name: "Detalle" });
  });

  it("las mutaciones ejecutan la operación e invalidan todas las claves configuradas", async () => {
    const config = buildConfig();
    const hooks = createCrudHooks<Item, { name: string }, Item, [string?]>(config);
    const { result, client } = renderHookWithQuery(() => ({
      create: hooks.useCreate(),
      update: hooks.useUpdate(),
      remove: hooks.useRemove(),
    }));
    const spy = vi.spyOn(client, "invalidateQueries");

    await result.current.create.mutateAsync({ name: "Nuevo" });
    expect(config.create).toHaveBeenCalledWith({ name: "Nuevo" });
    expect(spy).toHaveBeenCalledWith({ queryKey: ["items"] });
    expect(spy).toHaveBeenCalledWith({ queryKey: ["dashboard"] });

    await result.current.update.mutateAsync({ id: "2", name: "Editado" });
    expect(config.update).toHaveBeenCalledWith({ id: "2", name: "Editado" });

    await result.current.remove.mutateAsync("2");
    expect(config.remove).toHaveBeenCalledWith("2");
    expect(spy).toHaveBeenCalledTimes(6);
  });

  it("una mutación fallida no invalida claves y propaga el error", async () => {
    const config = buildConfig();
    config.create.mockRejectedValueOnce(new Error("Fallo"));
    const hooks = createCrudHooks<Item, { name: string }, Item, [string?]>(config);
    const { result, client } = renderHookWithQuery(() => hooks.useCreate());
    const spy = vi.spyOn(client, "invalidateQueries");
    await expect(result.current.mutateAsync({ name: "x" })).rejects.toThrow("Fallo");
    expect(spy).not.toHaveBeenCalled();
  });
});
