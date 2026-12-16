import { describe, expect, it } from "vitest";
import fc from "fast-check";
import {
  emailSchema,
  isoDateSchema,
  positiveIntString,
} from "./common.schemas";
import { validateForm, validateSchema } from "./validateSchema";
import { z } from "zod";

describe("propiedades de validaciones", () => {
  it("normalizar un correo dos veces es idempotente", () => {
    fc.assert(
      fc.property(
        fc
          .emailAddress()
          .filter(
            (value) => value.length <= 254 && emailSchema.safeParse(value).success,
          ),
        (email) => {
          const once = emailSchema.parse(email);
          const twice = emailSchema.parse(once);
          expect(twice).toBe(once);
        },
      ),
      { numRuns: 50 },
    );
  });

  it("todo entero positivo sin ceros a la izquierda es aceptado como id", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 10_000_000 }), (value) => {
        expect(positiveIntString().parse(String(value))).toBe(String(value));
      }),
      { numRuns: 100 },
    );
  });

  it("una fecha ISO válida se conserva sin cambios", () => {
    fc.assert(
      fc.property(
        fc.date({
          min: new Date("1900-01-01T00:00:00.000Z"),
          max: new Date("2100-12-31T00:00:00.000Z"),
        }),
        (date) => {
          if (Number.isNaN(date.getTime())) return;
          const iso = date.toISOString().slice(0, 10);
          expect(isoDateSchema.parse(iso)).toBe(iso);
        },
      ),
      { numRuns: 50 },
    );
  });

  it("validateForm nunca lanza y validateSchema lanza solo ValidationError", () => {
    fc.assert(
      fc.property(fc.anything(), (input) => {
        const form = validateForm(z.object({ n: z.number() }), input);
        expect(typeof form.success).toBe("boolean");
        let threw = false;
        try {
          validateSchema(z.object({ n: z.number() }), input);
        } catch (error) {
          threw = true;
          expect((error as { code?: string }).code).toBe("VALIDATION_ERROR");
        }
        if (form.success) expect(threw).toBe(false);
      }),
      { numRuns: 50 },
    );
  });
});
