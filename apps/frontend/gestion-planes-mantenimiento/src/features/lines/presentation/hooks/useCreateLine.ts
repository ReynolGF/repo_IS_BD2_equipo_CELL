import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CreateLineDto } from "../../application/dto/CreateLineDto";
import { createLine } from "../..";

export const useCreateLine = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateLineDto) => createLine.execute(dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["line"] }),
  });
};
