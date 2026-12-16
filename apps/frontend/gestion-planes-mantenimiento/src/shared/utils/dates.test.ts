import { describe, expect, it } from "vitest";
import { formatDate } from "./formatDate";
import { formatDateTime } from "./formatDateTime";
import { formatTime } from "./formatTime";

const LOCAL_DATE = new Date(2026, 5, 15, 14, 5, 0);

describe("formatDate", () => {
  it("formatea fechas en es-CO con día, mes corto y año", () => {
    expect(formatDate(LOCAL_DATE)).toBe("15 de jun de 2026");
  });

  it("acepta cadenas ISO equivalentes al mismo instante", () => {
    expect(formatDate(LOCAL_DATE.toISOString())).toBe(formatDate(LOCAL_DATE));
  });

  it("distingue días en los extremos del mes y año", () => {
    expect(formatDate(new Date(2025, 11, 31))).toBe("31 de dic de 2025");
    expect(formatDate(new Date(2026, 0, 1))).toBe("01 de ene de 2026");
  });
});

describe("formatDateTime", () => {
  it("incluye fecha y hora en formato de 24 horas", () => {
    expect(formatDateTime(LOCAL_DATE)).toBe("15 de jun de 2026, 14:05");
  });

  it("muestra medianoche como 00:00", () => {
    expect(formatDateTime(new Date(2026, 5, 15, 0, 0))).toContain("00:00");
  });
});

describe("formatTime", () => {
  it("formatea solo hora y minutos", () => {
    expect(formatTime(LOCAL_DATE)).toBe("14:05");
  });

  it("acepta cadenas ISO", () => {
    expect(formatTime(LOCAL_DATE.toISOString())).toBe(formatTime(LOCAL_DATE));
  });
});
