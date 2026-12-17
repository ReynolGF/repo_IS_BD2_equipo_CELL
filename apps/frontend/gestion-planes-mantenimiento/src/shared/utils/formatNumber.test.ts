import { describe, expect, it } from "vitest";
import { formatNumber } from "./formatNumber";
import { formatPercent } from "./formatPercent";

describe("formatNumber", () => {
  it("redondea a entero por defecto con separadores es-CO", () => {
    expect(formatNumber(1234.56)).toBe("1.235");
  });

  it("respeta la cantidad máxima de decimales solicitada", () => {
    expect(formatNumber(1234.567, 2)).toBe("1.234,57");
    expect(formatNumber(2.5, 0)).toBe("3");
  });

  it("maneja cero y números negativos", () => {
    expect(formatNumber(0)).toBe("0");
    expect(formatNumber(-1234.5)).toBe("-1.235");
  });
});

describe("formatPercent", () => {
  it("agrega el símbolo de porcentaje respetando decimales", () => {
    expect(formatPercent(66.666, 1)).toBe("66,7%");
    expect(formatPercent(100)).toBe("100%");
  });

  it("formatea cero y valores negativos", () => {
    expect(formatPercent(0)).toBe("0%");
    expect(formatPercent(-5.5, 1)).toBe("-5,5%");
  });
});
