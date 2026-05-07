import { prisma } from "../config/prisma";
import { recommendationService } from "./recommendation.service";
import { AppError } from "../utils/app-error";

export const highlightService = {
  async create(userId: string, payload: {
    articleId: string;
    chunkId: string;
    text: string;
    note?: string;
    startOffset: number;
    endOffset: number;
  }) {
    const chunk = await prisma.chunk.findFirst({
      where: {
        id: payload.chunkId,
        articleId: payload.articleId
      }
    });

    if (!chunk) {
      throw new AppError(404, "Chunk not found for article");
    }

    const highlight = await prisma.highlight.create({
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
    recommendationService.scheduleRebuildUserProfile(userId);
    recommendationService.scheduleReindexArticle(payload.articleId);
    return highlight;
  },

  async list(userId: string) {
    return prisma.highlight.findMany({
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

  async review(userId: string, highlightId: string) {
    const highlight = await prisma.highlight.findFirst({
      where: { id: highlightId, userId }
    });

    if (!highlight) {
      throw new AppError(404, "Highlight not found");
    }

    return prisma.highlight.update({
      where: { id: highlightId },
      data: {
        reviewCount: highlight.reviewCount + 1,
        lastReviewedAt: new Date()
      }
    });
  }
};
