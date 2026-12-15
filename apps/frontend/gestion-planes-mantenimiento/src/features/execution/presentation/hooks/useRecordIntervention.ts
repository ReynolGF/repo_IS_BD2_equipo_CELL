import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthorization } from "#/features/auth";
import type { RecordInterventionDto } from "../../application/dto/ExecutionDto";
import { recordIntervention } from "../..";

export function useRecordIntervention() {
  const { user } = useAuthorization();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: RecordInterventionDto) => {
      if (!user) throw new Error("La sesión no está disponible.");
      return recordIntervention.execute(user, request);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["execution"] });
      void queryClient.invalidateQueries({ queryKey: ["plans"] });
      void queryClient.invalidateQueries({ queryKey: ["reports"] });
    },
  });
}
