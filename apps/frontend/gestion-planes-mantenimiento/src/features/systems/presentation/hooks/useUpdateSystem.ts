import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UpdateSystemDto } from "../../application/dto/UpdateSystemDto";
import { updateSystem } from "../..";

export const useUpdateSystem = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpdateSystemDto) => updateSystem.execute(dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["system"] }),
  });
};
