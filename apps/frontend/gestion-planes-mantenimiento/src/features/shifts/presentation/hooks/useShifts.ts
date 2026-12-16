import { useQuery } from "@tanstack/react-query";
import { shiftKeys } from "#/shared/query/queryKeys";
import { shiftUseCases } from "../../composition";

export const useShifts = () =>
  useQuery({
    queryKey: shiftKeys.all,
    queryFn: () => shiftUseCases.getShifts(),
  });
