import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UpdateShiftDto } from "../../application/dto/UpdateShiftDto";
import { updateShift } from "../..";

export const useUpdateShift = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpdateShiftDto) => updateShift.execute(dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["shift"] }),
  });
};
