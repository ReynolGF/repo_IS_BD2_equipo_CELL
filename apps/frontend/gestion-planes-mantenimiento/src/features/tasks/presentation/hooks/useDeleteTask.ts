import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteTask } from "../..";

export const useDeleteTask = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteTask.execute(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  });
};
