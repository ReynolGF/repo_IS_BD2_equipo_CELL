import { afterEach, describe, expect, it, vi } from "vitest";
import { formatRelative } from "./formatRelative";

const NOW = new Date(2026, 5, 15, 12, 0, 0);

afterEach(() => {
  vi.useRealTimers();
});

describe("formatRelative", () => {
  it("muestra 'hace unos segundos' para diferencias menores a 30 segundos", () => {
    expect(
      formatRelative(new Date(NOW.getTime() - 20_000), NOW),
    ).toBe("hace unos segundos");
    expect(formatRelative(new Date(NOW.getTime() - 29_000), NOW)).toBe(
      "hace unos segundos",
    );
  });

  it("redondea minutos, horas y días en sus rangos", () => {
    expect(formatRelative(new Date(NOW.getTime() - 5 * 60_000), NOW)).toBe(
      "hace 5 min",
    );
    expect(formatRelative(new Date(NOW.getTime() - 3 * 3_600_000), NOW)).toBe(
      "hace 3 h",
    );
    expect(
      formatRelative(new Date(NOW.getTime() - 10 * 86_400_000), NOW),
    ).toBe("hace 10 d");
  });

  it("aplica los límites de 60 minutos, 24 horas y 30 días al siguiente tramo", () => {
    expect(formatRelative(new Date(NOW.getTime() - 59 * 60_000), NOW)).toBe(
      "hace 59 min",
    );
    expect(formatRelative(new Date(NOW.getTime() - 60 * 60_000), NOW)).toBe(
      "hace 1 h",
    );
    expect(formatRelative(new Date(NOW.getTime() - 23 * 3_600_000), NOW)).toBe(
      "hace 23 h",
    );
    expect(formatRelative(new Date(NOW.getTime() - 24 * 3_600_000), NOW)).toBe(
      "hace 1 d",
    );
    expect(formatRelative(new Date(NOW.getTime() - 29 * 86_400_000), NOW)).toBe(
      "hace 29 d",
    );
  });

  it("usa fecha absoluta a partir de 30 días", () => {
    const old = new Date(NOW.getTime() - 30 * 86_400_000);
    expect(formatRelative(old, NOW)).toBe("16 de may de 2026");
  });

  it("trata fechas futuras como 'hace unos segundos' sin valores negativos", () => {
    expect(
      formatRelative(new Date(NOW.getTime() + 60_000), NOW),
    ).toBe("hace unos segundos");
  });

  it("acepta cadenas ISO y usa Date.now por defecto cuando no se pasa now", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    expect(formatRelative(new Date(NOW.getTime() - 2 * 60_000).toISOString())).toBe(
      "hace 2 min",
    );
  });
});
