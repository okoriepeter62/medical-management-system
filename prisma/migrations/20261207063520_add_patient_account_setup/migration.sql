-- AlterTable
ALTER TABLE "users" ALTER COLUMN "passwordHash" DROP NOT NULL;

-- CreateTable
CREATE TABLE "patient_account_setup_tokens" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "patient_account_setup_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "patient_account_setup_tokens_tokenHash_key" ON "patient_account_setup_tokens"("tokenHash");

-- CreateIndex
CREATE INDEX "patient_account_setup_tokens_userId_idx" ON "patient_account_setup_tokens"("userId");

-- AddForeignKey
ALTER TABLE "patient_account_setup_tokens" ADD CONSTRAINT "patient_account_setup_tokens_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
