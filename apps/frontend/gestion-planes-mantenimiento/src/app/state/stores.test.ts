import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "@testing-library/react";
import { useToastStore } from "./toastStore";
import { useUIStore } from "./uiStore";

beforeEach(() => {
  useToastStore.setState({ toasts: [] });
  useUIStore.setState({ sidebarOpen: false, commandOpen: false });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useUIStore", () => {
  it("inicia con sidebar y paleta cerrados", () => {
    expect(useUIStore.getState().sidebarOpen).toBe(false);
    expect(useUIStore.getState().commandOpen).toBe(false);
  });

  it("actualiza cada bandera de forma independiente", () => {
    useUIStore.getState().setSidebarOpen(true);
    expect(useUIStore.getState().sidebarOpen).toBe(true);
    expect(useUIStore.getState().commandOpen).toBe(false);
    useUIStore.getState().setCommandOpen(true);
    expect(useUIStore.getState().commandOpen).toBe(true);
    useUIStore.getState().setSidebarOpen(false);
    expect(useUIStore.getState().sidebarOpen).toBe(false);
    expect(useUIStore.getState().commandOpen).toBe(true);
  });
});

describe("useToastStore", () => {
  it("agrega toasts con id único y los elimina automáticamente a los 5.2 s", () => {
    vi.useFakeTimers();
    act(() => {
      useToastStore.getState().push({ tone: "success", title: "Guardado" });
    });
    let toasts = useToastStore.getState().toasts;
    expect(toasts).toHaveLength(1);
    expect(toasts[0]).toMatchObject({ tone: "success", title: "Guardado" });
    expect(toasts[0]?.id).toMatch(/^toast-/);

    act(() => {
      useToastStore.getState().push({
        tone: "error",
        title: "Error",
        description: "Detalle",
      });
    });
    toasts = useToastStore.getState().toasts;
    expect(toasts).toHaveLength(2);
    expect(toasts[0]?.id).not.toBe(toasts[1]?.id);

    act(() => {
      vi.advanceTimersByTime(5200);
    });
    expect(useToastStore.getState().toasts).toHaveLength(0);
  });

  it("dismiss elimina solo el toast indicado y es seguro con ids inexistentes", () => {
    useToastStore.getState().push({ tone: "info", title: "Uno" });
    useToastStore.getState().push({ tone: "info", title: "Dos" });
    const [first, second] = useToastStore.getState().toasts;
    useToastStore.getState().dismiss(first!.id);
    expect(useToastStore.getState().toasts.map((t) => t.id)).toEqual([
      second!.id,
    ]);
    useToastStore.getState().dismiss("no-existe");
    expect(useToastStore.getState().toasts).toHaveLength(1);
  });
});
