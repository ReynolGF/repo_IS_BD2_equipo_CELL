/**
 * Estado global de notificaciones efímeras (toasts) con Zustand. Lo consumen `ToastViewport` y las páginas que informan resultados de mutaciones.
 */

import { create } from "zustand";
import type { ToastItem } from "#/shared/types/Toast";

interface ToastState {
  toasts: ToastItem[];
  push: (toast: Omit<ToastItem, "id">) => void;
  dismiss: (id: string) => void;
}

/**
 * Store Zustand de toasts (`toasts`, `push`, `dismiss`).
 *
 * `push` genera un identificador, añade el toast y programa su retiro automático a los 5200 ms mediante `window.setTimeout` (efecto secundario). `dismiss` lo elimina de forma manual.
 */
export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  push: (toast) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((state) => ({ toasts: [...state.toasts, { ...toast, id }] }));
    window.setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((item) => item.id !== id),
      }));
    }, 5200);
  },
  dismiss: (id) =>
    set((state) => ({ toasts: state.toasts.filter((item) => item.id !== id) })),
}));
