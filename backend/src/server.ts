import { createApp } from "./app/app";
import { env } from "./config/env";
import { ingestionWorkerService } from "./services/ingestion-worker.service";

const app = createApp();

const server = app.listen(env.PORT, () => {
  ingestionWorkerService.start();
  console.log(`DeepScroll backend listening on port ${env.PORT}`);
});

function shutdown() {
  ingestionWorkerService.stop();
  server.close(() => {
    process.exit(0);
  });

  setTimeout(() => {
    process.exit(1);
  }, 10000).unref();
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
