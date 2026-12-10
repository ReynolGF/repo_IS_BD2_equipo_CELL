import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UpdateOperatorDto } from "../../application/dto/UpdateTechnicianDto";
import { updateOperator } from "../..";

export const useUpdateOperator = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpdateOperatorDto) => updateOperator.execute(dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["operator"] }),
  });
};
