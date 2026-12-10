import { useQuery } from "@tanstack/react-query";
import { getOperator } from "../..";

export const useOperator = (id: string) => {
  return useQuery({
    queryKey: ["operator", id],
    queryFn: () => getOperator.execute(id),
  });
};
