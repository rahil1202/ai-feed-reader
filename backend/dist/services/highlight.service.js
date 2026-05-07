"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.highlightService = void 0;
const prisma_1 = require("../config/prisma");
const recommendation_service_1 = require("./recommendation.service");
const app_error_1 = require("../utils/app-error");
exports.highlightService = {
    async create(userId, payload) {
        const chunk = await prisma_1.prisma.chunk.findFirst({
            where: {
                id: payload.chunkId,
                articleId: payload.articleId
            }
        });
        if (!chunk) {
            throw new app_error_1.AppError(404, "Chunk not found for article");
        }
        const highlight = await prisma_1.prisma.highlight.create({
            data: {
                userId,
                articleId: payload.articleId,
                chunkId: payload.chunkId,
                text: payload.text,
                note: payload.note,
                startOffset: payload.startOffset,
                endOffset: payload.endOffset
            }
        });
        recommendation_service_1.recommendationService.scheduleRebuildUserProfile(userId);
        recommendation_service_1.recommendationService.scheduleReindexArticle(payload.articleId);
        return highlight;
    },
    async list(userId) {
        return prisma_1.prisma.highlight.findMany({
            where: { userId },
            include: {
                article: {
                    select: { id: true, title: true }
                },
                chunk: {
                    select: { id: true, sequence: true }
                }
            },
            orderBy: { createdAt: "desc" }
        });
    },
    async review(userId, highlightId) {
        const highlight = await prisma_1.prisma.highlight.findFirst({
            where: { id: highlightId, userId }
        });
        if (!highlight) {
            throw new app_error_1.AppError(404, "Highlight not found");
        }
        return prisma_1.prisma.highlight.update({
            where: { id: highlightId },
            data: {
                reviewCount: highlight.reviewCount + 1,
                lastReviewedAt: new Date()
            }
        });
    }
};
