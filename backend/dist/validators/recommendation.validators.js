"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.articleParamsSchema = void 0;
const zod_1 = require("zod");
exports.articleParamsSchema = zod_1.z.object({
    params: zod_1.z.object({
        articleId: zod_1.z.string().uuid()
    })
});
