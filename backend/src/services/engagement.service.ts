import { Prisma } from "@prisma/client";
import { prisma } from "../config/prisma";
import { AppError } from "../utils/app-error";
import { addDays, startOfDay, startOfWeek } from "../utils/date";

function computeKnowledgeDelta(metrics: {
  cardsCompleted: number;
  articlesFinished: number;
  highlightsCreated: number;
  quotesSaved?: number;
  summariesReviewed?: number;
}) {
  return (
    2 * metrics.cardsCompleted +
    10 * metrics.articlesFinished +
    6 * metrics.highlightsCreated +
    4 * (metrics.quotesSaved ?? 0) +
    8 * (metrics.summariesReviewed ?? 0)
  );
}

function computeXpDelta(metrics: {
  cardsCompleted: number;
  articlesFinished: number;
  highlightsCreated: number;
  quotesSaved?: number;
  streakQualified?: boolean;
}) {
  return (
    metrics.cardsCompleted +
    5 * metrics.articlesFinished +
    4 * metrics.highlightsCreated +
    3 * (metrics.quotesSaved ?? 0) +
    (metrics.streakQualified ? 5 : 0)
  );
}

function mascotFormFromLevel(level: number): "SPARK" | "GLOW" | "BLOOM" | "GUIDE" | "SAGE" {
  if (level >= 30) return "SAGE";
  if (level >= 15) return "GUIDE";
  if (level >= 7) return "BLOOM";
  if (level >= 3) return "GLOW";
  return "SPARK";
}

async function ensureEngagementDefaults(userId: string, tx: Prisma.TransactionClient | typeof prisma = prisma) {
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

async function syncGoals(userId: string, profile: { weeklyGoalMinutes: number; dailyInsightGoal: number }, tx: Prisma.TransactionClient | typeof prisma = prisma) {
  const today = startOfDay(new Date());
  const weekStart = startOfWeek(today);
  const weekEnd = addDays(weekStart, 6);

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

export const engagementService = {
  async getProfile(userId: string) {
    await ensureEngagementDefaults(userId);

    const [profile, mascot, goals] = await Promise.all([
      prisma.userEngagementProfile.findUniqueOrThrow({ where: { userId } }),
      prisma.mascotProgress.findUniqueOrThrow({ where: { userId } }),
      prisma.engagementGoal.findMany({
        where: { userId, periodEnd: { gte: startOfDay(new Date()) } },
        orderBy: { periodStart: "asc" }
      })
    ]);

    return { ...profile, mascot, goals };
  },

  async getDaily(userId: string, date?: string) {
    await ensureEngagementDefaults(userId);
    const targetDate = startOfDay(date ? new Date(date) : new Date());
    return prisma.dailyReadingStat.upsert({
      where: { userId_date: { userId, date: targetDate } },
      update: {},
      create: { userId, date: targetDate }
    });
  },

  async startSession(userId: string, payload: { source?: string; offline?: boolean }) {
    await ensureEngagementDefaults(userId);
    return prisma.readingSession.create({
      data: {
        userId,
        startedAt: new Date(),
        source: payload.source,
        offline: payload.offline ?? false
      }
    });
  },

  async endSession(
    userId: string,
    payload: {
      sessionId: string;
      durationSeconds: number;
      cardsViewed: number;
      cardsCompleted: number;
      articlesFinished: number;
      highlightsCreated: number;
    }
  ) {
    const session = await prisma.readingSession.findFirst({
      where: { id: payload.sessionId, userId }
    });

    if (!session) {
      throw new AppError(404, "Reading session not found");
    }

    const today = startOfDay(new Date());

    return prisma.$transaction(async (tx) => {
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

      const streakQualified =
        nextMetrics.minutesRead >= 5 ||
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
      const shouldAdvanceStreak =
        streakQualified &&
        (!profile.lastQualifiedReadAt || startOfDay(profile.lastQualifiedReadAt).getTime() < today.getTime());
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

  async checkStreak(userId: string) {
    await ensureEngagementDefaults(userId);
    const today = startOfDay(new Date());
    const stat = await prisma.dailyReadingStat.upsert({
      where: { userId_date: { userId, date: today } },
      update: {},
      create: { userId, date: today }
    });

    const streakQualified = stat.minutesRead >= 5 || stat.cardsCompleted >= 3 || stat.highlightsCreated >= 1;
    if (!streakQualified) {
      return { qualified: false };
    }

    const profile = await prisma.userEngagementProfile.findUniqueOrThrow({ where: { userId } });
    return {
      qualified: true,
      currentStreakDays: profile.currentStreakDays,
      longestStreakDays: profile.longestStreakDays
    };
  },

  async getGoals(userId: string) {
    await ensureEngagementDefaults(userId);
    const profile = await prisma.userEngagementProfile.findUniqueOrThrow({ where: { userId } });
    await syncGoals(userId, profile);
    return prisma.engagementGoal.findMany({
      where: { userId, periodEnd: { gte: startOfDay(new Date()) } },
      orderBy: { periodStart: "asc" }
    });
  },

  async updateGoals(userId: string, payload: { weeklyGoalMinutes?: number; dailyInsightGoal?: number }) {
    await ensureEngagementDefaults(userId);
    const profile = await prisma.userEngagementProfile.update({
      where: { userId },
      data: {
        weeklyGoalMinutes: payload.weeklyGoalMinutes,
        dailyInsightGoal: payload.dailyInsightGoal
      }
    });
    await syncGoals(userId, profile);
    return this.getGoals(userId);
  },

  async getWeeklyReport(userId: string, weekStart?: string) {
    await ensureEngagementDefaults(userId);
    const baseWeekStart = startOfWeek(weekStart ? new Date(weekStart) : new Date());
    const weekEnd = addDays(baseWeekStart, 6);

    const existing = await prisma.weeklyLearningReport.findUnique({
      where: { userId_weekStart: { userId, weekStart: baseWeekStart } }
    });
    if (existing) return existing;

    const stats = await prisma.dailyReadingStat.findMany({
      where: {
        userId,
        date: {
          gte: baseWeekStart,
          lte: weekEnd
        }
      }
    });

    const topTopics = await prisma.interest.findMany({
      where: { userId },
      orderBy: { weight: "desc" },
      take: 3
    });

    return prisma.weeklyLearningReport.create({
      data: {
        userId,
        weekStart: baseWeekStart,
        minutesRead: stats.reduce((sum: number, item) => sum + item.minutesRead, 0),
        articlesFinished: stats.reduce((sum: number, item) => sum + item.articlesFinished, 0),
        highlightsCreated: stats.reduce((sum: number, item) => sum + item.highlightsCreated, 0),
        quotesSaved: stats.reduce((sum: number, item) => sum + item.quotesSaved, 0),
        knowledgeScoreDelta: stats.reduce((sum: number, item) => sum + item.knowledgeDelta, 0),
        topTopicsJson: topTopics.map((topic) => ({ topic: topic.topic, weight: topic.weight })),
        summaryText: `This week you read ${stats.reduce((sum: number, item) => sum + item.minutesRead, 0)} minutes and kept building your reading ritual.`
      }
    });
  }
};
