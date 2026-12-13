import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteShift } from "../..";

export const useDeleteShift = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteShift.execute(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["shift"] }),
  });
};
