import { useQuery } from "@tanstack/react-query";
import { getOperators } from "../..";

export const useOperators = () =>
  useQuery({
    queryKey: ["operator"],
    queryFn: () => getOperators.execute(),
  });
