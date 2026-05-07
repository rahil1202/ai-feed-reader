import { z } from "zod";

export const startSessionSchema = z.object({
  body: z.object({
    source: z.string().max(64).optional(),
    offline: z.boolean().optional()
  })
});

export const endSessionSchema = z.object({
  body: z.object({
    sessionId: z.string().uuid(),
    durationSeconds: z.number().int().min(0),
    cardsViewed: z.number().int().min(0).default(0),
    cardsCompleted: z.number().int().min(0).default(0),
    articlesFinished: z.number().int().min(0).default(0),
    highlightsCreated: z.number().int().min(0).default(0)
  })
});

export const dailyStatsQuerySchema = z.object({
  query: z.object({
    date: z.string().date().optional()
  })
});

export const weeklyReportQuerySchema = z.object({
  query: z.object({
    week_start: z.string().date().optional()
  })
});

export const updateGoalsSchema = z.object({
  body: z.object({
    weeklyGoalMinutes: z.number().int().min(5).max(600).optional(),
    dailyInsightGoal: z.number().int().min(1).max(20).optional()
  })
});

export const quoteSchema = z.object({
  body: z.object({
    articleId: z.string().uuid(),
    highlightId: z.string().uuid().optional(),
    text: z.string().min(1),
    note: z.string().max(500).optional(),
    topicTags: z.array(z.string().min(1).max(64)).optional()
  })
});

export const updateQuoteSchema = z.object({
  body: z.object({
    note: z.string().max(500).optional(),
    topicTags: z.array(z.string().min(1).max(64)).optional()
  }),
  params: z.object({
    quoteId: z.string().uuid()
  })
});

export const quoteParamsSchema = z.object({
  params: z.object({
    quoteId: z.string().uuid()
  })
});

export const highlightParamsSchema = z.object({
  params: z.object({
    highlightId: z.string().uuid()
  })
});

export const updateNotificationPreferencesSchema = z.object({
  body: z.object({
    dailyReminderEnabled: z.boolean().optional(),
    weeklyReportEnabled: z.boolean().optional(),
    streakReminderEnabled: z.boolean().optional(),
    preferredHour: z.number().int().min(0).max(23).optional(),
    timezone: z.string().min(1).max(64).optional()
  })
});
