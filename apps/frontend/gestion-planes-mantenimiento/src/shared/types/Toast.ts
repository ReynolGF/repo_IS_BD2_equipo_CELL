export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
}

export type ToastTone = "success" | "error" | "info";
