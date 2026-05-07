import { z } from "zod";

export const createBookmarkSchema = z.object({
  body: z.object({
    articleId: z.string().uuid()
  })
});

export const bookmarkParamsSchema = z.object({
  params: z.object({
    articleId: z.string().uuid()
  })
});
