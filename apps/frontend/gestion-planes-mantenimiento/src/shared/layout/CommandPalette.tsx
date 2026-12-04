import {
  Activity,
  BarChart3,
  Boxes,
  CalendarClock,
  ClipboardList,
  CornerDownLeft,
  Factory,
  LayoutDashboard,
  ListChecks,
  UserRound,
  Wrench,
} from "lucide-react";
import { useState } from "react";
import { useUIStore } from "#/app/ui-store";
import { Modal } from "#/shared/components/Modal";
import { SearchInput } from "#/shared/components/SearchInput";
import { CommandPaletteItem } from "../components/CommandPaletteItem";
import styles from "../styles/CommandPalette.module.css";

/** Navegación rápida con teclado; no sustituye la búsqueda de negocio del backend. */
export function CommandPalette() {
  const open = useUIStore((state) => state.commandOpen);
  const setOpen = useUIStore((state) => state.setCommandOpen);
  const [query, setQuery] = useState("");

  const close = () => {
    setOpen(false);
    setQuery("");
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title="Ir a"
      description="Busca una sección de MantenIA. Atajo: /"
    >
      <div className={styles.wrapper}>
        <SearchInput
          value={query}
          onChange={setQuery}
          label="Buscar sección"
          placeholder="Panel, planes, sensores, reportes…"
          autoFocus
        />
        <ul className={styles.list}>
          <CommandPaletteItem
            to="/"
            label="Panel"
            section="Operacion"
            Icon={LayoutDashboard}
          />
          <CommandPaletteItem
            to="/plans"
            label="Planes"
            section="Operacion"
            Icon={ClipboardList}
          />
          <CommandPaletteItem
            to="/execution"
            label="Ejecución"
            section="Operacion"
            Icon={ListChecks}
          />
          <CommandPaletteItem
            to="/tasks"
            label="Tareas"
            section="Gestion"
            Icon={Wrench}
          />
          <CommandPaletteItem
            to="/lines"
            label="Líneas"
            section="Gestion"
            Icon={Factory}
          />
          <CommandPaletteItem
            to="/systems"
            label="Sistemas"
            section="Gestion"
            Icon={Boxes}
          />
          <CommandPaletteItem
            to="/technicians"
            label="Tecnicos"
            section="Gestion"
            Icon={UserRound}
          />
          <CommandPaletteItem
            to="/operators"
            label="Operadores"
            section="Inteligencia"
            Icon={UserRound}
          />
          <CommandPaletteItem
            to="/shifts"
            label="Turnos"
            section="Gestion"
            Icon={CalendarClock}
          />
          <CommandPaletteItem
            to="/sensors"
            label="Sensores"
            section="Inteligencia"
            Icon={Activity}
          />
          <CommandPaletteItem
            to="/reports"
            label="Reportes"
            section="Inteligencia"
            Icon={BarChart3}
          />
        </ul>
        <p className={styles.hint}>
          <CornerDownLeft size={13} aria-hidden="true" /> Selecciona con clic o
          toca un resultado. Escape cierra esta ventana.
        </p>
      </div>
    </Modal>
  );
}
