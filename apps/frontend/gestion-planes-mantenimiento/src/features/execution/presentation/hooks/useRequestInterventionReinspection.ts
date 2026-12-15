import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthorization } from "#/features/auth";
import type { RequestInterventionReinspectionDto } from "../../application/dto/ExecutionDto";
import { requestInterventionReinspection } from "../..";

export function useRequestInterventionReinspection() {
  const { user } = useAuthorization();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: RequestInterventionReinspectionDto) => {
      if (!user) throw new Error("La sesión no está disponible.");
      return requestInterventionReinspection.execute(user, request);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["execution"] });
      void queryClient.invalidateQueries({ queryKey: ["reports"] });
    },
  });
}
