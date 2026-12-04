import { useQuery } from "@tanstack/react-query";
import { getTasks } from "../..";

export const useTasks = () =>
  useQuery({
    queryKey: ["tasks"],
    queryFn: () => getTasks.execute(),
  });
