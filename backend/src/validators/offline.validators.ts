import { z } from "zod";

const highlightCreateSchema = z.object({
  type: z.literal("highlight.create"),
  clientEventId: z.string().min(1).max(128),
  clientCreatedAt: z.string().datetime(),
  payload: z.object({
    articleId: z.string().uuid(),
    chunkId: z.string().uuid(),
    text: z.string().min(1),
    note: z.string().max(500).optional(),
    startOffset: z.number().int().nonnegative(),
    endOffset: z.number().int().nonnegative()
  })
});

const quoteCreateSchema = z.object({
  type: z.literal("quote.create"),
  clientEventId: z.string().min(1).max(128),
  clientCreatedAt: z.string().datetime(),
  payload: z.object({
    articleId: z.string().uuid(),
    highlightId: z.string().uuid().optional(),
    text: z.string().min(1),
    note: z.string().max(500).optional(),
    topicTags: z.array(z.string().min(1).max(64)).optional()
  })
});

const bookmarkCreateSchema = z.object({
  type: z.literal("bookmark.create"),
  clientEventId: z.string().min(1).max(128),
  clientCreatedAt: z.string().datetime(),
  payload: z.object({
    articleId: z.string().uuid()
  })
});

const bookmarkRemoveSchema = z.object({
  type: z.literal("bookmark.remove"),
  clientEventId: z.string().min(1).max(128),
  clientCreatedAt: z.string().datetime(),
  payload: z.object({
    articleId: z.string().uuid()
  })
});

export const offlineSyncSchema = z.object({
  body: z.object({
    events: z.array(z.discriminatedUnion("type", [
      highlightCreateSchema,
      quoteCreateSchema,
      bookmarkCreateSchema,
      bookmarkRemoveSchema
    ])).max(200)
  })
});
