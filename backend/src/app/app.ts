import "express-async-errors";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "../config/env";
import { router } from "./routes";
import { errorMiddleware } from "../middlewares/error.middleware";
import { notFoundMiddleware } from "../middlewares/not-found.middleware";

export function createApp() {
  const app = express();
  const allowedOrigins = env.CORS_ORIGINS?.split(",").map((item) => item.trim()).filter(Boolean) ?? [];

  app.set("trust proxy", 1);
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) {
          callback(null, true);
          return;
        }
        if (allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        if (env.NODE_ENV !== "production" && allowedOrigins.length === 0) {
          callback(null, true);
          return;
        }
        callback(new Error("Origin not allowed"));
      }
    })
  );
  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ extended: true, limit: "100kb", parameterLimit: 50 }));
  app.use(morgan("dev"));

  app.use("/api", router);
  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  return app;
}
