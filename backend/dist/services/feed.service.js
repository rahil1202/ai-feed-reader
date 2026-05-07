"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.feedService = void 0;
const prisma_1 = require("../config/prisma");
const app_error_1 = require("../utils/app-error");
const recommendation_service_1 = require("./recommendation.service");
function encodeCursor(createdAt, id) {
    return Buffer.from(JSON.stringify({ createdAt: createdAt.toISOString(), id })).toString("base64");
}
function decodeCursor(cursor) {
    if (!cursor)
        return null;
    try {
        const parsed = JSON.parse(Buffer.from(cursor, "base64").toString("utf8"));
        if (typeof parsed?.createdAt !== "string" || typeof parsed?.id !== "string") {
            throw new Error("Invalid cursor payload");
        }
        const createdAt = new Date(parsed.createdAt);
        if (Number.isNaN(createdAt.getTime())) {
            throw new Error("Invalid cursor date");
        }
        return {
            createdAt,
            id: parsed.id
        };
    }
    catch {
        throw new app_error_1.AppError(400, "Invalid feed cursor");
    }
}
exports.feedService = {
    async getLibraryFeed({ userId, limit, cursor }) {
        const decoded = decodeCursor(cursor);
        const items = await prisma_1.prisma.savedItem.findMany({
            where: {
                userId,
                ...(decoded
                    ? {
                        OR: [
                            { createdAt: { lt: decoded.createdAt } },
                            { createdAt: decoded.createdAt, id: { lt: decoded.id } }
                        ]
                    }
                    : {})
            },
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
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            take: limit + 1
        });
        const hasMore = items.length > limit;
        const page = hasMore ? items.slice(0, limit) : items;
        const nextCursor = hasMore ? encodeCursor(page[page.length - 1].createdAt, page[page.length - 1].id) : null;
        return { items: page, nextCursor };
    },
    async getDiscoverFeed({ userId, limit, cursor }) {
        return recommendation_service_1.recommendationService.getDiscoverFeed(userId, limit, cursor);
    },
    async logEvent(userId, payload) {
        const event = await prisma_1.prisma.feedEvent.create({
            data: {
                userId,
                articleId: payload.articleId,
                chunkId: payload.chunkId,
                feedType: payload.feedType,
                eventType: payload.eventType,
                dwellMs: payload.dwellMs
            }
        });
        if (payload.feedType === "DISCOVER" && ["COMPLETE", "HIGHLIGHT", "SAVE"].includes(payload.eventType)) {
            recommendation_service_1.recommendationService.scheduleRebuildUserProfile(userId);
            recommendation_service_1.recommendationService.scheduleReindexArticle(payload.articleId);
        }
        return event;
    }
};
