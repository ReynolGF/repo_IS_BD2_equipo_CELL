/**
 * Campo de búsqueda controlado con icono y etiqueta accesible.
 */

import { Search } from "lucide-react";
import type { ChangeEvent } from "react";
import styles from "#/shared/styles/components.module.css";

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label: string;
  id?: string;
  autoFocus?: boolean;
}

/**
 * Entrada de búsqueda.
 *
 * @param props - `value`, `onChange`, `placeholder`, `label` (se usa como `aria-label`), `id` y `autoFocus` (marca `data-autofocus` para `Modal`).
 * @returns Un input `type="search"`.
 */
export function SearchInput({
  value,
  onChange,
  placeholder = "Buscar…",
  label,
  id,
  autoFocus = false,
}: SearchInputProps) {
  return (
    <div className={styles.search}>
      <Search size={16} className={styles.searchIcon} aria-hidden="true" />
      <input
        id={id}
        type="search"
        className={styles.searchInput}
        value={value}
        placeholder={placeholder}
        aria-label={label}
        autoFocus={autoFocus}
        data-autofocus={autoFocus ? "true" : undefined}
        onChange={(event: ChangeEvent<HTMLInputElement>) =>
          onChange(event.target.value)
        }
      />
    </div>
  );
}
