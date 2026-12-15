import { useQuery } from "@tanstack/react-query";
import { getSystems } from "../..";

export const useSystems = (enabled = true) =>
  useQuery({
    queryKey: ["systems"],
    queryFn: () => getSystems.execute(),
    enabled,
  });
