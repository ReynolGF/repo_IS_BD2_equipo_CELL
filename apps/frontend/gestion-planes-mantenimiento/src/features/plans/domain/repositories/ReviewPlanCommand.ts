export interface ReviewPlanCommand {
  planId: string;
  decision: "aprobar" | "rechazar";
  observations?: string;
  /** Obligatorio cuando la decisión es ``rechazar``. */
  newGenerationCriteria?: string;
}
