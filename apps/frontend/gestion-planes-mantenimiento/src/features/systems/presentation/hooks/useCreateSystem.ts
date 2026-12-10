import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CreateSystemDto } from "../../application/dto/CreateSystemDto";
import { createSystem } from "../..";

export const useCreateSystem = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateSystemDto) => createSystem.execute(dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["system"] }),
  });
};
