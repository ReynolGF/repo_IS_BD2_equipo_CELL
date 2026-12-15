import { useQuery } from "@tanstack/react-query";
import { getPlans } from "../..";

export const usePlans = () =>
  useQuery({
    queryKey: ["plans"],
    queryFn: () => getPlans.execute(),
  });
