import { z } from "zod";

export const articleParamsSchema = z.object({
  params: z.object({
    articleId: z.string().uuid()
  })
});
