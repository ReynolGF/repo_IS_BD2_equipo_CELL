import { useCallback, useState } from "react";
import { useToastStore } from "#/app/ToastStore";

/**
 * Exportación del resultado visible mediante el diálogo de impresión del
 * navegador. Conserva cabeceras, filtros y fecha definidos con `PrintHeader`.
 */
export function usePdfExport() {
  const [isExporting, setIsExporting] = useState(false);
  const push = useToastStore((state) => state.push);

  const exportPdf = useCallback(() => {
    setIsExporting(true);
    window.setTimeout(() => {
      try {
        window.print();
      } finally {
        setIsExporting(false);
        push({
          tone: "info",
          title: "Exportación preparada",
          description:
            "Selecciona «Guardar como PDF» en el diálogo del navegador para conservar filtros y fecha.",
        });
      }
    }, 80);
  }, [push]);

  return { exportPdf, isExporting };
}
