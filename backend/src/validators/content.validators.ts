import { z } from "zod";

export const saveUrlSchema = z.object({
  body: z.object({
    url: z.string().url(),
    isDiscoverable: z.boolean().optional()
  })
});

export const saveTextSchema = z.object({
  body: z.object({
    title: z.string().min(3).max(200),
    content: z.string().min(100),
    author: z.string().max(120).optional(),
    isDiscoverable: z.boolean().optional()
  })
});

export const createSignedPdfUploadSchema = z.object({
  body: z.object({
    filename: z.string().min(1).max(255)
  })
});

export const savePdfFromStorageSchema = z.object({
  body: z.object({
    storagePath: z.string().min(1).max(512),
    title: z.string().min(1).max(255).optional(),
    isDiscoverable: z.boolean().optional()
  })
});

export const highlightSchema = z.object({
  body: z.object({
    articleId: z.string().uuid(),
    chunkId: z.string().uuid(),
    text: z.string().min(1),
    note: z.string().max(500).optional(),
    startOffset: z.number().int().nonnegative(),
    endOffset: z.number().int().nonnegative()
  })
});

export const feedQuerySchema = z.object({
  query: z.object({
    limit: z.coerce.number().int().min(1).max(50).optional(),
    cursor: z.string().optional()
  })
});

export const feedEventSchema = z.object({
  body: z.object({
    articleId: z.string().uuid(),
    chunkId: z.string().uuid().optional(),
    feedType: z.enum(["LIBRARY", "DISCOVER"]),
    eventType: z.enum(["IMPRESSION", "VIEW", "COMPLETE", "HIGHLIGHT", "SAVE"]).optional(),
    dwellMs: z.number().int().nonnegative().optional()
  })
});
