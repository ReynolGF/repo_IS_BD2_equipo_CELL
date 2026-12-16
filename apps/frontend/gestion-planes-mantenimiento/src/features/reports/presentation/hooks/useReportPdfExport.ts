/**
 * Hook de descarga de PDFs generados por el backend: ejecuta las peticiones en serie, descarga cada archivo con un enlace temporal y muestra toasts de éxito/error.
 */

import { useCallback, useRef, useState } from "react";
import { useToastStore } from "#/app/state/toastStore";
import { getErrorMessage } from "#/shared/utils/getErrorMessage";
import type { ReportPdfFile, ReportPdfOptions } from "../../domain/entities/reportPdf";
import { reportUseCases } from "../../composition";

function downloadPdf(file: ReportPdfFile) {
  const url = URL.createObjectURL(file.blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/**
 * Descarga los PDF que genera el backend (`GET /reports/*?format=pdf`).
 * Un mismo reporte puede requerir varias peticiones (por ejemplo, una por línea).
 */
export function useReportPdfExport() {
  const [isExporting, setIsExporting] = useState(false);
  const exportingRef = useRef(false);
  const pushToast = useToastStore((state) => state.push);

  const exportPdfs = useCallback(
    async (requests: ReportPdfOptions[]) => {
      if (exportingRef.current) return;
      if (requests.length === 0) {
        pushToast({
          tone: "info",
          title: "Sin datos para exportar",
          description: "No hay resultados para los filtros actuales.",
        });
        return;
      }

      exportingRef.current = true;
      setIsExporting(true);
      try {
        const files: ReportPdfFile[] = [];
        for (const request of requests) {
          files.push(await reportUseCases.exportReportPdf(request));
        }
        files.forEach((file, index) => {
          window.setTimeout(() => downloadPdf(file), index * 250);
        });
        pushToast({
          tone: "success",
          title:
            files.length === 1
              ? "PDF exportado"
              : `${files.length} PDFs exportados`,
          description:
            files.length === 1
              ? `Se descargó ${files[0]?.filename ?? "el PDF"}.`
              : "Se descargaron los PDFs generados por el backend.",
        });
      } catch (error) {
        pushToast({
          tone: "error",
          title: "No se pudo exportar el PDF",
          description: getErrorMessage(error),
        });
      } finally {
        exportingRef.current = false;
        setIsExporting(false);
      }
    },
    [pushToast],
  );

  return { exportPdfs, isExporting };
}
