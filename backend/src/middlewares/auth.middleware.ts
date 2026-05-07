import { NextFunction, Request, Response } from "express";
import { prisma } from "../config/prisma";
import { supabaseAdmin } from "../config/supabase";
import { AppError } from "../utils/app-error";

export async function authMiddleware(req: Request, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    throw new AppError(401, "Missing bearer token");
  }

  const token = authHeader.replace("Bearer ", "").trim();
  const { data, error } = await supabaseAdmin.auth.getUser(token);

  if (error || !data.user) {
    throw new AppError(401, "Invalid access token");
  }

  const appUser = await prisma.user.upsert({
    where: { supabaseAuthId: data.user.id },
    update: {
      email: data.user.email ?? "",
      displayName: data.user.user_metadata?.display_name ?? data.user.user_metadata?.name ?? null,
      avatarUrl: data.user.user_metadata?.avatar_url ?? null
    },
    create: {
      supabaseAuthId: data.user.id,
      email: data.user.email ?? "",
      displayName: data.user.user_metadata?.display_name ?? data.user.user_metadata?.name ?? null,
      avatarUrl: data.user.user_metadata?.avatar_url ?? null
    }
  });

  req.user = {
    id: appUser.id,
    email: appUser.email,
    supabaseAuthId: appUser.supabaseAuthId
  };

  next();
}
