import { Router } from "express";
import { authController } from "../controllers/auth.controller";
import { contentController, pdfUploadMiddleware } from "../controllers/content.controller";
import { bookmarkController } from "../controllers/bookmark.controller";
import { feedController } from "../controllers/feed.controller";
import { highlightController } from "../controllers/highlight.controller";
import { engagementController } from "../controllers/engagement.controller";
import { mascotController } from "../controllers/mascot.controller";
import { notificationController } from "../controllers/notification.controller";
import { offlineController } from "../controllers/offline.controller";
import { profileController } from "../controllers/profile.controller";
import { quoteController } from "../controllers/quote.controller";
import { recommendationController } from "../controllers/recommendation.controller";
import { authMiddleware } from "../middlewares/auth.middleware";
import { authRateLimiter, computeRateLimiter, contentIngestRateLimiter, uploadRateLimiter, writeRateLimiter } from "../middlewares/rate-limit.middleware";
import { validate } from "../middlewares/validate.middleware";
import { loginSchema, signUpSchema, updateInterestsSchema, updateProfileSchema } from "../validators/auth.validators";
import { bookmarkParamsSchema, createBookmarkSchema } from "../validators/bookmark.validators";
import { createSignedPdfUploadSchema, feedEventSchema, feedQuerySchema, highlightSchema, savePdfFromStorageSchema, saveTextSchema, saveUrlSchema } from "../validators/content.validators";
import {
  dailyStatsQuerySchema,
  endSessionSchema,
  highlightParamsSchema,
  quoteParamsSchema,
  quoteSchema,
  startSessionSchema,
  updateGoalsSchema,
  updateNotificationPreferencesSchema,
  updateQuoteSchema,
  weeklyReportQuerySchema
} from "../validators/engagement.validators";
import { articleParamsSchema } from "../validators/recommendation.validators";
import { offlineSyncSchema } from "../validators/offline.validators";

export const router = Router();

router.get("/health", (_req, res) => res.json({ status: "ok" }));

router.post("/auth/signup", authRateLimiter, validate(signUpSchema), authController.signUp);
router.post("/auth/login", authRateLimiter, validate(loginSchema), authController.login);

router.use(authMiddleware);

router.get("/profile", profileController.getProfile);
router.get("/library", profileController.getLibrary);
router.patch("/profile", writeRateLimiter, validate(updateProfileSchema), profileController.updateProfile);
router.put("/interests", writeRateLimiter, validate(updateInterestsSchema), profileController.replaceInterests);

router.post("/save-url", contentIngestRateLimiter, validate(saveUrlSchema), contentController.saveUrl);
router.post("/save-text", contentIngestRateLimiter, validate(saveTextSchema), contentController.saveText);
router.post("/uploads/pdf-signed-url", uploadRateLimiter, validate(createSignedPdfUploadSchema), contentController.createSignedPdfUpload);
router.post("/save-pdf-from-storage", contentIngestRateLimiter, validate(savePdfFromStorageSchema), contentController.savePdfFromStorage);
router.post("/save-pdf", uploadRateLimiter, pdfUploadMiddleware, contentController.savePdf);

router.get("/library-feed", validate(feedQuerySchema), feedController.libraryFeed);
router.get("/discover-feed", validate(feedQuerySchema), feedController.discoverFeed);
router.post("/feed-events", writeRateLimiter, validate(feedEventSchema), feedController.logEvent);

router.post("/highlight", writeRateLimiter, validate(highlightSchema), highlightController.create);
router.get("/highlights", highlightController.list);
router.get("/highlights/library", highlightController.list);
router.post("/highlights/:highlightId/reviewed", writeRateLimiter, validate(highlightParamsSchema), highlightController.review);

router.get("/engagement/profile", engagementController.getProfile);
router.get("/engagement/daily", validate(dailyStatsQuerySchema), engagementController.getDaily);
router.post("/engagement/session/start", writeRateLimiter, validate(startSessionSchema), engagementController.startSession);
router.post("/engagement/session/end", writeRateLimiter, validate(endSessionSchema), engagementController.endSession);
router.post("/engagement/streak/check", engagementController.checkStreak);
router.get("/engagement/goals", engagementController.getGoals);
router.patch("/engagement/goals", writeRateLimiter, validate(updateGoalsSchema), engagementController.updateGoals);
router.get("/engagement/weekly-report", validate(weeklyReportQuerySchema), engagementController.getWeeklyReport);

router.post("/quotes", writeRateLimiter, validate(quoteSchema), quoteController.create);
router.get("/quotes", quoteController.list);
router.patch("/quotes/:quoteId", writeRateLimiter, validate(updateQuoteSchema), quoteController.update);
router.delete("/quotes/:quoteId", writeRateLimiter, validate(quoteParamsSchema), quoteController.remove);

router.get("/mascot/progression", mascotController.getProgress);
router.get("/mascot", mascotController.getProgress);

router.get("/notifications/preferences", notificationController.getPreferences);
router.patch(
  "/notifications/preferences",
  writeRateLimiter,
  validate(updateNotificationPreferencesSchema),
  notificationController.updatePreferences
);
router.post("/notifications/test", writeRateLimiter, notificationController.test);
router.get("/offline/feed-bundle", offlineController.getBundle);
router.post("/offline/sync", writeRateLimiter, validate(offlineSyncSchema), offlineController.sync);

router.post("/recommendations/rebuild-profile", computeRateLimiter, recommendationController.rebuildProfile);
router.post(
  "/recommendations/articles/:articleId/reindex",
  computeRateLimiter,
  validate(articleParamsSchema),
  recommendationController.reindexArticle
);

router.get("/bookmarks", bookmarkController.list);
router.post("/bookmarks", writeRateLimiter, validate(createBookmarkSchema), bookmarkController.create);
router.delete("/bookmarks/:articleId", writeRateLimiter, validate(bookmarkParamsSchema), bookmarkController.remove);
