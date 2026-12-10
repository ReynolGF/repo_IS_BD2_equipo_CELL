import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CreateOperatorDto } from "../../application/dto/CreateTechnicianDto";
import { createOperator } from "../..";

export const useCreateOperator = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateOperatorDto) => createOperator.execute(dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["operator"] }),
  });
};
