import { afterEach, describe, expect, it, vi } from "vitest";
import { AppError } from "../errors/AppError";
import { isAppError } from "./isAppError";
import { getErrorMessage } from "./getErrorMessage";
import { createSupportReference } from "./createSupportReference";
import { localDateString } from "./formatLocalDate";
import { initials } from "./initials";

describe("localDateString", () => {
  it("formatea la fecha local en AAAA-MM-DD sin usar UTC", () => {
    expect(localDateString(new Date(2026, 0, 5, 23, 30))).toBe("2026-01-05");
    expect(localDateString(new Date(2026, 11, 31, 0, 5))).toBe("2026-12-31");
  });
});

describe("initials", () => {
  it("toma la inicial de las dos primeras palabras en mayúscula", () => {
    expect(initials("ana maría pérez")).toBe("AM");
    expect(initials("carlos")).toBe("C");
  });

  it("ignora espacios extra y palabras vacías", () => {
    expect(initials("  juan   carlos   restrepo ")).toBe("JC");
    expect(initials("   ")).toBe("");
    expect(initials("")).toBe("");
  });
});

describe("createSupportReference", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("genera una referencia con prefijo y sello base36", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(1_750_000_000_000));
    const stamp = Date.now().toString(36).toUpperCase().slice(-6);
    expect(createSupportReference("ERR")).toBe(`ERR-${stamp}`);
    expect(createSupportReference()).toBe(`SUP-${stamp}`);
  });
});

describe("isAppError", () => {
  it("reconoce instancias de AppError y objetos con isAppError", () => {
    expect(isAppError(new AppError("CODE", "mensaje"))).toBe(true);
    expect(isAppError({ isAppError: true, message: "x" })).toBe(true);
  });

  it("descarta errores comunes, nulos y primitivos", () => {
    expect(isAppError(new Error("x"))).toBe(false);
    expect(isAppError(null)).toBe(false);
    expect(isAppError("error")).toBe(false);
    expect(isAppError({ isAppError: false })).toBe(false);
  });
});

describe("getErrorMessage", () => {
  it("devuelve el mensaje de un AppError", () => {
    expect(getErrorMessage(new AppError("X", "Fallo de dominio"))).toBe(
      "Fallo de dominio",
    );
  });

  it("devuelve el mensaje de un Error estándar con texto", () => {
    expect(getErrorMessage(new Error("Fallo de red"))).toBe("Fallo de red");
  });

  it("usa el fallback para valores desconocidos o Error sin mensaje", () => {
    expect(getErrorMessage(null, "Fallback")).toBe("Fallback");
    expect(getErrorMessage("texto", "Fallback")).toBe("Fallback");
    expect(getErrorMessage(new Error(""), "Fallback")).toBe("Fallback");
  });

  it("tiene un fallback por defecto legible", () => {
    expect(getErrorMessage(undefined)).toContain("No fue posible completar");
  });
});
