import { describe, expect, it } from "vitest";
import { formatPlanCode } from "./formatPlanCode";

describe("formatPlanCode", () => {
  it("construye PM-AAAA-NNN con el año de creación y padding a 3 dígitos", () => {
    expect(formatPlanCode(7, new Date(2026, 5, 15, 10).toISOString())).toBe(
      "PM-2026-007",
    );
    expect(
      formatPlanCode("1234", new Date(2024, 0, 1, 12).toISOString()),
    ).toBe("PM-2024-1234");
  });

  it("no recorta identificadores de más de 3 dígitos", () => {
    expect(formatPlanCode(999, new Date(2026, 0, 1, 12).toISOString())).toBe(
      "PM-2026-999",
    );
  });

  it("usa el año local de la fecha (borde de fin de año)", () => {
    expect(formatPlanCode(5, new Date(2025, 11, 31, 23, 0).toISOString())).toBe(
      "PM-2025-005",
    );
  });

  it("cae a PM-id cuando la fecha es inválida", () => {
    expect(formatPlanCode(12, "no-es-fecha")).toBe("PM-12");
  });
});
