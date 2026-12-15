import { useQuery } from "@tanstack/react-query";
import { getShifts } from "../..";

export const useShifts = () =>
  useQuery({
    queryKey: ["shifts"],
    queryFn: () => getShifts.execute(),
  });
