"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.engagementService = void 0;
const prisma_1 = require("../config/prisma");
const app_error_1 = require("../utils/app-error");
const date_1 = require("../utils/date");
function computeKnowledgeDelta(metrics) {
    return (2 * metrics.cardsCompleted +
        10 * metrics.articlesFinished +
        6 * metrics.highlightsCreated +
        4 * (metrics.quotesSaved ?? 0) +
        8 * (metrics.summariesReviewed ?? 0));
}
function computeXpDelta(metrics) {
    return (metrics.cardsCompleted +
        5 * metrics.articlesFinished +
        4 * metrics.highlightsCreated +
        3 * (metrics.quotesSaved ?? 0) +
        (metrics.streakQualified ? 5 : 0));
}
function mascotFormFromLevel(level) {
    if (level >= 30)
        return "SAGE";
    if (level >= 15)
        return "GUIDE";
    if (level >= 7)
        return "BLOOM";
    if (level >= 3)
        return "GLOW";
    return "SPARK";
}
async function ensureEngagementDefaults(userId, tx = prisma_1.prisma) {
    await Promise.all([
        tx.userEngagementProfile.upsert({
            where: { userId },
            update: {},
            create: { userId }
        }),
        tx.mascotProgress.upsert({
            where: { userId },
            update: {},
            create: { userId }
        }),
        tx.notificationPreference.upsert({
            where: { userId },
            update: {},
            create: { userId }
        })
    ]);
}
async function syncGoals(userId, profile, tx = prisma_1.prisma) {
    const today = (0, date_1.startOfDay)(new Date());
    const weekStart = (0, date_1.startOfWeek)(today);
    const weekEnd = (0, date_1.addDays)(weekStart, 6);
    await Promise.all([
        tx.engagementGoal.upsert({
            where: {
                id: `${userId}-daily-insights-${today.toISOString()}`
            },
            update: {
                targetValue: profile.dailyInsightGoal
            },
            create: {
                id: `${userId}-daily-insights-${today.toISOString()}`,
                userId,
                goalType: "DAILY_INSIGHTS",
                targetValue: profile.dailyInsightGoal,
                periodStart: today,
                periodEnd: today
            }
        }),
        tx.engagementGoal.upsert({
            where: {
                id: `${userId}-weekly-minutes-${weekStart.toISOString()}`
            },
            update: {
                targetValue: profile.weeklyGoalMinutes
            },
            create: {
                id: `${userId}-weekly-minutes-${weekStart.toISOString()}`,
                userId,
                goalType: "WEEKLY_MINUTES",
                targetValue: profile.weeklyGoalMinutes,
                periodStart: weekStart,
                periodEnd: weekEnd
            }
        })
    ]);
}
exports.engagementService = {
    async getProfile(userId) {
        await ensureEngagementDefaults(userId);
        const [profile, mascot, goals] = await Promise.all([
            prisma_1.prisma.userEngagementProfile.findUniqueOrThrow({ where: { userId } }),
            prisma_1.prisma.mascotProgress.findUniqueOrThrow({ where: { userId } }),
            prisma_1.prisma.engagementGoal.findMany({
                where: { userId, periodEnd: { gte: (0, date_1.startOfDay)(new Date()) } },
                orderBy: { periodStart: "asc" }
            })
        ]);
        return { ...profile, mascot, goals };
    },
    async getDaily(userId, date) {
        await ensureEngagementDefaults(userId);
        const targetDate = (0, date_1.startOfDay)(date ? new Date(date) : new Date());
        return prisma_1.prisma.dailyReadingStat.upsert({
            where: { userId_date: { userId, date: targetDate } },
            update: {},
            create: { userId, date: targetDate }
        });
    },
    async startSession(userId, payload) {
        await ensureEngagementDefaults(userId);
        return prisma_1.prisma.readingSession.create({
            data: {
                userId,
                startedAt: new Date(),
                source: payload.source,
                offline: payload.offline ?? false
            }
        });
    },
    async endSession(userId, payload) {
        const session = await prisma_1.prisma.readingSession.findFirst({
            where: { id: payload.sessionId, userId }
        });
        if (!session) {
            throw new app_error_1.AppError(404, "Reading session not found");
        }
        const today = (0, date_1.startOfDay)(new Date());
        return prisma_1.prisma.$transaction(async (tx) => {
            await ensureEngagementDefaults(userId, tx);
            const updatedSession = await tx.readingSession.update({
                where: { id: payload.sessionId },
                data: {
                    endedAt: new Date(),
                    durationSeconds: payload.durationSeconds,
                    cardsViewed: payload.cardsViewed,
                    cardsCompleted: payload.cardsCompleted,
                    articlesFinished: payload.articlesFinished,
                    highlightsCreated: payload.highlightsCreated
                }
            });
            const existingStat = await tx.dailyReadingStat.upsert({
                where: { userId_date: { userId, date: today } },
                update: {},
                create: { userId, date: today }
            });
            const nextMetrics = {
                minutesRead: existingStat.minutesRead + Math.floor(payload.durationSeconds / 60),
                cardsCompleted: existingStat.cardsCompleted + payload.cardsCompleted,
                articlesFinished: existingStat.articlesFinished + payload.articlesFinished,
                highlightsCreated: existingStat.highlightsCreated + payload.highlightsCreated
            };
            const streakQualified = nextMetrics.minutesRead >= 5 ||
                nextMetrics.cardsCompleted >= 3 ||
                nextMetrics.highlightsCreated >= 1;
            const knowledgeDelta = computeKnowledgeDelta({
                cardsCompleted: payload.cardsCompleted,
                articlesFinished: payload.articlesFinished,
                highlightsCreated: payload.highlightsCreated
            });
            const updatedDaily = await tx.dailyReadingStat.update({
                where: { id: existingStat.id },
                data: {
                    minutesRead: nextMetrics.minutesRead,
                    cardsCompleted: nextMetrics.cardsCompleted,
                    articlesFinished: nextMetrics.articlesFinished,
                    highlightsCreated: nextMetrics.highlightsCreated,
                    sessionCount: existingStat.sessionCount + 1,
                    streakQualified,
                    knowledgeDelta: existingStat.knowledgeDelta + knowledgeDelta
                }
            });
            const profile = await tx.userEngagementProfile.findUniqueOrThrow({ where: { userId } });
            const shouldAdvanceStreak = streakQualified &&
                (!profile.lastQualifiedReadAt || (0, date_1.startOfDay)(profile.lastQualifiedReadAt).getTime() < today.getTime());
            const newStreakDays = shouldAdvanceStreak ? profile.currentStreakDays + 1 : profile.currentStreakDays;
            const xpDelta = computeXpDelta({
                cardsCompleted: payload.cardsCompleted,
                articlesFinished: payload.articlesFinished,
                highlightsCreated: payload.highlightsCreated,
                streakQualified: shouldAdvanceStreak
            });
            const nextMascotLevel = Math.max(1, 1 + Math.floor((profile.mascotXp + xpDelta) / 100));
            const updatedProfile = await tx.userEngagementProfile.update({
                where: { userId },
                data: {
                    knowledgeScore: profile.knowledgeScore + knowledgeDelta,
                    currentStreakDays: newStreakDays,
                    longestStreakDays: Math.max(profile.longestStreakDays, newStreakDays),
                    lastQualifiedReadAt: streakQualified ? new Date() : profile.lastQualifiedReadAt,
                    mascotLevel: nextMascotLevel,
                    mascotXp: profile.mascotXp + xpDelta
                }
            });
            const mascot = await tx.mascotProgress.update({
                where: { userId },
                data: {
                    level: nextMascotLevel,
                    xp: (await tx.mascotProgress.findUniqueOrThrow({ where: { userId } })).xp + xpDelta,
                    currentForm: mascotFormFromLevel(nextMascotLevel),
                    moodState: streakQualified ? "glowing" : "resting",
                    lastEvolutionAt: nextMascotLevel > 1 ? new Date() : undefined
                }
            });
            await syncGoals(userId, updatedProfile, tx);
            return {
                session: updatedSession,
                daily: updatedDaily,
                profile: updatedProfile,
                mascot
            };
        });
    },
    async checkStreak(userId) {
        await ensureEngagementDefaults(userId);
        const today = (0, date_1.startOfDay)(new Date());
        const stat = await prisma_1.prisma.dailyReadingStat.upsert({
            where: { userId_date: { userId, date: today } },
            update: {},
            create: { userId, date: today }
        });
        const streakQualified = stat.minutesRead >= 5 || stat.cardsCompleted >= 3 || stat.highlightsCreated >= 1;
        if (!streakQualified) {
            return { qualified: false };
        }
        const profile = await prisma_1.prisma.userEngagementProfile.findUniqueOrThrow({ where: { userId } });
        return {
            qualified: true,
            currentStreakDays: profile.currentStreakDays,
            longestStreakDays: profile.longestStreakDays
        };
    },
    async getGoals(userId) {
        await ensureEngagementDefaults(userId);
        const profile = await prisma_1.prisma.userEngagementProfile.findUniqueOrThrow({ where: { userId } });
        await syncGoals(userId, profile);
        return prisma_1.prisma.engagementGoal.findMany({
            where: { userId, periodEnd: { gte: (0, date_1.startOfDay)(new Date()) } },
            orderBy: { periodStart: "asc" }
        });
    },
    async updateGoals(userId, payload) {
        await ensureEngagementDefaults(userId);
        const profile = await prisma_1.prisma.userEngagementProfile.update({
            where: { userId },
            data: {
                weeklyGoalMinutes: payload.weeklyGoalMinutes,
                dailyInsightGoal: payload.dailyInsightGoal
            }
        });
        await syncGoals(userId, profile);
        return this.getGoals(userId);
    },
    async getWeeklyReport(userId, weekStart) {
        await ensureEngagementDefaults(userId);
        const baseWeekStart = (0, date_1.startOfWeek)(weekStart ? new Date(weekStart) : new Date());
        const weekEnd = (0, date_1.addDays)(baseWeekStart, 6);
        const existing = await prisma_1.prisma.weeklyLearningReport.findUnique({
            where: { userId_weekStart: { userId, weekStart: baseWeekStart } }
        });
        if (existing)
            return existing;
        const stats = await prisma_1.prisma.dailyReadingStat.findMany({
            where: {
                userId,
                date: {
                    gte: baseWeekStart,
                    lte: weekEnd
                }
            }
        });
        const topTopics = await prisma_1.prisma.interest.findMany({
            where: { userId },
            orderBy: { weight: "desc" },
            take: 3
        });
        return prisma_1.prisma.weeklyLearningReport.create({
            data: {
                userId,
                weekStart: baseWeekStart,
                minutesRead: stats.reduce((sum, item) => sum + item.minutesRead, 0),
                articlesFinished: stats.reduce((sum, item) => sum + item.articlesFinished, 0),
                highlightsCreated: stats.reduce((sum, item) => sum + item.highlightsCreated, 0),
                quotesSaved: stats.reduce((sum, item) => sum + item.quotesSaved, 0),
                knowledgeScoreDelta: stats.reduce((sum, item) => sum + item.knowledgeDelta, 0),
                topTopicsJson: topTopics.map((topic) => ({ topic: topic.topic, weight: topic.weight })),
                summaryText: `This week you read ${stats.reduce((sum, item) => sum + item.minutesRead, 0)} minutes and kept building your reading ritual.`
            }
        });
    }
};
