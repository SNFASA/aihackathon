CREATE TYPE "InspectionStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED');
CREATE TYPE "FindingCategory" AS ENUM ('LICENSE', 'HYGIENE', 'SIGNBOARD', 'OTHER');
CREATE TYPE "FindingStatus" AS ENUM ('DRAFT', 'CONFIRMED');

CREATE TABLE "Inspection" (
    "id" TEXT NOT NULL,
    "shopName" TEXT NOT NULL,
    "shopReference" TEXT,
    "location" TEXT,
    "visitAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "InspectionStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "Inspection_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Finding" (
    "id" TEXT NOT NULL,
    "inspectionId" TEXT NOT NULL,
    "category" "FindingCategory" NOT NULL DEFAULT 'OTHER',
    "rawTranscript" TEXT,
    "draftText" TEXT NOT NULL,
    "confirmedText" TEXT,
    "status" "FindingStatus" NOT NULL DEFAULT 'DRAFT',
    "capturedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "confirmedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "Finding_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Evidence" (
    "id" TEXT NOT NULL,
    "inspectionId" TEXT NOT NULL,
    "findingId" TEXT,
    "objectKey" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "byteSize" INTEGER NOT NULL,
    "checksum" TEXT,
    "capturedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uploadedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Evidence_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AuditEvent" (
    "id" TEXT NOT NULL,
    "actorId" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "details" JSONB,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AuditEvent_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Evidence_objectKey_key" ON "Evidence"("objectKey");
CREATE INDEX "Inspection_visitAt_idx" ON "Inspection"("visitAt");
CREATE INDEX "Finding_inspectionId_capturedAt_idx" ON "Finding"("inspectionId", "capturedAt");
CREATE INDEX "Evidence_inspectionId_capturedAt_idx" ON "Evidence"("inspectionId", "capturedAt");
CREATE INDEX "Evidence_findingId_idx" ON "Evidence"("findingId");
CREATE INDEX "AuditEvent_entityType_entityId_createdAt_idx" ON "AuditEvent"("entityType", "entityId", "createdAt");

ALTER TABLE "Finding"
  ADD CONSTRAINT "Finding_inspectionId_fkey"
  FOREIGN KEY ("inspectionId") REFERENCES "Inspection"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Evidence"
  ADD CONSTRAINT "Evidence_inspectionId_fkey"
  FOREIGN KEY ("inspectionId") REFERENCES "Inspection"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Evidence"
  ADD CONSTRAINT "Evidence_findingId_fkey"
  FOREIGN KEY ("findingId") REFERENCES "Finding"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

