import { useQuery } from "@tanstack/react-query";
import { getTechnicians } from "../..";

export const useTechnicians = () =>
  useQuery({
    queryKey: ["technician"],
    queryFn: () => getTechnicians.execute(),
  });
