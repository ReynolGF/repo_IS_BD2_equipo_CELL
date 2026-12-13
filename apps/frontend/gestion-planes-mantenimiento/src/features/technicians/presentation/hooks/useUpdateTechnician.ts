import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UpdateTechnicianDto } from "../../application/dto/UpdateTechnicianDto";
import { updateTechnician } from "../..";

export const useUpdateTechnician = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpdateTechnicianDto) => updateTechnician.execute(dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["technician"] }),
  });
};
