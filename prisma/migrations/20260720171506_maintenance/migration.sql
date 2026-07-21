-- CreateTable
CREATE TABLE "Counter" (
    "key" TEXT NOT NULL PRIMARY KEY,
    "value" INTEGER NOT NULL DEFAULT 0
);

-- CreateTable
CREATE TABLE "MaintenanceRequest" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "ticketNumber" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'google_forms',
    "externalSubmissionId" TEXT,
    "ownerId" TEXT,
    "reporterName" TEXT NOT NULL,
    "reporterPhoneRaw" TEXT NOT NULL,
    "reporterPhoneNormalized" TEXT,
    "buildingId" TEXT,
    "unitId" TEXT,
    "tenantId" TEXT,
    "leaseId" TEXT,
    "submittedBuildingValue" TEXT NOT NULL,
    "submittedUnitValue" TEXT NOT NULL,
    "issueType" TEXT NOT NULL,
    "issueTypeOriginal" TEXT NOT NULL,
    "issueDescription" TEXT,
    "preferredVisitTime" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'new',
    "priority" TEXT NOT NULL DEFAULT 'normal',
    "linkingStatus" TEXT NOT NULL DEFAULT 'unlinked',
    "linkingNotes" TEXT,
    "photoUrls" TEXT NOT NULL DEFAULT '[]',
    "primaryPhotoUrl" TEXT,
    "assigneeName" TEXT,
    "appointmentAt" DATETIME,
    "costBaisa" INTEGER,
    "costResponsibility" TEXT,
    "internalNotes" TEXT,
    "resolutionNotes" TEXT,
    "submittedAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "completedAt" DATETIME,
    "closedAt" DATETIME,
    "rawSubmissionPayload" TEXT,
    "createdByUserId" TEXT,
    CONSTRAINT "MaintenanceRequest_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "OwnerProfile" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "MaintenanceRequest_buildingId_fkey" FOREIGN KEY ("buildingId") REFERENCES "Building" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "MaintenanceRequest_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "Unit" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "MaintenanceRequest_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "MaintenanceRequest_leaseId_fkey" FOREIGN KEY ("leaseId") REFERENCES "Lease" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MaintenanceActivity" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "requestId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "params" TEXT NOT NULL DEFAULT '{}',
    "actorUserId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MaintenanceActivity_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "MaintenanceRequest" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "MaintenanceRequest_ticketNumber_key" ON "MaintenanceRequest"("ticketNumber");

-- CreateIndex
CREATE UNIQUE INDEX "MaintenanceRequest_externalSubmissionId_key" ON "MaintenanceRequest"("externalSubmissionId");

-- CreateIndex
CREATE INDEX "MaintenanceRequest_ownerId_status_idx" ON "MaintenanceRequest"("ownerId", "status");

-- CreateIndex
CREATE INDEX "MaintenanceRequest_ownerId_linkingStatus_idx" ON "MaintenanceRequest"("ownerId", "linkingStatus");

-- CreateIndex
CREATE INDEX "MaintenanceRequest_ownerId_submittedAt_idx" ON "MaintenanceRequest"("ownerId", "submittedAt");

-- CreateIndex
CREATE INDEX "MaintenanceRequest_buildingId_idx" ON "MaintenanceRequest"("buildingId");

-- CreateIndex
CREATE INDEX "MaintenanceRequest_unitId_idx" ON "MaintenanceRequest"("unitId");

-- CreateIndex
CREATE INDEX "MaintenanceRequest_tenantId_idx" ON "MaintenanceRequest"("tenantId");

-- CreateIndex
CREATE INDEX "MaintenanceRequest_submittedAt_idx" ON "MaintenanceRequest"("submittedAt");

-- CreateIndex
CREATE INDEX "MaintenanceRequest_assigneeName_idx" ON "MaintenanceRequest"("assigneeName");

-- CreateIndex
CREATE INDEX "MaintenanceActivity_requestId_createdAt_idx" ON "MaintenanceActivity"("requestId", "createdAt");
