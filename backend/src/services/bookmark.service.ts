import { prisma } from "../config/prisma";
import { AppError } from "../utils/app-error";

export const bookmarkService = {
  async create(userId: string, articleId: string) {
    const article = await prisma.article.findFirst({
      where: {
        id: articleId,
        OR: [{ isDiscoverable: true }, { savedItems: { some: { userId } } }]
      }
    });

    if (!article) {
      throw new AppError(404, "Article not found");
    }

    return prisma.bookmark.upsert({
      where: { userId_articleId: { userId, articleId } },
      update: {},
      create: { userId, articleId },
      include: {
        article: {
          include: {
            chunks: {
              orderBy: { sequence: "asc" },
              take: 1
            }
          }
        }
      }
    });
  },

  async list(userId: string) {
    return prisma.bookmark.findMany({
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
  },

  async remove(userId: string, articleId: string) {
    const bookmark = await prisma.bookmark.findFirst({
      where: { userId, articleId }
    });

    if (!bookmark) {
      throw new AppError(404, "Bookmark not found");
    }

    await prisma.bookmark.delete({
      where: { id: bookmark.id }
    });

    return { success: true };
  }
};
