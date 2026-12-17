/**
 * Nota informativa para señalar alcance, decisiones pendientes o datos demostrativos dentro de una página.
 */

import { Info } from "lucide-react";
import type { ReactNode } from "react";
import styles from "#/shared/styles/components.module.css";

interface NoteProps {
  children: ReactNode;
}

/** Nota contextual para señalar decisiones pendientes o datos demostrativos. */
export function Note({ children }: NoteProps) {
  return (
    <div className={styles.note}>
      <Info size={15} className={styles.noteIcon} aria-hidden="true" />
      <p>{children}</p>
    </div>
  );
}
