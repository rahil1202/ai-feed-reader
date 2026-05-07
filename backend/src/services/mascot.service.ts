import { prisma } from "../config/prisma";

export const mascotService = {
  async getProgress(userId: string) {
    const [profile, mascot] = await Promise.all([
      prisma.userEngagementProfile.upsert({
        where: { userId },
        update: {},
        create: { userId }
      }),
      prisma.mascotProgress.upsert({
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
