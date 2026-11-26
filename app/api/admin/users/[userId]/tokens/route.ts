import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin, jsonError, verifySameOrigin } from "@/lib/auth";
import { db } from "@/lib/db";
import { createWalletPosting } from "@/lib/ledger";

const schema = z.object({
  amount: z.number().int().min(-100_000).max(100_000).refine((value) => value !== 0),
  reason: z.string().trim().min(8).max(300),
  idempotencyKey: z.string().uuid(),
});

class AdjustmentError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ userId: string }> },
) {
  if (!verifySameOrigin(request)) return jsonError("Request origin could not be verified.", 403);
  const admin = await requireAdmin();
  if (!admin) return jsonError("Administrator access is required.", 403);
  const { userId } = await context.params;

  let body: z.infer<typeof schema>;
  try {
    body = schema.parse(await request.json());
  } catch (error) {
    return jsonError(error instanceof z.ZodError ? error.issues[0]?.message ?? "Invalid token adjustment." : "Invalid request body.", 400);
  }

  try {
    const result = await db.$transaction(async (tx) => {
      const idempotencyKey = `admin-adjust:${admin.id}:${body.idempotencyKey}`;
      const existing = await tx.ledgerEntry.findUnique({ where: { idempotencyKey } });
      if (existing) {
        if (existing.userId !== userId || existing.amount !== body.amount) {
          throw new AdjustmentError("This idempotency key was already used for another adjustment.", 409);
        }
        return { balance: existing.balanceAfter, replayed: true };
      }

      const updated = await tx.user.updateMany({
        where: { id: userId, tokenBalance: { gte: Math.max(0, -body.amount) } },
        data: { tokenBalance: { increment: body.amount } },
      });
      if (updated.count !== 1) throw new AdjustmentError("User not found or adjustment would result in a negative token balance.", 409);
      const user = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { tokenBalance: true } });
      const transactionId = await createWalletPosting(tx, {
        userId,
        actorId: admin.id,
        amount: body.amount,
        reason: body.reason,
        idempotencyKey,
      });
      await tx.ledgerEntry.create({
        data: {
          transactionId,
          userId,
          actorId: admin.id,
          amount: body.amount,
          balanceAfter: user.tokenBalance,
          reason: body.reason,
          idempotencyKey,
        },
      });
      await tx.auditEvent.create({
        data: {
          actorId: admin.id,
          action: "TOKEN_BALANCE_ADJUSTED",
          targetType: "User",
          targetId: userId,
          metadata: { amount: body.amount, reason: body.reason },
        },
      });
      return { balance: user.tokenBalance, replayed: false };
    });
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof AdjustmentError) return jsonError(error.message, error.status);
    console.error("Admin token adjustment failed.", error);
    return jsonError("Token adjustment failed.", 500);
  }
}
