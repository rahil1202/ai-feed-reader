import { Request, Response } from "express";
import { quoteService } from "../services/quote.service";

export const quoteController = {
  async create(req: Request, res: Response) {
    const data = await quoteService.create(req.user!.id, req.body);
    res.status(201).json(data);
  },

  async list(req: Request, res: Response) {
    const data = await quoteService.list(req.user!.id);
    res.json({ items: data });
  },

  async update(req: Request, res: Response) {
    const data = await quoteService.update(req.user!.id, req.params.quoteId as string, req.body);
    res.json(data);
  },

  async remove(req: Request, res: Response) {
    const data = await quoteService.remove(req.user!.id, req.params.quoteId as string);
    res.json(data);
  }
};
