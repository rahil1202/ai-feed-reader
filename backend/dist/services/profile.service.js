"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.profileService = void 0;
const prisma_1 = require("../config/prisma");
const recommendation_service_1 = require("./recommendation.service");
exports.profileService = {
    async getProfile(userId) {
        return prisma_1.prisma.user.findUniqueOrThrow({
            where: { id: userId },
            include: {
                interests: {
                    orderBy: { weight: "desc" }
                }
            }
        });
    },
    async updateProfile(userId, payload) {
        return prisma_1.prisma.user.update({
            where: { id: userId },
            data: payload
        });
    },
    async replaceInterests(userId, interests) {
        await prisma_1.prisma.$transaction([
            prisma_1.prisma.interest.deleteMany({ where: { userId } }),
            prisma_1.prisma.interest.createMany({
                data: interests.map((interest) => ({
                    userId,
                    topic: interest.topic.toLowerCase().trim(),
                    weight: interest.weight
                }))
            })
        ]);
        const result = await prisma_1.prisma.interest.findMany({
            where: { userId },
            orderBy: { weight: "desc" }
        });
        await recommendation_service_1.recommendationService.rebuildUserProfile(userId);
        return result;
    },
    async getLibrary(userId) {
        return prisma_1.prisma.savedItem.findMany({
            where: { userId },
            include: {
                article: {
                    include: {
                        chunks: {
                            orderBy: { sequence: "asc" },
                            take: 1
                        }
                    }
                }
            },
            orderBy: { createdAt: "desc" }
        });
    }
};
