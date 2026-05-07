import { Request, Response } from "express";
import { mascotService } from "../services/mascot.service";

export const mascotController = {
  async getProgress(req: Request, res: Response) {
    const data = await mascotService.getProgress(req.user!.id);
    res.json(data);
  }
};
