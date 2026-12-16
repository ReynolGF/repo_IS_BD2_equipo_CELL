import { describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useFormErrors } from "./useFormErrors";

describe("useFormErrors", () => {
  it("inicia sin errores de campo ni error general", () => {
    const { result } = renderHook(() => useFormErrors());
    expect(result.current.fieldErrors).toEqual({});
    expect(result.current.formError).toBeNull();
  });

  it("permite reemplazar errores de campo y el error general", () => {
    const { result } = renderHook(() => useFormErrors());
    act(() => {
      result.current.setFieldErrors({ name: "Requerido", email: "Inválido" });
      result.current.setFormError("Fallo general");
    });
    expect(result.current.fieldErrors).toEqual({
      name: "Requerido",
      email: "Inválido",
    });
    expect(result.current.formError).toBe("Fallo general");
  });

  it("clearFieldError elimina solo el campo indicado y conserva el resto", () => {
    const { result } = renderHook(() => useFormErrors());
    act(() => {
      result.current.setFieldErrors({ name: "Requerido", email: "Inválido" });
    });
    act(() => {
      result.current.clearFieldError("name");
    });
    expect(result.current.fieldErrors).toEqual({ email: "Inválido" });
  });

  it("clearFieldError no cambia el estado si el campo no existe", () => {
    const { result } = renderHook(() => useFormErrors());
    const before = result.current.fieldErrors;
    act(() => {
      result.current.clearFieldError("inexistente");
    });
    expect(result.current.fieldErrors).toBe(before);
  });
});
