import { Request, Response } from "express";
import { prisma } from "../config/prisma";
import { AppError } from "../utils/app-error";
import { recommendationService } from "../services/recommendation.service";

export const recommendationController = {
  async rebuildProfile(req: Request, res: Response) {
    const data = await recommendationService.rebuildUserProfile(req.user!.id);
    res.json(data);
  },

  async reindexArticle(req: Request, res: Response) {
    const articleId = req.params.articleId as string;
    const allowed = await prisma.article.findFirst({
      where: {
        id: articleId,
        OR: [
          { isDiscoverable: true },
          { savedItems: { some: { userId: req.user!.id } } }
        ]
      },
      select: { id: true }
    });

    if (!allowed) {
      throw new AppError(404, "Article not found");
    }

    const data = await recommendationService.reindexArticle(articleId);
    res.json(data);
  }
};
