import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CreateTaskDTO } from "../../application/DTOs/CreateTaskDTO";
import { createTask } from "../..";

export const useCreateTask = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateTaskDTO) => createTask.execute(dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  });
};
