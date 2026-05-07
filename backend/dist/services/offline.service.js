"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.offlineService = void 0;
const prisma_1 = require("../config/prisma");
const app_error_1 = require("../utils/app-error");
const bookmark_service_1 = require("./bookmark.service");
const highlight_service_1 = require("./highlight.service");
const quote_service_1 = require("./quote.service");
exports.offlineService = {
    async getBundle(userId) {
        const [savedItems, bookmarks, highlights, quotes] = await Promise.all([
            prisma_1.prisma.savedItem.findMany({
                where: { userId, article: { status: "READY" } },
                include: {
                    article: {
                        include: {
                            chunks: {
                                orderBy: { sequence: "asc" }
                            }
                        }
                    }
                },
                orderBy: { createdAt: "desc" },
                take: 50
            }),
            prisma_1.prisma.bookmark.findMany({
                where: { userId },
                include: {
                    article: {
                        include: {
                            chunks: {
                                orderBy: { sequence: "asc" }
                            }
                        }
                    }
                },
                orderBy: { createdAt: "desc" },
                take: 50
            }),
            prisma_1.prisma.highlight.findMany({
                where: { userId },
                include: {
                    article: {
                        select: { id: true, title: true }
                    },
                    chunk: {
                        select: { id: true, sequence: true }
                    }
                },
                orderBy: { createdAt: "desc" },
                take: 200
            }),
            prisma_1.prisma.savedQuote.findMany({
                where: { userId },
                include: {
                    article: {
                        select: { id: true, title: true }
                    },
                    highlight: {
                        select: { id: true, text: true }
                    }
                },
                orderBy: { createdAt: "desc" },
                take: 200
            })
        ]);
        return {
            downloadedAt: new Date().toISOString(),
            items: savedItems,
            bookmarks,
            highlights,
            quotes
        };
    },
    async sync(userId, events) {
        const results = [];
        for (const event of events) {
            const existing = await prisma_1.prisma.offlineSyncEvent.findUnique({
                where: {
                    userId_clientEventId: {
                        userId,
                        clientEventId: event.clientEventId
                    }
                }
            });
            if (existing?.syncedAt) {
                results.push({ clientEventId: event.clientEventId, status: "duplicate" });
                continue;
            }
            const syncEvent = existing ??
                (await prisma_1.prisma.offlineSyncEvent.create({
                    data: {
                        userId,
                        clientEventId: event.clientEventId,
                        eventType: event.type,
                        payloadJson: event.payload,
                        clientCreatedAt: new Date(event.clientCreatedAt)
                    }
                }));
            try {
                await this.processEvent(userId, event);
                await prisma_1.prisma.offlineSyncEvent.update({
                    where: { id: syncEvent.id },
                    data: { syncedAt: new Date() }
                });
                results.push({ clientEventId: event.clientEventId, status: "processed" });
            }
            catch (error) {
                results.push({
                    clientEventId: event.clientEventId,
                    status: "failed",
                    message: error instanceof Error ? error.message : "Sync failed"
                });
            }
        }
        return { results };
    },
    async processEvent(userId, event) {
        switch (event.type) {
            case "highlight.create":
                return highlight_service_1.highlightService.create(userId, event.payload);
            case "quote.create":
                return quote_service_1.quoteService.create(userId, event.payload);
            case "bookmark.create":
                return bookmark_service_1.bookmarkService.create(userId, event.payload.articleId);
            case "bookmark.remove":
                try {
                    return await bookmark_service_1.bookmarkService.remove(userId, event.payload.articleId);
                }
                catch (error) {
                    if (error instanceof app_error_1.AppError && error.statusCode === 404) {
                        return { success: true };
                    }
                    throw error;
                }
            default:
                throw new app_error_1.AppError(400, "Unsupported offline event type");
        }
    }
};
