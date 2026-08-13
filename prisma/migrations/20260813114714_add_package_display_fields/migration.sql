-- AlterTable
ALTER TABLE "mining_packages" ADD COLUMN     "featured" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "hashratePower" TEXT,
ADD COLUMN     "imageUrl" TEXT;

