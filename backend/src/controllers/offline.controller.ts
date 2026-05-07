import { Request, Response } from "express";
import { offlineService } from "../services/offline.service";

export const offlineController = {
  async getBundle(req: Request, res: Response) {
    const data = await offlineService.getBundle(req.user!.id);
    res.json(data);
  },

  async sync(req: Request, res: Response) {
    const data = await offlineService.sync(req.user!.id, req.body.events);
    res.json(data);
  }
};
