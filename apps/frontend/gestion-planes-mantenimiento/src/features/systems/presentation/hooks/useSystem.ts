import { useQuery } from "@tanstack/react-query";
import { getSystem } from "../..";

export const useSystem = (id: string) => {
  return useQuery({
    queryKey: ["system", id],
    queryFn: () => getSystem.execute(id),
  });
};
