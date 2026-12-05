import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CreateTaskDto } from "../../application/dto/CreateTaskDto";
import { createTask } from "../..";

export const useCreateTask = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateTaskDto) => createTask.execute(dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  });
};
