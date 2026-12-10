import { useQuery } from "@tanstack/react-query";
import { getLines } from "../..";

export const useLine = () =>
  useQuery({
    queryKey: ["line"],
    queryFn: () => getLines.execute(),
  });
