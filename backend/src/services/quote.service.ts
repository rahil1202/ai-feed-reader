import { prisma } from "../config/prisma";
import { AppError } from "../utils/app-error";

export const quoteService = {
  async create(userId: string, payload: { articleId: string; highlightId?: string; text: string; note?: string; topicTags?: string[] }) {
    if (payload.highlightId) {
      const highlight = await prisma.highlight.findFirst({
        where: { id: payload.highlightId, userId, articleId: payload.articleId }
      });
      if (!highlight) {
        throw new AppError(404, "Highlight not found");
      }
    }

    return prisma.$transaction(async (tx) => {
      const quote = await tx.savedQuote.create({
        data: {
          userId,
          articleId: payload.articleId,
          highlightId: payload.highlightId,
          text: payload.text,
          note: payload.note,
          topicTagsJson: payload.topicTags ?? []
        }
      });

      if (payload.highlightId) {
        await tx.highlight.update({
          where: { id: payload.highlightId },
          data: { savedToQuotes: true }
        });
      }

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const stat = await tx.dailyReadingStat.upsert({
        where: { userId_date: { userId, date: today } },
        update: {},
        create: { userId, date: today }
      });

      await tx.dailyReadingStat.update({
        where: { id: stat.id },
        data: {
          quotesSaved: stat.quotesSaved + 1,
          knowledgeDelta: stat.knowledgeDelta + 4
        }
      });

      await tx.userEngagementProfile.upsert({
        where: { userId },
        update: { knowledgeScore: { increment: 4 }, mascotXp: { increment: 3 } },
        create: { userId, knowledgeScore: 4, mascotXp: 3 }
      });

      return quote;
    });
  },

  async list(userId: string) {
    return prisma.savedQuote.findMany({
      where: { userId },
      include: {
        article: {
          select: { id: true, title: true }
        },
        highlight: {
          select: { id: true, text: true }
        }
      },
      orderBy: { createdAt: "desc" }
    });
  },

  async update(userId: string, quoteId: string, payload: { note?: string; topicTags?: string[] }) {
    const quote = await prisma.savedQuote.findFirst({ where: { id: quoteId, userId } });
    if (!quote) {
      throw new AppError(404, "Quote not found");
    }

    return prisma.savedQuote.update({
      where: { id: quoteId },
      data: {
        note: payload.note,
        topicTagsJson: payload.topicTags
      }
    });
  },

  async remove(userId: string, quoteId: string) {
    const quote = await prisma.savedQuote.findFirst({ where: { id: quoteId, userId } });
    if (!quote) {
      throw new AppError(404, "Quote not found");
    }

    await prisma.savedQuote.delete({ where: { id: quoteId } });
    return { success: true };
  }
};
