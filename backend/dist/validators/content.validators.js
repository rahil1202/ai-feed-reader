"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.feedEventSchema = exports.feedQuerySchema = exports.highlightSchema = exports.savePdfFromStorageSchema = exports.createSignedPdfUploadSchema = exports.saveTextSchema = exports.saveUrlSchema = void 0;
const zod_1 = require("zod");
exports.saveUrlSchema = zod_1.z.object({
    body: zod_1.z.object({
        url: zod_1.z.string().url(),
        isDiscoverable: zod_1.z.boolean().optional()
    })
});
exports.saveTextSchema = zod_1.z.object({
    body: zod_1.z.object({
        title: zod_1.z.string().min(3).max(200),
        content: zod_1.z.string().min(100),
        author: zod_1.z.string().max(120).optional(),
        isDiscoverable: zod_1.z.boolean().optional()
    })
});
exports.createSignedPdfUploadSchema = zod_1.z.object({
    body: zod_1.z.object({
        filename: zod_1.z.string().min(1).max(255)
    })
});
exports.savePdfFromStorageSchema = zod_1.z.object({
    body: zod_1.z.object({
        storagePath: zod_1.z.string().min(1).max(512),
        title: zod_1.z.string().min(1).max(255).optional(),
        isDiscoverable: zod_1.z.boolean().optional()
    })
});
exports.highlightSchema = zod_1.z.object({
    body: zod_1.z.object({
        articleId: zod_1.z.string().uuid(),
        chunkId: zod_1.z.string().uuid(),
        text: zod_1.z.string().min(1),
        note: zod_1.z.string().max(500).optional(),
        startOffset: zod_1.z.number().int().nonnegative(),
        endOffset: zod_1.z.number().int().nonnegative()
    })
});
exports.feedQuerySchema = zod_1.z.object({
    query: zod_1.z.object({
        limit: zod_1.z.coerce.number().int().min(1).max(50).optional(),
        cursor: zod_1.z.string().optional()
    })
});
exports.feedEventSchema = zod_1.z.object({
    body: zod_1.z.object({
        articleId: zod_1.z.string().uuid(),
        chunkId: zod_1.z.string().uuid().optional(),
        feedType: zod_1.z.enum(["LIBRARY", "DISCOVER"]),
        eventType: zod_1.z.enum(["IMPRESSION", "VIEW", "COMPLETE", "HIGHLIGHT", "SAVE"]).optional(),
        dwellMs: zod_1.z.number().int().nonnegative().optional()
    })
});
