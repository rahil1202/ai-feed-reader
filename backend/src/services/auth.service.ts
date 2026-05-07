import { prisma } from "../config/prisma";
import { supabaseAnon } from "../config/supabase";
import { AppError } from "../utils/app-error";

export const authService = {
  async signUp(email: string, password: string, displayName?: string) {
    const { data, error } = await supabaseAnon.auth.signUp({
      email,
      password,
      options: {
        data: {
          display_name: displayName
        }
      }
    });

    if (error || !data.user) {
      throw new AppError(400, error?.message ?? "Unable to sign up");
    }

    await prisma.user.upsert({
      where: { supabaseAuthId: data.user.id },
      update: { email, displayName: displayName ?? null },
      create: { supabaseAuthId: data.user.id, email, displayName: displayName ?? null }
    });

    return data;
  },

  async login(email: string, password: string) {
    const { data, error } = await supabaseAnon.auth.signInWithPassword({ email, password });
    if (error) {
      throw new AppError(401, error.message);
    }

    return data;
  }
};
