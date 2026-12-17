import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup } from "@testing-library/react";
import { useSensorAutoSimulation } from "./useSensorAutoSimulation";
import { systemUseCases } from "#/features/systems/composition";
import { sensorReadingUseCases } from "../../composition";
import { renderHookWithQuery } from "#/test/render";
import { useSessionStore } from "#/features/auth/presentation/store/sessionStore";
import { makeSession, makeSystem, userForRole } from "#/test/factories";

beforeEach(() => {
  useSessionStore.setState({ session: null });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("useSensorAutoSimulation", () => {
  it("envía lecturas simuladas periódicamente para roles autorizados y limpia el temporizador", async () => {
    vi.useFakeTimers();
    useSessionStore.setState({
      session: makeSession({ user: userForRole("technician") }),
    });
    const systemsSpy = vi
      .spyOn(systemUseCases, "getSystems")
      .mockResolvedValue([
        makeSystem({ id: "10" }),
        makeSystem({ id: "11" }),
      ]);
    const ingestSpy = vi
      .spyOn(sensorReadingUseCases, "ingestReadings")
      .mockResolvedValue({ accepted: 3, duplicates: 0, rejected: 0 });
    renderHookWithQuery(() => useSensorAutoSimulation(true));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(50);
    });
    expect(ingestSpy).toHaveBeenCalled();
    expect(systemsSpy).toHaveBeenCalledWith({ includeCriticality: false });
    expect(ingestSpy).toHaveBeenCalledWith(
      "10",
      expect.arrayContaining([
        expect.objectContaining({ sensor_type: "temperature" }),
        expect.objectContaining({ sensor_type: "vibration" }),
        expect.objectContaining({ sensor_type: "pressure" }),
      ]),
    );
    expect(ingestSpy).toHaveBeenCalledWith("11", expect.any(Array));
    const firstCalls = ingestSpy.mock.calls.length;

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(ingestSpy.mock.calls.length).toBeGreaterThan(firstCalls);
    const afterSecond = ingestSpy.mock.calls.length;

    cleanup();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });
    expect(ingestSpy.mock.calls.length).toBe(afterSecond);
  });

  it("está desactivada por defecto (opt-in): no consulta sistemas ni ingiere", async () => {
    vi.useFakeTimers();
    useSessionStore.setState({
      session: makeSession({ user: userForRole("technician") }),
    });
    const systemsSpy = vi
      .spyOn(systemUseCases, "getSystems")
      .mockResolvedValue([makeSystem()]);
    const ingestSpy = vi.spyOn(sensorReadingUseCases, "ingestReadings");
    renderHookWithQuery(() => useSensorAutoSimulation());
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2500);
    });
    expect(systemsSpy).not.toHaveBeenCalled();
    expect(ingestSpy).not.toHaveBeenCalled();
  });

  it("no envía lecturas si el rol no puede gestionar sensores", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("boss") }),
    });
    const systemsSpy = vi
      .spyOn(systemUseCases, "getSystems")
      .mockResolvedValue([makeSystem()]);
    const ingestSpy = vi.spyOn(sensorReadingUseCases, "ingestReadings");
    renderHookWithQuery(() => useSensorAutoSimulation(true));
    expect(systemsSpy).not.toHaveBeenCalled();
    expect(ingestSpy).not.toHaveBeenCalled();
  });

  it("no ingiere si no hay sistemas visibles", async () => {
    vi.useFakeTimers();
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    vi.spyOn(systemUseCases, "getSystems").mockResolvedValue([]);
    const ingestSpy = vi.spyOn(sensorReadingUseCases, "ingestReadings");
    renderHookWithQuery(() => useSensorAutoSimulation());
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2500);
    });
    expect(ingestSpy).not.toHaveBeenCalled();
  });
});
