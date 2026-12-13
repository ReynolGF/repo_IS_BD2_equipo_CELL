import { useQuery } from "@tanstack/react-query";
import { getShift } from "../..";

export const useShift = (id: string) => {
  return useQuery({
    queryKey: ["shift", id],
    queryFn: () => getShift.execute(id),
  });
};
