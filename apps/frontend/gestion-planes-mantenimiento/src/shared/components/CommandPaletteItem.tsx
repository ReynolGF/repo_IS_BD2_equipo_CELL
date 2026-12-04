import { useNavigate } from "@tanstack/react-router";
import { ChevronRight, type LucideIcon } from "lucide-react";
import type { RoutePath } from "../types/RoutePath";
import styles from "../styles/CommandPalette.module.css";

interface CommandPalleteItemProps {
  to: RoutePath;
  label: string;
  section: string;
  Icon: LucideIcon;
}

export const CommandPaletteItem = ({
  to,
  label,
  section,
  Icon,
}: CommandPalleteItemProps) => {
  const navigate = useNavigate();
  return (
    <li>
      <button
        type="button"
        className={styles.item}
        onClick={() => {
          close();
          void navigate({ to });
        }}
      >
        <span className={styles.itemIcon}>
          <Icon size={17} aria-hidden="true" />
        </span>
        <span className={styles.itemText}>
          <strong>{label}</strong>
          <small>{section}</small>
        </span>
        <ChevronRight size={15} aria-hidden="true" />
      </button>
    </li>
  );
};
