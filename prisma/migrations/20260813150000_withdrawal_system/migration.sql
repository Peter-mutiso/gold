-- CreateEnum
CREATE TYPE "WithdrawalStatus" AS ENUM ('PENDING', 'APPROVED', 'PROCESSING', 'COMPLETED', 'REJECTED', 'FAILED', 'CANCELLED');

-- AlterTable
ALTER TABLE "currency_networks" ADD COLUMN     "maxWithdrawal" DECIMAL(24,8),
ADD COLUMN     "minWithdrawal" DECIMAL(24,8),
ADD COLUMN     "withdrawalFee" DECIMAL(24,8) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "withdrawals" ADD COLUMN     "fee" DECIMAL(24,8) NOT NULL DEFAULT 0,
ADD COLUMN     "netAmount" DECIMAL(24,8) NOT NULL,
ADD COLUMN     "network" TEXT,
ADD COLUMN     "txHash" TEXT,
DROP COLUMN "status",
ADD COLUMN     "status" "WithdrawalStatus" NOT NULL DEFAULT 'PENDING';

-- DropEnum
DROP TYPE "RequestStatus";

-- CreateIndex
CREATE INDEX "withdrawals_status_idx" ON "withdrawals"("status");

