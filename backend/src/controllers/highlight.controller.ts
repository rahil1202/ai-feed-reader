import { Request, Response } from "express";
import { highlightService } from "../services/highlight.service";

export const highlightController = {
  async create(req: Request, res: Response) {
    const highlight = await highlightService.create(req.user!.id, req.body);
    res.status(201).json(highlight);
  },

  async list(req: Request, res: Response) {
    const highlights = await highlightService.list(req.user!.id);
    res.json({ items: highlights });
  },

  async review(req: Request, res: Response) {
    const highlight = await highlightService.review(req.user!.id, req.params.highlightId as string);
    res.json(highlight);
  }
};
