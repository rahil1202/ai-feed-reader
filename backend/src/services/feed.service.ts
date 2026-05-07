import { prisma } from "../config/prisma";
import { AppError } from "../utils/app-error";
import { recommendationService } from "./recommendation.service";

type FeedParams = {
  userId: string;
  limit: number;
  cursor?: string;
};

function encodeCursor(createdAt: Date, id: string) {
  return Buffer.from(JSON.stringify({ createdAt: createdAt.toISOString(), id })).toString("base64");
}

function decodeCursor(cursor?: string): { createdAt: Date; id: string } | null {
  if (!cursor) return null;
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
  } catch {
    throw new AppError(400, "Invalid feed cursor");
  }
}

export const feedService = {
  async getLibraryFeed({ userId, limit, cursor }: FeedParams) {
    const decoded = decodeCursor(cursor);
    const items = await prisma.savedItem.findMany({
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

  async getDiscoverFeed({ userId, limit, cursor }: FeedParams) {
    return recommendationService.getDiscoverFeed(userId, limit, cursor);
  },

  async logEvent(
    userId: string,
    payload: {
      articleId: string;
      chunkId?: string;
      feedType: "LIBRARY" | "DISCOVER";
      eventType: "IMPRESSION" | "VIEW" | "COMPLETE" | "HIGHLIGHT" | "SAVE";
      dwellMs?: number;
    }
  ) {
    const event = await prisma.feedEvent.create({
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
      recommendationService.scheduleRebuildUserProfile(userId);
      recommendationService.scheduleReindexArticle(payload.articleId);
    }
    return event;
  }
};
