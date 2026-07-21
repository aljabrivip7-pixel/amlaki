/*
  Warnings:

  - You are about to drop the column `appointmentAt` on the `MaintenanceRequest` table. All the data in the column will be lost.
  - You are about to drop the column `assigneeName` on the `MaintenanceRequest` table. All the data in the column will be lost.
  - You are about to drop the column `closedAt` on the `MaintenanceRequest` table. All the data in the column will be lost.
  - You are about to drop the column `costResponsibility` on the `MaintenanceRequest` table. All the data in the column will be lost.
  - You are about to drop the column `createdByUserId` on the `MaintenanceRequest` table. All the data in the column will be lost.
  - You are about to drop the column `externalSubmissionId` on the `MaintenanceRequest` table. All the data in the column will be lost.
  - You are about to drop the column `internalNotes` on the `MaintenanceRequest` table. All the data in the column will be lost.
  - You are about to drop the column `issueTypeOriginal` on the `MaintenanceRequest` table. All the data in the column will be lost.
  - You are about to drop the column `linkingNotes` on the `MaintenanceRequest` table. All the data in the column will be lost.
  - You are about to drop the column `linkingStatus` on the `MaintenanceRequest` table. All the data in the column will be lost.
  - You are about to drop the column `priority` on the `MaintenanceRequest` table. All the data in the column will be lost.
  - You are about to drop the column `rawSubmissionPayload` on the `MaintenanceRequest` table. All the data in the column will be lost.
  - You are about to drop the column `resolutionNotes` on the `MaintenanceRequest` table. All the data in the column will be lost.
  - You are about to drop the column `submittedBuildingValue` on the `MaintenanceRequest` table. All the data in the column will be lost.
  - You are about to drop the column `submittedUnitValue` on the `MaintenanceRequest` table. All the data in the column will be lost.
  - Made the column `ownerId` on table `MaintenanceRequest` required. This step will fail if there are existing NULL values in that column.
  - The required column `slug` was added to the `OwnerProfile` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_MaintenanceRequest" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "ticketNumber" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'public',
    "ownerId" TEXT NOT NULL,
    "reporterName" TEXT NOT NULL,
    "reporterPhoneRaw" TEXT NOT NULL,
    "reporterPhoneNormalized" TEXT,
    "buildingId" TEXT,
    "unitId" TEXT,
    "tenantId" TEXT,
    "leaseId" TEXT,
    "issueType" TEXT NOT NULL,
    "issueDescription" TEXT,
    "preferredVisitTime" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'new',
    "photoUrls" TEXT NOT NULL DEFAULT '[]',
    "primaryPhotoUrl" TEXT,
    "costBaisa" INTEGER,
    "costNotes" TEXT,
    "submittedAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "scheduledAt" DATETIME,
    "startedAt" DATETIME,
    "completedAt" DATETIME,
    "cancelledAt" DATETIME,
    CONSTRAINT "MaintenanceRequest_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "OwnerProfile" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "MaintenanceRequest_buildingId_fkey" FOREIGN KEY ("buildingId") REFERENCES "Building" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "MaintenanceRequest_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "Unit" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "MaintenanceRequest_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "MaintenanceRequest_leaseId_fkey" FOREIGN KEY ("leaseId") REFERENCES "Lease" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_MaintenanceRequest" ("buildingId", "completedAt", "costBaisa", "createdAt", "id", "issueDescription", "issueType", "leaseId", "ownerId", "photoUrls", "preferredVisitTime", "primaryPhotoUrl", "reporterName", "reporterPhoneNormalized", "reporterPhoneRaw", "source", "status", "submittedAt", "tenantId", "ticketNumber", "unitId", "updatedAt") SELECT "buildingId", "completedAt", "costBaisa", "createdAt", "id", "issueDescription", "issueType", "leaseId", "ownerId", "photoUrls", "preferredVisitTime", "primaryPhotoUrl", "reporterName", "reporterPhoneNormalized", "reporterPhoneRaw", "source", "status", "submittedAt", "tenantId", "ticketNumber", "unitId", "updatedAt" FROM "MaintenanceRequest";
DROP TABLE "MaintenanceRequest";
ALTER TABLE "new_MaintenanceRequest" RENAME TO "MaintenanceRequest";
CREATE UNIQUE INDEX "MaintenanceRequest_ticketNumber_key" ON "MaintenanceRequest"("ticketNumber");
CREATE INDEX "MaintenanceRequest_ownerId_status_idx" ON "MaintenanceRequest"("ownerId", "status");
CREATE INDEX "MaintenanceRequest_ownerId_submittedAt_idx" ON "MaintenanceRequest"("ownerId", "submittedAt");
CREATE INDEX "MaintenanceRequest_buildingId_idx" ON "MaintenanceRequest"("buildingId");
CREATE INDEX "MaintenanceRequest_unitId_idx" ON "MaintenanceRequest"("unitId");
CREATE INDEX "MaintenanceRequest_tenantId_idx" ON "MaintenanceRequest"("tenantId");
CREATE INDEX "MaintenanceRequest_submittedAt_idx" ON "MaintenanceRequest"("submittedAt");
CREATE TABLE "new_OwnerProfile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OwnerProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_OwnerProfile" ("createdAt", "id", "userId", "slug") SELECT "createdAt", "id", "userId", lower(hex(randomblob(12))) FROM "OwnerProfile";
DROP TABLE "OwnerProfile";
ALTER TABLE "new_OwnerProfile" RENAME TO "OwnerProfile";
CREATE UNIQUE INDEX "OwnerProfile_userId_key" ON "OwnerProfile"("userId");
CREATE UNIQUE INDEX "OwnerProfile_slug_key" ON "OwnerProfile"("slug");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
