import { prisma } from "../config/prisma";
import { contentService } from "./content.service";

let intervalHandle: NodeJS.Timeout | null = null;
let processing = false;

async function tick() {
  if (processing) return;
  processing = true;

  try {
    const jobs = await prisma.ingestionJob.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "asc" },
      take: 5
    });

    for (const job of jobs) {
      try {
        await contentService.processIngestionJob(job.id);
      } catch {
        // Jobs are marked failed inside the service.
      }
    }
  } finally {
    processing = false;
  }
}

export const ingestionWorkerService = {
  start() {
    if (intervalHandle) return;
    intervalHandle = setInterval(() => {
      void tick();
    }, 3000);
    void tick();
  },

  stop() {
    if (!intervalHandle) return;
    clearInterval(intervalHandle);
    intervalHandle = null;
  }
};
