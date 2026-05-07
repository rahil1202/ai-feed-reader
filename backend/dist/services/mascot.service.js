"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mascotService = void 0;
const prisma_1 = require("../config/prisma");
exports.mascotService = {
    async getProgress(userId) {
        const [profile, mascot] = await Promise.all([
            prisma_1.prisma.userEngagementProfile.upsert({
                where: { userId },
                update: {},
                create: { userId }
            }),
            prisma_1.prisma.mascotProgress.upsert({
                where: { userId },
                update: {},
                create: { userId }
            })
        ]);
        return {
            level: mascot.level,
            xp: mascot.xp,
            currentForm: mascot.currentForm,
            moodState: mascot.moodState ?? "resting",
            knowledgeScore: profile.knowledgeScore,
            streakDays: profile.currentStreakDays
        };
    }
};
