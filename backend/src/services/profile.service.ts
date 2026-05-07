import { prisma } from "../config/prisma";
import { recommendationService } from "./recommendation.service";

export const profileService = {
  async getProfile(userId: string) {
    return prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: {
        interests: {
          orderBy: { weight: "desc" }
        }
      }
    });
  },

  async updateProfile(userId: string, payload: { displayName?: string; bio?: string; avatarUrl?: string }) {
    return prisma.user.update({
      where: { id: userId },
      data: payload
    });
  },

  async replaceInterests(userId: string, interests: Array<{ topic: string; weight: number }>) {
    await prisma.$transaction([
      prisma.interest.deleteMany({ where: { userId } }),
      prisma.interest.createMany({
        data: interests.map((interest) => ({
          userId,
          topic: interest.topic.toLowerCase().trim(),
          weight: interest.weight
        }))
      })
    ]);

    const result = await prisma.interest.findMany({
      where: { userId },
      orderBy: { weight: "desc" }
    });
    await recommendationService.rebuildUserProfile(userId);
    return result;
  },

  async getLibrary(userId: string) {
    return prisma.savedItem.findMany({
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
