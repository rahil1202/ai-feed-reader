"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateNotificationPreferencesSchema = exports.highlightParamsSchema = exports.quoteParamsSchema = exports.updateQuoteSchema = exports.quoteSchema = exports.updateGoalsSchema = exports.weeklyReportQuerySchema = exports.dailyStatsQuerySchema = exports.endSessionSchema = exports.startSessionSchema = void 0;
const zod_1 = require("zod");
exports.startSessionSchema = zod_1.z.object({
    body: zod_1.z.object({
        source: zod_1.z.string().max(64).optional(),
        offline: zod_1.z.boolean().optional()
    })
});
exports.endSessionSchema = zod_1.z.object({
    body: zod_1.z.object({
        sessionId: zod_1.z.string().uuid(),
        durationSeconds: zod_1.z.number().int().min(0),
        cardsViewed: zod_1.z.number().int().min(0).default(0),
        cardsCompleted: zod_1.z.number().int().min(0).default(0),
        articlesFinished: zod_1.z.number().int().min(0).default(0),
        highlightsCreated: zod_1.z.number().int().min(0).default(0)
    })
});
exports.dailyStatsQuerySchema = zod_1.z.object({
    query: zod_1.z.object({
        date: zod_1.z.string().date().optional()
    })
});
exports.weeklyReportQuerySchema = zod_1.z.object({
    query: zod_1.z.object({
        week_start: zod_1.z.string().date().optional()
    })
});
exports.updateGoalsSchema = zod_1.z.object({
    body: zod_1.z.object({
        weeklyGoalMinutes: zod_1.z.number().int().min(5).max(600).optional(),
        dailyInsightGoal: zod_1.z.number().int().min(1).max(20).optional()
    })
});
exports.quoteSchema = zod_1.z.object({
    body: zod_1.z.object({
        articleId: zod_1.z.string().uuid(),
        highlightId: zod_1.z.string().uuid().optional(),
        text: zod_1.z.string().min(1),
        note: zod_1.z.string().max(500).optional(),
        topicTags: zod_1.z.array(zod_1.z.string().min(1).max(64)).optional()
    })
});
exports.updateQuoteSchema = zod_1.z.object({
    body: zod_1.z.object({
        note: zod_1.z.string().max(500).optional(),
        topicTags: zod_1.z.array(zod_1.z.string().min(1).max(64)).optional()
    }),
    params: zod_1.z.object({
        quoteId: zod_1.z.string().uuid()
    })
});
exports.quoteParamsSchema = zod_1.z.object({
    params: zod_1.z.object({
        quoteId: zod_1.z.string().uuid()
    })
});
exports.highlightParamsSchema = zod_1.z.object({
    params: zod_1.z.object({
        highlightId: zod_1.z.string().uuid()
    })
});
exports.updateNotificationPreferencesSchema = zod_1.z.object({
    body: zod_1.z.object({
        dailyReminderEnabled: zod_1.z.boolean().optional(),
        weeklyReportEnabled: zod_1.z.boolean().optional(),
        streakReminderEnabled: zod_1.z.boolean().optional(),
        preferredHour: zod_1.z.number().int().min(0).max(23).optional(),
        timezone: zod_1.z.string().min(1).max(64).optional()
    })
});
