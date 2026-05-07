"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bookmarkParamsSchema = exports.createBookmarkSchema = void 0;
const zod_1 = require("zod");
exports.createBookmarkSchema = zod_1.z.object({
    body: zod_1.z.object({
        articleId: zod_1.z.string().uuid()
    })
});
exports.bookmarkParamsSchema = zod_1.z.object({
    params: zod_1.z.object({
        articleId: zod_1.z.string().uuid()
    })
});
