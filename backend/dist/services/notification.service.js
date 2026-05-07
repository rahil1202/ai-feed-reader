"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notificationService = void 0;
const prisma_1 = require("../config/prisma");
exports.notificationService = {
    async getPreferences(userId) {
        return prisma_1.prisma.notificationPreference.upsert({
            where: { userId },
            update: {},
            create: { userId }
        });
    },
    async updatePreferences(userId, payload) {
        return prisma_1.prisma.notificationPreference.upsert({
            where: { userId },
            update: payload,
            create: {
                userId,
                ...payload
            }
        });
    },
    async createTestEvent(userId) {
        return prisma_1.prisma.notificationEvent.create({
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
