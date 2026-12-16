/**
 * Rejilla de checkboxes para seleccionar líneas de producción en formularios de técnicos y operarios.
 */

interface LineOption {
  id: string;
  name: string;
  process: string;
}

interface LineCheckboxGridProps {
  lines: ReadonlyArray<LineOption>;
  selectedIds: string[];
  onToggle: (lineId: string) => void;
  loading?: boolean;
}

/** Selección múltiple de líneas de producción usada en formularios de personal. */
export function LineCheckboxGrid({
  lines,
  selectedIds,
  onToggle,
  loading = false,
}: LineCheckboxGridProps) {
  if (lines.length === 0) {
    return (
      <span className="hint">
        {loading ? "Cargando líneas…" : "No hay líneas registradas."}
      </span>
    );
  }

  return (
    <div className="checkboxGrid">
      {lines.map((line) => (
        <label key={line.id} className="checkboxRow">
          <input
            type="checkbox"
            checked={selectedIds.includes(line.id)}
            onChange={() => onToggle(line.id)}
          />
          <span>
            {line.name} <small>({line.process})</small>
          </span>
        </label>
      ))}
    </div>
  );
}
