import { z } from "zod";

export const signUpSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(8),
    displayName: z.string().min(2).max(80).optional()
  })
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(8)
  })
});

export const updateProfileSchema = z.object({
  body: z.object({
    displayName: z.string().min(2).max(80).optional(),
    bio: z.string().max(280).optional(),
    avatarUrl: z.string().url().optional()
  })
});

export const updateInterestsSchema = z.object({
  body: z.object({
    interests: z.array(
      z.object({
        topic: z.string().min(2).max(64),
        weight: z.number().min(0).max(10).default(1)
      })
    ).min(1)
  })
});
