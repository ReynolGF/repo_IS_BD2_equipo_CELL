import { useQuery } from "@tanstack/react-query";
import { getTask } from "../..";

export const useTask = (id: string) => {
  return useQuery({
    queryKey: ["task", id],
    queryFn: () => getTask.execute(id),
  });
};
