import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteTechnician } from "../..";

export const useDeleteTechnician = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteTechnician.execute(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["technicians"] }),
  });
};
