/**
 * Estado efímero de interfaz compartido por el shell (sidebar móvil y paleta de comandos) implementado con Zustand.
 */

import { create } from "zustand";

interface UIState {
  sidebarOpen: boolean;
  commandOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  setCommandOpen: (open: boolean) => void;
}

/** Estado efímero de interfaz compartido por el shell. */
export const useUIStore = create<UIState>((set) => ({
  sidebarOpen: false,
  commandOpen: false,
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setCommandOpen: (open) => set({ commandOpen: open }),
}));
