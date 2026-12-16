import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  emailSchema,
  isoDateSchema,
  passwordSchema,
  positiveIntString,
  shiftSchema,
} from "./common.schemas";
import {
  criticalitySchema,
  pageSchema,
  planStatusSchema,
  taskTypeSchema,
} from "./api.schemas";
import {
  fieldError,
  validateForm,
  validateSchema,
} from "./validateSchema";
import { ValidationError } from "../errors/ValidationError";

describe("positiveIntString", () => {
  it.each(["1", "42", "999999"])("acepta el entero positivo %s", (value) => {
    expect(positiveIntString().parse(value)).toBe(value);
  });

  it.each(["0", "-1", "01", "1.5", "abc", "", "1e3", " 1 2 "])(
    "rechaza el valor inválido %j",
    (value) => {
      expect(positiveIntString().safeParse(value).success).toBe(false);
    },
  );

  it("recorta espacios externos antes de validar", () => {
    expect(positiveIntString().parse("  12  ")).toBe("12");
  });

  it("propaga el mensaje personalizado", () => {
    const result = positiveIntString("Id inválido").safeParse("0");
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0].message).toBe("Id inválido");
  });
});

describe("isoDateSchema", () => {
  it.each(["2024-02-29", "2026-01-01", "1999-12-31"])(
    "acepta la fecha calendario válida %s",
    (value) => {
      expect(isoDateSchema.parse(value)).toBe(value);
    },
  );

  it.each([
    "2025-02-29",
    "2026-13-01",
    "2026-00-10",
    "2026-04-31",
    "2026-1-01",
    "2026-01-01T00:00:00Z",
    "01-01-2026",
    "",
  ])("rechaza la fecha inválida %j", (value) => {
    expect(isoDateSchema.safeParse(value).success).toBe(false);
  });
});

describe("emailSchema", () => {
  it("normaliza a minúsculas y quita espacios externos", () => {
    expect(emailSchema.parse("  Ana.Perez@Planta.COM ")).toBe(
      "ana.perez@planta.com",
    );
  });

  it("rechaza vacío, formato inválido y longitud mayor a 254", () => {
    expect(emailSchema.safeParse("").success).toBe(false);
    expect(emailSchema.safeParse("ana@").success).toBe(false);
    expect(emailSchema.safeParse("sin-arroba").success).toBe(false);
    const tooLong = `${"a".repeat(250)}@x.co`;
    expect(tooLong.length).toBeGreaterThan(254);
    expect(emailSchema.safeParse(tooLong).success).toBe(false);
  });
});

describe("passwordSchema", () => {
  it("acepta longitudes límite de 8 y 128", () => {
    expect(passwordSchema.safeParse("a".repeat(8)).success).toBe(true);
    expect(passwordSchema.safeParse("a".repeat(128)).success).toBe(true);
  });

  it("rechaza 7 y 129 caracteres", () => {
    expect(passwordSchema.safeParse("a".repeat(7)).success).toBe(false);
    expect(passwordSchema.safeParse("a".repeat(129)).success).toBe(false);
  });
});

describe("shiftSchema", () => {
  it("acepta los tres turnos", () => {
    expect(shiftSchema.parse("morning")).toBe("morning");
    expect(shiftSchema.parse("afternoon")).toBe("afternoon");
    expect(shiftSchema.parse("night")).toBe("night");
  });

  it("rechaza cualquier otro valor", () => {
    expect(shiftSchema.safeParse("evening").success).toBe(false);
    expect(shiftSchema.safeParse(1).success).toBe(false);
  });
});

describe("api schemas", () => {
  it("pageSchema valida la página estándar y rechaza total negativo", () => {
    const schema = pageSchema(z.object({ id: z.number().int() }));
    expect(
      schema.parse({ items: [{ id: 1 }], total: 1, limit: 10, offset: 0 })
        .items,
    ).toEqual([{ id: 1 }]);
    expect(
      schema.safeParse({ items: [], total: -1, limit: 10, offset: 0 }).success,
    ).toBe(false);
    expect(
      schema.safeParse({ items: [{ id: "x" }], total: 0, limit: 10, offset: 0 })
        .success,
    ).toBe(false);
  });

  it("los enums de dominio rechazan valores desconocidos", () => {
    expect(taskTypeSchema.safeParse("preventive").success).toBe(true);
    expect(taskTypeSchema.safeParse("other").success).toBe(false);
    expect(criticalitySchema.safeParse("high").success).toBe(true);
    expect(criticalitySchema.safeParse("urgent").success).toBe(false);
    expect(planStatusSchema.safeParse("in_execution").success).toBe(true);
    expect(planStatusSchema.safeParse("draft").success).toBe(false);
  });
});

describe("validateSchema", () => {
  const schema = z.object({
    name: z.string().min(3, "Nombre corto"),
    age: z.number().int(),
  });

  it("devuelve los datos transformados cuando el esquema es válido", () => {
    expect(
      validateSchema(z.object({ email: emailSchema }), {
        email: " A@B.CO ",
      }),
    ).toEqual({ email: "a@b.co" });
  });

  it("lanza ValidationError con el primer mensaje y los detalles", () => {
    let caught: unknown;
    try {
      validateSchema(schema, { name: "ab", age: 1.5 });
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(ValidationError);
    const error = caught as ValidationError;
    expect(error.code).toBe("VALIDATION_ERROR");
    expect(error.statusCode).toBe(422);
    expect(error.message).toBe("Nombre corto");
    expect(Array.isArray(error.details)).toBe(true);
  });

  it("usa el mensaje por defecto cuando el issue no trae mensaje custom", () => {
    expect(() => validateSchema(z.number(), "x")).toThrow(ValidationError);
    try {
      validateSchema(z.object({ a: z.string() }), {});
    } catch (error) {
      expect((error as Error).message).toBeTruthy();
    }
  });
});

describe("validateForm", () => {
  const schema = z
    .object({
      email: emailSchema,
      password: passwordSchema,
      profile: z.object({ nickname: z.string().min(2, "Nick corto") }),
    })
    .strict();

  it("devuelve success con los datos normalizados", () => {
    const result = validateForm(schema, {
      email: " A@B.CO ",
      password: "12345678",
      profile: { nickname: "ana" },
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe("a@b.co");
    }
  });

  it("agrupa el primer mensaje por campo incluyendo campos anidados", () => {
    const result = validateForm(schema, {
      email: "mal",
      password: "123",
      profile: { nickname: "a" },
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors.email).toBe("Ingresa un correo electrónico válido.");
      expect(result.errors.password).toContain("al menos 8");
      expect(result.errors["profile.nickname"]).toBe("Nick corto");
      expect(result.message).toBe(result.errors.email);
    }
  });

  it("reporta campos desconocidos bajo la clave form por strict", () => {
    const result = validateForm(schema, {
      email: "a@b.co",
      password: "12345678",
      profile: { nickname: "ana" },
      extra: true,
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors.form).toBeTruthy();
    }
  });

  it("fieldError devuelve el mensaje del campo o undefined", () => {
    expect(fieldError({ name: "Error" }, "name")).toBe("Error");
    expect(fieldError({ name: "Error" }, "other")).toBeUndefined();
  });
});
