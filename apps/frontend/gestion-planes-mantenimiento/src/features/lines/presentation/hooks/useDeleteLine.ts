import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteLine } from "../..";

export const useDeleteLine = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteLine.execute(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["line"] }),
  });
};
