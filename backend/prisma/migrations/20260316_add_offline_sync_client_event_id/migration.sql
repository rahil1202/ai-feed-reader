ALTER TABLE "OfflineSyncEvent"
ADD COLUMN "clientEventId" TEXT;

UPDATE "OfflineSyncEvent"
SET "clientEventId" = "id"
WHERE "clientEventId" IS NULL;

ALTER TABLE "OfflineSyncEvent"
ALTER COLUMN "clientEventId" SET NOT NULL;

CREATE UNIQUE INDEX "OfflineSyncEvent_userId_clientEventId_key"
ON "OfflineSyncEvent"("userId", "clientEventId");
