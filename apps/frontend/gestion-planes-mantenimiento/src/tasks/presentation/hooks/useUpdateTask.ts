import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UpdateTaskDTO } from "../../application/DTOs/UpdateTaskDTO";
import { createTask } from "../..";

export const useUpdateTask = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpdateTaskDTO) => createTask.execute(dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  });
};
