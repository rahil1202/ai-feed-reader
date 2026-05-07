"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authService = void 0;
const prisma_1 = require("../config/prisma");
const supabase_1 = require("../config/supabase");
const app_error_1 = require("../utils/app-error");
exports.authService = {
    async signUp(email, password, displayName) {
        const { data, error } = await supabase_1.supabaseAnon.auth.signUp({
            email,
            password,
            options: {
                data: {
                    display_name: displayName
                }
            }
        });
        if (error || !data.user) {
            throw new app_error_1.AppError(400, error?.message ?? "Unable to sign up");
        }
        await prisma_1.prisma.user.upsert({
            where: { supabaseAuthId: data.user.id },
            update: { email, displayName: displayName ?? null },
            create: { supabaseAuthId: data.user.id, email, displayName: displayName ?? null }
        });
        return data;
    },
    async login(email, password) {
        const { data, error } = await supabase_1.supabaseAnon.auth.signInWithPassword({ email, password });
        if (error) {
            throw new app_error_1.AppError(401, error.message);
        }
        return data;
    }
};
