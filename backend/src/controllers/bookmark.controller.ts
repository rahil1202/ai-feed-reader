import { Request, Response } from "express";
import { bookmarkService } from "../services/bookmark.service";

export const bookmarkController = {
  async create(req: Request, res: Response) {
    const bookmark = await bookmarkService.create(req.user!.id, req.body.articleId);
    res.status(201).json(bookmark);
  },

  async list(req: Request, res: Response) {
    const items = await bookmarkService.list(req.user!.id);
    res.json({ items });
  },

  async remove(req: Request, res: Response) {
    const result = await bookmarkService.remove(req.user!.id, req.params.articleId as string);
    res.json(result);
  }
};
