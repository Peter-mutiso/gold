-- CreateIndex
CREATE UNIQUE INDEX "deposits_txHash_key" ON "deposits"("txHash");

-- CreateIndex
CREATE INDEX "notifications_type_idx" ON "notifications"("type");

-- CreateIndex
CREATE INDEX "transactions_status_idx" ON "transactions"("status");

-- CreateIndex
CREATE INDEX "users_status_idx" ON "users"("status");

-- CreateIndex
CREATE INDEX "users_kycStatus_idx" ON "users"("kycStatus");

-- CreateIndex
CREATE INDEX "wallets_currency_idx" ON "wallets"("currency");

-- CreateIndex
CREATE UNIQUE INDEX "withdrawals_txHash_key" ON "withdrawals"("txHash");

-- Defense-in-depth CHECK constraints on money columns — not representable
-- in schema.prisma (see the comment at the top of the file), added here by
-- hand. Application code already validates every amount before it reaches
-- the database, so these should never fire outside a bug or a direct write
-- that bypasses that layer.
ALTER TABLE "wallets" ADD CONSTRAINT "wallets_balance_nonnegative" CHECK ("balance" >= 0);
ALTER TABLE "deposits" ADD CONSTRAINT "deposits_amount_positive" CHECK ("amount" > 0);
ALTER TABLE "withdrawals" ADD CONSTRAINT "withdrawals_amount_positive" CHECK ("amount" > 0);
ALTER TABLE "withdrawals" ADD CONSTRAINT "withdrawals_fee_nonnegative" CHECK ("fee" >= 0);
ALTER TABLE "withdrawals" ADD CONSTRAINT "withdrawals_netamount_positive" CHECK ("netAmount" > 0);
ALTER TABLE "investments" ADD CONSTRAINT "investments_amount_positive" CHECK ("amount" > 0);
ALTER TABLE "investments" ADD CONSTRAINT "investments_totalearned_nonnegative" CHECK ("totalEarned" >= 0);
ALTER TABLE "earnings" ADD CONSTRAINT "earnings_amount_positive" CHECK ("amount" > 0);

