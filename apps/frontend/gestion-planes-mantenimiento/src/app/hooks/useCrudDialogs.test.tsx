import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { useCrudDialogs } from "./useCrudDialogs";
import { useToastStore } from "../state/toastStore";

interface Item {
  id: string;
  name: string;
}

beforeEach(() => {
  useToastStore.setState({ toasts: [] });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useCrudDialogs", () => {
  const items: Item[] = [
    { id: "1", name: "Primero" },
    { id: "2", name: "Segundo" },
  ];

  it("gestiona apertura y cierre de creación, edición y detalle", () => {
    const remove = vi.fn(async () => {});
    const { result } = renderHook(() =>
      useCrudDialogs<Item>({
        remove,
        successToast: (item) => ({ title: "Ok", description: item.name }),
      }),
    );
    expect(result.current.formOpen).toBe(false);
    expect(result.current.editingItem).toBeNull();
    expect(result.current.detailId).toBeNull();
    expect(result.current.deletingItem).toBeNull();

    act(() => result.current.openCreate());
    expect(result.current.formOpen).toBe(true);
    expect(result.current.editingItem).toBeNull();

    act(() => result.current.openEdit(items[0]!));
    expect(result.current.formOpen).toBe(true);
    expect(result.current.editingItem).toEqual(items[0]);

    act(() => result.current.closeForm());
    expect(result.current.formOpen).toBe(false);
    expect(result.current.editingItem).toBeNull();

    act(() => result.current.openDetail("2"));
    expect(result.current.detailId).toBe("2");
    act(() => result.current.closeDetail());
    expect(result.current.detailId).toBeNull();
  });

  it("confirma borrado, muestra toast de éxito y cierra el diálogo", async () => {
    const remove = vi.fn(async () => {});
    const { result } = renderHook(() =>
      useCrudDialogs<Item>({
        remove,
        successToast: (item) => ({
          title: "Elemento eliminado",
          description: item.name,
        }),
      }),
    );
    act(() => result.current.requestDelete(items[1]!));
    expect(result.current.deletingItem).toEqual(items[1]);
    expect(result.current.deleteError).toBeNull();

    await act(async () => {
      await result.current.confirmDelete();
    });
    expect(remove).toHaveBeenCalledWith("2");
    expect(result.current.deletingItem).toBeNull();
    expect(result.current.isDeleting).toBe(false);
    const toasts = useToastStore.getState().toasts;
    expect(toasts).toHaveLength(1);
    expect(toasts[0]).toMatchObject({
      tone: "success",
      title: "Elemento eliminado",
      description: "Segundo",
    });
  });

  it("guarda el error de borrado y mantiene el diálogo abierto", async () => {
    const remove = vi.fn(async () => {
      throw new Error("No permitido");
    });
    const { result } = renderHook(() =>
      useCrudDialogs<Item>({
        remove,
        successToast: () => ({ title: "x", description: "y" }),
      }),
    );
    act(() => result.current.requestDelete(items[0]!));
    await act(async () => {
      await result.current.confirmDelete();
    });
    expect(result.current.deleteError).toBe("No permitido");
    expect(result.current.deletingItem).toEqual(items[0]);
    expect(result.current.isDeleting).toBe(false);
    expect(useToastStore.getState().toasts).toHaveLength(0);
  });

  it("no ejecuta borrado sin elemento seleccionado", async () => {
    const remove = vi.fn(async () => {});
    const { result } = renderHook(() =>
      useCrudDialogs<Item>({
        remove,
        successToast: () => ({ title: "x", description: "y" }),
      }),
    );
    await act(async () => {
      await result.current.confirmDelete();
    });
    expect(remove).not.toHaveBeenCalled();
  });

  it("mantiene isDeleting mientras la promesa está pendiente e impide cerrar", async () => {
    let resolve!: () => void;
    const remove = vi.fn(
      () =>
        new Promise<void>((res) => {
          resolve = res;
        }),
    );
    const { result } = renderHook(() =>
      useCrudDialogs<Item>({
        remove,
        successToast: () => ({ title: "x", description: "y" }),
      }),
    );
    act(() => result.current.requestDelete(items[0]!));
    let pending!: Promise<void>;
    act(() => {
      pending = result.current.confirmDelete();
    });
    expect(result.current.isDeleting).toBe(true);
    act(() => result.current.closeDelete());
    expect(result.current.deletingItem).toEqual(items[0]);
    await act(async () => {
      resolve();
      await pending;
    });
    await waitFor(() => expect(result.current.isDeleting).toBe(false));
    expect(result.current.deletingItem).toBeNull();
  });

  it("closeDelete limpia elemento y error cuando no está eliminando", () => {
    const { result } = renderHook(() =>
      useCrudDialogs<Item>({
        remove: vi.fn(async () => {}),
        successToast: () => ({ title: "x", description: "y" }),
      }),
    );
    act(() => result.current.requestDelete(items[0]!));
    act(() => result.current.closeDelete());
    expect(result.current.deletingItem).toBeNull();
    expect(result.current.deleteError).toBeNull();
  });
});
