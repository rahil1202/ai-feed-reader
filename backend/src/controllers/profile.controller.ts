import { Request, Response } from "express";
import { profileService } from "../services/profile.service";

export const profileController = {
  async getProfile(req: Request, res: Response) {
    const profile = await profileService.getProfile(req.user!.id);
    res.json(profile);
  },

  async updateProfile(req: Request, res: Response) {
    const profile = await profileService.updateProfile(req.user!.id, req.body);
    res.json(profile);
  },

  async replaceInterests(req: Request, res: Response) {
    const interests = await profileService.replaceInterests(req.user!.id, req.body.interests);
    res.json({ interests });
  },

  async getLibrary(req: Request, res: Response) {
    const library = await profileService.getLibrary(req.user!.id);
    res.json({ items: library });
  }
};
