export interface CreateTaskDto {
  title: string;
  description: string;
  systemId: string;
  type: "preventivo" | "correctivo" | "predictivo";
  criticality: "baja" | "media" | "alta";
}
