import { LedgerAccountType, Prisma } from "@/generated/prisma/client";

type WalletPosting = {
  idempotencyKey: string;
  userId: string;
  actorId?: string;
  amount: number;
  reason: string;
  metadata?: Prisma.InputJsonValue;
};

export function buildWalletPostingPair(userId: string, amount: number) {
  if (!Number.isSafeInteger(amount) || amount === 0) {
    throw new Error("Wallet ledger postings require a non-zero safe integer amount.");
  }
  return [
    { accountType: LedgerAccountType.USER, userId, amount },
    { accountType: LedgerAccountType.TREASURY, userId: null, amount: -amount },
  ];
}

export async function createWalletPosting(
  transaction: Prisma.TransactionClient,
  entry: WalletPosting,
) {
  const postings = buildWalletPostingPair(entry.userId, entry.amount);
  const record = await transaction.ledgerTransaction.create({
    data: {
      idempotencyKey: entry.idempotencyKey,
      actorId: entry.actorId,
      reason: entry.reason,
      metadata: entry.metadata,
      postings: { create: postings },
    },
    select: { id: true },
  });
  return record.id;
}
