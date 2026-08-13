-- CreateEnum
CREATE TYPE "EarningMethod" AS ENUM ('NONE', 'FIXED', 'PERCENTAGE', 'DURATION_BASED', 'PRODUCTION_BASED');

-- CreateEnum
CREATE TYPE "EarningSchedule" AS ENUM ('DAILY', 'WEEKLY', 'MONTHLY', 'END_OF_TERM');

-- AlterTable
ALTER TABLE "earnings" ADD COLUMN     "isDemo" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "method" TEXT NOT NULL DEFAULT 'MANUAL',
ADD COLUMN     "periodEnd" TIMESTAMP(3),
ADD COLUMN     "periodStart" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "mining_packages" ADD COLUMN     "earningMethod" "EarningMethod" NOT NULL DEFAULT 'NONE',
ADD COLUMN     "earningSchedule" "EarningSchedule" NOT NULL DEFAULT 'DAILY',
ADD COLUMN     "fixedEarningAmount" DECIMAL(24,8);

-- CreateIndex
CREATE UNIQUE INDEX "earnings_investmentId_periodStart_key" ON "earnings"("investmentId", "periodStart");

