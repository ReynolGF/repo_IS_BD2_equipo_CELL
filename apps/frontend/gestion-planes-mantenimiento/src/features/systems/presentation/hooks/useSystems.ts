import { useQuery } from "@tanstack/react-query";
import { getSystems } from "../..";

export const useSystems = () =>
  useQuery({
    queryKey: ["system"],
    queryFn: () => getSystems.execute(),
  });
