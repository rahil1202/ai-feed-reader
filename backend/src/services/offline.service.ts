import { prisma } from "../config/prisma";
import { AppError } from "../utils/app-error";
import { bookmarkService } from "./bookmark.service";
import { highlightService } from "./highlight.service";
import { quoteService } from "./quote.service";

type OfflineEventPayload =
  | {
      type: "highlight.create";
      clientEventId: string;
      clientCreatedAt: string;
      payload: {
        articleId: string;
        chunkId: string;
        text: string;
        note?: string;
        startOffset: number;
        endOffset: number;
      };
    }
  | {
      type: "quote.create";
      clientEventId: string;
      clientCreatedAt: string;
      payload: {
        articleId: string;
        highlightId?: string;
        text: string;
        note?: string;
        topicTags?: string[];
      };
    }
  | {
      type: "bookmark.create";
      clientEventId: string;
      clientCreatedAt: string;
      payload: {
        articleId: string;
      };
    }
  | {
      type: "bookmark.remove";
      clientEventId: string;
      clientCreatedAt: string;
      payload: {
        articleId: string;
      };
    };

export const offlineService = {
  async getBundle(userId: string) {
    const [savedItems, bookmarks, highlights, quotes] = await Promise.all([
      prisma.savedItem.findMany({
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
      prisma.bookmark.findMany({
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
      prisma.highlight.findMany({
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
      prisma.savedQuote.findMany({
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

  async sync(userId: string, events: OfflineEventPayload[]) {
    const results: Array<{ clientEventId: string; status: "processed" | "duplicate" | "failed"; message?: string }> = [];

    for (const event of events) {
      const existing = await prisma.offlineSyncEvent.findUnique({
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

      const syncEvent =
        existing ??
        (await prisma.offlineSyncEvent.create({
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
        await prisma.offlineSyncEvent.update({
          where: { id: syncEvent.id },
          data: { syncedAt: new Date() }
        });
        results.push({ clientEventId: event.clientEventId, status: "processed" });
      } catch (error) {
        results.push({
          clientEventId: event.clientEventId,
          status: "failed",
          message: error instanceof Error ? error.message : "Sync failed"
        });
      }
    }

    return { results };
  },

  async processEvent(userId: string, event: OfflineEventPayload) {
    switch (event.type) {
      case "highlight.create":
        return highlightService.create(userId, event.payload);
      case "quote.create":
        return quoteService.create(userId, event.payload);
      case "bookmark.create":
        return bookmarkService.create(userId, event.payload.articleId);
      case "bookmark.remove":
        try {
          return await bookmarkService.remove(userId, event.payload.articleId);
        } catch (error) {
          if (error instanceof AppError && error.statusCode === 404) {
            return { success: true };
          }
          throw error;
        }
      default:
        throw new AppError(400, "Unsupported offline event type");
    }
  }
};
