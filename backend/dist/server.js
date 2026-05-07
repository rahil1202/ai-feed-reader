"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = require("./app/app");
const env_1 = require("./config/env");
const ingestion_worker_service_1 = require("./services/ingestion-worker.service");
const app = (0, app_1.createApp)();
const server = app.listen(env_1.env.PORT, () => {
    ingestion_worker_service_1.ingestionWorkerService.start();
    console.log(`DeepScroll backend listening on port ${env_1.env.PORT}`);
});
function shutdown() {
    ingestion_worker_service_1.ingestionWorkerService.stop();
    server.close(() => {
        process.exit(0);
    });
    setTimeout(() => {
        process.exit(1);
    }, 10000).unref();
}
process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
