-- CreateEnum
CREATE TYPE "PhotoUploadStatus" AS ENUM ('PENDING', 'UPLOADING', 'PROCESSING', 'APPROVED', 'REJECTED', 'FAILED');

-- CreateTable
CREATE TABLE "PropertyPhoto" (
    "id" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "s3Key" TEXT NOT NULL,
    "url" TEXT,
    "thumbnailUrl" TEXT,
    "mediumUrl" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "size" INTEGER NOT NULL,
    "mimeType" TEXT NOT NULL,
    "status" "PhotoUploadStatus" NOT NULL DEFAULT 'PENDING',
    "uploadedAt" TIMESTAMP(3),
    "isModerated" BOOLEAN NOT NULL DEFAULT false,
    "moderationScore" DOUBLE PRECISION,
    "isFlagged" BOOLEAN NOT NULL DEFAULT false,
    "flagReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PropertyPhoto_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PropertyPhoto_s3Key_key" ON "PropertyPhoto"("s3Key");

-- CreateIndex
CREATE INDEX "PropertyPhoto_propertyId_idx" ON "PropertyPhoto"("propertyId");

-- CreateIndex
CREATE INDEX "PropertyPhoto_status_idx" ON "PropertyPhoto"("status");

-- CreateIndex
CREATE INDEX "PropertyPhoto_isFlagged_idx" ON "PropertyPhoto"("isFlagged");

-- AddForeignKey
ALTER TABLE "PropertyPhoto" ADD CONSTRAINT "PropertyPhoto_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
