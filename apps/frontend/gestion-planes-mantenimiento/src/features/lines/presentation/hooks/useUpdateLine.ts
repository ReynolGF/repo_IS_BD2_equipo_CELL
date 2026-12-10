import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UpdateLineDto } from "../../application/dto/UpdateLineDto";
import { updateLine } from "../..";

export const useUpdateLine = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpdateLineDto) => updateLine.execute(dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["line"] }),
  });
};
