"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ingestionWorkerService = void 0;
const prisma_1 = require("../config/prisma");
const content_service_1 = require("./content.service");
let intervalHandle = null;
let processing = false;
async function tick() {
    if (processing)
        return;
    processing = true;
    try {
        const jobs = await prisma_1.prisma.ingestionJob.findMany({
            where: { status: "PENDING" },
            orderBy: { createdAt: "asc" },
            take: 5
        });
        for (const job of jobs) {
            try {
                await content_service_1.contentService.processIngestionJob(job.id);
            }
            catch {
                // Jobs are marked failed inside the service.
            }
        }
    }
    finally {
        processing = false;
    }
}
exports.ingestionWorkerService = {
    start() {
        if (intervalHandle)
            return;
        intervalHandle = setInterval(() => {
            void tick();
        }, 3000);
        void tick();
    },
    stop() {
        if (!intervalHandle)
            return;
        clearInterval(intervalHandle);
        intervalHandle = null;
    }
};
