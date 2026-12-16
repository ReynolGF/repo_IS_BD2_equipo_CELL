/**
 * Crea una referencia de soporte legible basada en la marca de tiempo actual (base 36).
 *
 * @param prefix - Prefijo de la referencia (`SUP` por defecto).
 * @returns Cadena del estilo `ERR-XXXXXX`.
 */
export function createSupportReference(prefix = "SUP"): string {
  const stamp = Date.now().toString(36).toUpperCase().slice(-6);
  return `${prefix}-${stamp}`;
}
