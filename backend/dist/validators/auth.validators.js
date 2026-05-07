"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateInterestsSchema = exports.updateProfileSchema = exports.loginSchema = exports.signUpSchema = void 0;
const zod_1 = require("zod");
exports.signUpSchema = zod_1.z.object({
    body: zod_1.z.object({
        email: zod_1.z.string().email(),
        password: zod_1.z.string().min(8),
        displayName: zod_1.z.string().min(2).max(80).optional()
    })
});
exports.loginSchema = zod_1.z.object({
    body: zod_1.z.object({
        email: zod_1.z.string().email(),
        password: zod_1.z.string().min(8)
    })
});
exports.updateProfileSchema = zod_1.z.object({
    body: zod_1.z.object({
        displayName: zod_1.z.string().min(2).max(80).optional(),
        bio: zod_1.z.string().max(280).optional(),
        avatarUrl: zod_1.z.string().url().optional()
    })
});
exports.updateInterestsSchema = zod_1.z.object({
    body: zod_1.z.object({
        interests: zod_1.z.array(zod_1.z.object({
            topic: zod_1.z.string().min(2).max(64),
            weight: zod_1.z.number().min(0).max(10).default(1)
        })).min(1)
    })
});
