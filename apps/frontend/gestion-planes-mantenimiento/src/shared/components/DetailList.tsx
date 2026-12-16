/**
 * Lista de definiciones (`<dl>`) para mostrar campos de un registro dentro de modales de detalle.
 */

import type { ReactNode } from "react";
import styles from "#/shared/styles/components.module.css";

/**
 * Elemento de `DetailList`: etiqueta, valor React y opción `wide` para ocupar toda la fila.
 */
export interface DetailItem {
  label: string;
  value: ReactNode;
  wide?: boolean;
}

/** Cuadrícula de campos etiqueta/valor para modales de detalle. */
export function DetailList({ items }: { items: DetailItem[] }) {
  return (
    <dl className={styles.detailList}>
      {items.map((item, index) => (
        <div
          key={`${item.label}-${index}`}
          className={item.wide ? styles.detailWide : undefined}
        >
          <dt>{item.label}</dt>
          <dd>{item.value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
