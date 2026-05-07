import { prisma } from "../config/prisma";

export const notificationService = {
  async getPreferences(userId: string) {
    return prisma.notificationPreference.upsert({
      where: { userId },
      update: {},
      create: { userId }
    });
  },

  async updatePreferences(userId: string, payload: {
    dailyReminderEnabled?: boolean;
    weeklyReportEnabled?: boolean;
    streakReminderEnabled?: boolean;
    preferredHour?: number;
    timezone?: string;
  }) {
    return prisma.notificationPreference.upsert({
      where: { userId },
      update: payload,
      create: {
        userId,
        ...payload
      }
    });
  },

  async createTestEvent(userId: string) {
    return prisma.notificationEvent.create({
      data: {
        userId,
        type: "DAILY_REMINDER",
        payloadJson: {
          title: "Your reading space is ready",
          body: "Five calm minutes keeps your ritual alive."
        },
        scheduledAt: new Date()
      }
    });
  }
};
