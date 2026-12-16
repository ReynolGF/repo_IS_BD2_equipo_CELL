/**
 * Avatar circular con las iniciales de una persona, usado en listas, cabeceras y modales.
 */

import styles from "#/shared/styles/components.module.css";
import { initials } from "#/shared/utils/initials";

interface AvatarProps {
  name: string;
  soft?: boolean;
  size?: number;
}

/**
 * Avatar con iniciales.
 *
 * @param props - `name` (nombre completo), `soft` (variante de color) y `size` (px).
 * @returns Un `<span>` decorativo (`aria-hidden`) con las iniciales calculadas por `initials`.
 */
export function Avatar({ name, soft = false, size }: AvatarProps) {
  return (
    <span
      className={[styles.avatar, soft ? styles.avatarSoft : undefined]
        .filter(Boolean)
        .join(" ")}
      style={size ? { width: size, height: size } : undefined}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}
