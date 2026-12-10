import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteSystem } from "../..";

export const useDeleteSystem = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteSystem.execute(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["system"] }),
  });
};
