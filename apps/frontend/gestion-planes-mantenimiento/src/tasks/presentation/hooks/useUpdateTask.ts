import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UpdateTaskDto } from "#/tasks/application/dto/UpdateTaskDto";
import { updateTask } from "../..";

export const useUpdateTask = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpdateTaskDto) => updateTask.execute(dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  });
};
