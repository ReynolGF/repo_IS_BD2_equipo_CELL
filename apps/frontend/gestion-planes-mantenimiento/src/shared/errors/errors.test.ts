import { describe, expect, it } from "vitest";
import { AppError } from "./AppError";
import { ApiError } from "./ApiError";
import { NetworkError } from "./NetworkError";
import { SessionExpiredError } from "./SessionExpiredError";
import { TimeoutError } from "./TimeoutError";
import { ValidationError } from "./ValidationError";

describe("jerarquía de errores de la aplicación", () => {
  it("AppError expone código, mensaje, opciones y bandera isAppError", () => {
    const cause = new Error("causa");
    const error = new AppError("TEST", "Mensaje", {
      statusCode: 500,
      details: { field: "x" },
      cause,
    });
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("AppError");
    expect(error.code).toBe("TEST");
    expect(error.message).toBe("Mensaje");
    expect(error.statusCode).toBe(500);
    expect(error.details).toEqual({ field: "x" });
    expect(error.cause).toBe(cause);
    expect(error.isAppError).toBe(true);
  });

  it("AppError usa nombre de subclase y opciones por defecto", () => {
    const error = new ValidationError("Datos malos");
    expect(error.name).toBe("ValidationError");
    expect(error.code).toBe("VALIDATION_ERROR");
    expect(error.statusCode).toBe(422);
    expect(error.details).toBeUndefined();
  });

  it("ApiError guarda el status HTTP y los detalles", () => {
    const error = new ApiError(409, "Conflicto", { reason: "dup" });
    expect(error).toBeInstanceOf(AppError);
    expect(error.code).toBe("API_ERROR");
    expect(error.statusCode).toBe(409);
    expect(error.message).toBe("Conflicto");
    expect(error.details).toEqual({ reason: "dup" });
  });

  it("NetworkError, TimeoutError y SessionExpiredError tienen códigos y status esperados", () => {
    const cause = new Error("origen");
    const network = new NetworkError(cause);
    const timeout = new TimeoutError(cause);
    const expired = new SessionExpiredError(cause);
    expect(network.code).toBe("NETWORK_ERROR");
    expect(network.statusCode).toBe(0);
    expect(timeout.code).toBe("TIMEOUT_ERROR");
    expect(timeout.statusCode).toBe(408);
    expect(expired.code).toBe("SESSION_EXPIRED");
    expect(expired.statusCode).toBe(401);
    expect(network.cause).toBe(cause);
    expect(timeout.cause).toBe(cause);
    expect(expired.cause).toBe(cause);
  });

  it("ValidationError usa mensaje por defecto y acepta detalles", () => {
    expect(new ValidationError().message).toContain("datos inválidos");
    const error = new ValidationError("Campo malo", [{ path: ["x"] }]);
    expect(error.details).toEqual([{ path: ["x"] }]);
  });
});
