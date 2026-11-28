import { useQuery } from "@tanstack/react-query";
import { getMaintenanceTasks } from "../..";

export const useMaintenanceTasks = () =>
  useQuery({
    queryKey: ["tasks"],
    queryFn: () => getMaintenanceTasks.execute(),
  });
