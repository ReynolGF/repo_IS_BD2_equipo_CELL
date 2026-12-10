import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteOperator } from "../..";

export const useDeleteOperator = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteOperator.execute(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["operator"] }),
  });
};
