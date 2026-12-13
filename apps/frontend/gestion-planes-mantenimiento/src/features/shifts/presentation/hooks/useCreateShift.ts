import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CreateShiftDto } from "../../application/dto/CreateShiftDto";
import { createShift } from "../..";

export const useCreateShift = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateShiftDto) => createShift.execute(dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["shift"] }),
  });
};
