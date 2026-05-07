"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApp = createApp;
require("express-async-errors");
const cors_1 = __importDefault(require("cors"));
const express_1 = __importDefault(require("express"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const env_1 = require("../config/env");
const routes_1 = require("./routes");
const error_middleware_1 = require("../middlewares/error.middleware");
const not_found_middleware_1 = require("../middlewares/not-found.middleware");
function createApp() {
    const app = (0, express_1.default)();
    const allowedOrigins = env_1.env.CORS_ORIGINS?.split(",").map((item) => item.trim()).filter(Boolean) ?? [];
    app.set("trust proxy", 1);
    app.disable("x-powered-by");
    app.use((0, helmet_1.default)());
    app.use((0, cors_1.default)({
        origin(origin, callback) {
            if (!origin) {
                callback(null, true);
                return;
            }
            if (allowedOrigins.includes(origin)) {
                callback(null, true);
                return;
            }
            if (env_1.env.NODE_ENV !== "production" && allowedOrigins.length === 0) {
                callback(null, true);
                return;
            }
            callback(new Error("Origin not allowed"));
        }
    }));
    app.use(express_1.default.json({ limit: "2mb" }));
    app.use(express_1.default.urlencoded({ extended: true, limit: "100kb", parameterLimit: 50 }));
    app.use((0, morgan_1.default)("dev"));
    app.use("/api", routes_1.router);
    app.use(not_found_middleware_1.notFoundMiddleware);
    app.use(error_middleware_1.errorMiddleware);
    return app;
}
