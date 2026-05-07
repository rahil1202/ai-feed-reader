import { Request, Response } from "express";
import { notificationService } from "../services/notification.service";

export const notificationController = {
  async getPreferences(req: Request, res: Response) {
    const data = await notificationService.getPreferences(req.user!.id);
    res.json(data);
  },

  async updatePreferences(req: Request, res: Response) {
    const data = await notificationService.updatePreferences(req.user!.id, req.body);
    res.json(data);
  },

  async test(req: Request, res: Response) {
    const data = await notificationService.createTestEvent(req.user!.id);
    res.status(201).json(data);
  }
};
