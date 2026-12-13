import { useQuery } from "@tanstack/react-query";
import { getTechnician } from "../..";

export const useTechnician = (id: string) => {
  return useQuery({
    queryKey: ["technician", id],
    queryFn: () => getTechnician.execute(id),
  });
};
