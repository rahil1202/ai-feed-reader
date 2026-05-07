import { Request, Response } from "express";
import { engagementService } from "../services/engagement.service";

export const engagementController = {
  async getProfile(req: Request, res: Response) {
    const data = await engagementService.getProfile(req.user!.id);
    res.json(data);
  },

  async getDaily(req: Request, res: Response) {
    const data = await engagementService.getDaily(req.user!.id, req.query.date as string | undefined);
    res.json(data);
  },

  async startSession(req: Request, res: Response) {
    const data = await engagementService.startSession(req.user!.id, req.body);
    res.status(201).json(data);
  },

  async endSession(req: Request, res: Response) {
    const data = await engagementService.endSession(req.user!.id, req.body);
    res.json(data);
  },

  async checkStreak(req: Request, res: Response) {
    const data = await engagementService.checkStreak(req.user!.id);
    res.json(data);
  },

  async getGoals(req: Request, res: Response) {
    const data = await engagementService.getGoals(req.user!.id);
    res.json({ items: data });
  },

  async updateGoals(req: Request, res: Response) {
    const data = await engagementService.updateGoals(req.user!.id, req.body);
    res.json({ items: data });
  },

  async getWeeklyReport(req: Request, res: Response) {
    const data = await engagementService.getWeeklyReport(req.user!.id, req.query.week_start as string | undefined);
    res.json(data);
  }
};
