"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authMiddleware = authMiddleware;
const prisma_1 = require("../config/prisma");
const supabase_1 = require("../config/supabase");
const app_error_1 = require("../utils/app-error");
async function authMiddleware(req, _res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
        throw new app_error_1.AppError(401, "Missing bearer token");
    }
    const token = authHeader.replace("Bearer ", "").trim();
    const { data, error } = await supabase_1.supabaseAdmin.auth.getUser(token);
    if (error || !data.user) {
        throw new app_error_1.AppError(401, "Invalid access token");
    }
    const appUser = await prisma_1.prisma.user.upsert({
        where: { supabaseAuthId: data.user.id },
        update: {
            email: data.user.email ?? "",
            displayName: data.user.user_metadata?.display_name ?? data.user.user_metadata?.name ?? null,
            avatarUrl: data.user.user_metadata?.avatar_url ?? null
        },
        create: {
            supabaseAuthId: data.user.id,
            email: data.user.email ?? "",
            displayName: data.user.user_metadata?.display_name ?? data.user.user_metadata?.name ?? null,
            avatarUrl: data.user.user_metadata?.avatar_url ?? null
        }
    });
    req.user = {
        id: appUser.id,
        email: appUser.email,
        supabaseAuthId: appUser.supabaseAuthId
    };
    next();
}
