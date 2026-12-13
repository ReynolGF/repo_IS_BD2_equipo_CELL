import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CreateTechnicianDto } from "../../application/dto/CreateTechnicianDto";
import { createTechnician } from "../..";

export const useCreateTechnician = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateTechnicianDto) => createTechnician.execute(dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["technician"] }),
  });
};
