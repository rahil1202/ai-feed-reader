import { Request, Response } from "express";
import { feedService } from "../services/feed.service";

export const feedController = {
  async libraryFeed(req: Request, res: Response) {
    const data = await feedService.getLibraryFeed({
      userId: req.user!.id,
      limit: Number(req.query.limit ?? 10),
      cursor: req.query.cursor as string | undefined
    });
    res.json(data);
  },

  async discoverFeed(req: Request, res: Response) {
    const data = await feedService.getDiscoverFeed({
      userId: req.user!.id,
      limit: Number(req.query.limit ?? 10),
      cursor: req.query.cursor as string | undefined
    });
    res.json(data);
  },

  async logEvent(req: Request, res: Response) {
    const { articleId, chunkId, feedType, dwellMs, eventType } = req.body as {
      articleId: string;
      chunkId?: string;
      feedType: "LIBRARY" | "DISCOVER";
      dwellMs?: number;
      eventType?: "IMPRESSION" | "VIEW" | "COMPLETE" | "HIGHLIGHT" | "SAVE";
    };

    const event = await feedService.logEvent(req.user!.id, {
      articleId,
      chunkId,
      feedType,
      dwellMs,
      eventType: eventType ?? "IMPRESSION"
    });

    res.status(201).json(event);
  }
};
