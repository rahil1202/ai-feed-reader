"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.offlineSyncSchema = void 0;
const zod_1 = require("zod");
const highlightCreateSchema = zod_1.z.object({
    type: zod_1.z.literal("highlight.create"),
    clientEventId: zod_1.z.string().min(1).max(128),
    clientCreatedAt: zod_1.z.string().datetime(),
    payload: zod_1.z.object({
        articleId: zod_1.z.string().uuid(),
        chunkId: zod_1.z.string().uuid(),
        text: zod_1.z.string().min(1),
        note: zod_1.z.string().max(500).optional(),
        startOffset: zod_1.z.number().int().nonnegative(),
        endOffset: zod_1.z.number().int().nonnegative()
    })
});
const quoteCreateSchema = zod_1.z.object({
    type: zod_1.z.literal("quote.create"),
    clientEventId: zod_1.z.string().min(1).max(128),
    clientCreatedAt: zod_1.z.string().datetime(),
    payload: zod_1.z.object({
        articleId: zod_1.z.string().uuid(),
        highlightId: zod_1.z.string().uuid().optional(),
        text: zod_1.z.string().min(1),
        note: zod_1.z.string().max(500).optional(),
        topicTags: zod_1.z.array(zod_1.z.string().min(1).max(64)).optional()
    })
});
const bookmarkCreateSchema = zod_1.z.object({
    type: zod_1.z.literal("bookmark.create"),
    clientEventId: zod_1.z.string().min(1).max(128),
    clientCreatedAt: zod_1.z.string().datetime(),
    payload: zod_1.z.object({
        articleId: zod_1.z.string().uuid()
    })
});
const bookmarkRemoveSchema = zod_1.z.object({
    type: zod_1.z.literal("bookmark.remove"),
    clientEventId: zod_1.z.string().min(1).max(128),
    clientCreatedAt: zod_1.z.string().datetime(),
    payload: zod_1.z.object({
        articleId: zod_1.z.string().uuid()
    })
});
exports.offlineSyncSchema = zod_1.z.object({
    body: zod_1.z.object({
        events: zod_1.z.array(zod_1.z.discriminatedUnion("type", [
            highlightCreateSchema,
            quoteCreateSchema,
            bookmarkCreateSchema,
            bookmarkRemoveSchema
        ])).max(200)
    })
});
