import { useQuery } from "@tanstack/react-query";
import { getLines } from "../..";

export const useLines = () =>
  useQuery({
    queryKey: ["line"],
    queryFn: () => getLines.execute(),
  });
