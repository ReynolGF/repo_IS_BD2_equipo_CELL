/**
 * Control segmentado genérico para alternar entre opciones excluyentes (por ejemplo, vista tablero/tabla o métrica de sensores).
 */

import type { ReactNode } from "react";
import styles from "#/shared/styles/components.module.css";

interface SegmentOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
}

interface SegmentedProps<T extends string> {
  value: T;
  options: SegmentOption<T>[];
  onChange: (value: T) => void;
  label: string;
}

/**
 * Grupo de botones exclusivos.
 *
 * @param props - `value`, `options` (`value`, `label`, `icon`), `onChange` y `label` accesible del grupo.
 * @returns Un `div role="group"` con botones `aria-pressed`.
 */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: SegmentedProps<T>) {
  return (
    <div className={styles.segmented} role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={[
            styles.segmentedButton,
            option.value === value ? styles.segmentedActive : undefined,
          ]
            .filter(Boolean)
            .join(" ")}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.icon}
          {option.label}
        </button>
      ))}
    </div>
  );
}
