import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthorization } from "#/features/auth";
import type { ResolveReinspectionDto } from "../../application/dto/ExecutionDto";
import { resolveReinspection } from "../..";

export function useResolveReinspection() {
  const { user } = useAuthorization();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: ResolveReinspectionDto) => {
      if (!user) throw new Error("La sesión no está disponible.");
      return resolveReinspection.execute(user, request);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["execution"] });
      void queryClient.invalidateQueries({ queryKey: ["reports"] });
    },
  });
}
