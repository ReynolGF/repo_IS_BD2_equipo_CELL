import { useQuery } from "@tanstack/react-query";
import { getLine } from "../..";

export const useLine = (id: string) => {
  return useQuery({
    queryKey: ["line", id],
    queryFn: () => getLine.execute(id),
  });
};
