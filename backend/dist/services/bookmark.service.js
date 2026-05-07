"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bookmarkService = void 0;
const prisma_1 = require("../config/prisma");
const app_error_1 = require("../utils/app-error");
exports.bookmarkService = {
    async create(userId, articleId) {
        const article = await prisma_1.prisma.article.findFirst({
            where: {
                id: articleId,
                OR: [{ isDiscoverable: true }, { savedItems: { some: { userId } } }]
            }
        });
        if (!article) {
            throw new app_error_1.AppError(404, "Article not found");
        }
        return prisma_1.prisma.bookmark.upsert({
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
    async list(userId) {
        return prisma_1.prisma.bookmark.findMany({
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
    async remove(userId, articleId) {
        const bookmark = await prisma_1.prisma.bookmark.findFirst({
            where: { userId, articleId }
        });
        if (!bookmark) {
            throw new app_error_1.AppError(404, "Bookmark not found");
        }
        await prisma_1.prisma.bookmark.delete({
            where: { id: bookmark.id }
        });
        return { success: true };
    }
};
