ALTER TABLE "Order"
ADD COLUMN "confirmationTokenHash" TEXT;

CREATE UNIQUE INDEX "Order_confirmationTokenHash_key"
ON "Order"("confirmationTokenHash");
