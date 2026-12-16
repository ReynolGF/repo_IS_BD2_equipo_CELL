/**
 * Toast individual: `id`, `title`, `description` y `tone`.
 */
export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
}

/**
 * Tonos soportados por un toast: `success`, `error` o `info`.
 */
export type ToastTone = "success" | "error" | "info";
