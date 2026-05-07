import { Request, Response } from "express";
import { authService } from "../services/auth.service";

export const authController = {
  async signUp(req: Request, res: Response) {
    const { email, password, displayName } = req.body;
    const data = await authService.signUp(email, password, displayName);
    res.status(201).json(data);
  },

  async login(req: Request, res: Response) {
    const { email, password } = req.body;
    const data = await authService.login(email, password);
    res.json(data);
  }
};
