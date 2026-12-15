import { z } from "zod";

export const plansSearchSchema = z
  .object({
    view: z.enum(["board", "table"]).catch("board"),
    q: z.string().catch(""),
    status: z.string().catch(""),
    line: z.string().catch(""),
  })
  .catch({ view: "board", q: "", status: "", line: "" });

export type PlansSearch = z.infer<typeof plansSearchSchema>;
