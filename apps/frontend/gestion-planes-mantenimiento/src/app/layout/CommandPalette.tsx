/**
 * Paleta de comandos (`/`) para navegar entre secciones de la aplicación filtrando por nombre de sección o módulo, sin búsqueda de negocio contra el backend.
 */

import { CornerDownLeft } from "lucide-react";
import { useState } from "react";
import { Modal } from "#/shared/components/Modal";
import { SearchInput } from "#/shared/components/SearchInput";
import { useUIStore } from "../state/uiStore";
import { CommandPaletteItem } from "./CommandPaletteItem";
import styles from "./CommandPalette.module.css";
import { NAV_SECTIONS } from "./navigation";

const PALETTE_ITEMS = NAV_SECTIONS.flatMap((section) =>
  section.routes.map((route) => ({ route, section: section.name })),
);

function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/** Navegación rápida con teclado; no sustituye la búsqueda de negocio del backend. */
export function CommandPalette() {
  const open = useUIStore((state) => state.commandOpen);
  const setOpen = useUIStore((state) => state.setCommandOpen);
  const [query, setQuery] = useState("");

  const close = () => {
    setOpen(false);
    setQuery("");
  };

  const search = normalize(query.trim());
  const matches = PALETTE_ITEMS.filter(
    ({ route, section }) =>
      !search ||
      normalize(`${route.label} ${section}`).includes(search),
  );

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
          {matches.map(({ route, section }) => (
            <CommandPaletteItem
              key={route.to}
              route={route}
              section={section}
              onSelect={close}
            />
          ))}
        </ul>
        {matches.length === 0 ? (
          <p className={styles.hint}>No hay secciones que coincidan.</p>
        ) : null}
        <p className={styles.hint}>
          <CornerDownLeft size={13} aria-hidden="true" /> Selecciona con clic o
          toca un resultado. Escape cierra esta ventana.
        </p>
      </div>
    </Modal>
  );
}
