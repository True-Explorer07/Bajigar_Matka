import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, jsonError, verifySameOrigin } from "@/lib/auth";
import { db } from "@/lib/db";
import { getIstScheduleTime, isResultTime } from "@/lib/schedule";
import { createWalletPosting } from "@/lib/ledger";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ drawId: string }> },
) {
  if (!verifySameOrigin(request)) return jsonError("Request origin could not be verified.", 403);
  const admin = await requireAdmin();
  if (!admin) return jsonError("Administrator access is required.", 403);
  const { drawId } = await context.params;
  const { drawDate, minuteOfDay } = getIstScheduleTime();

  try {
    const outcome = await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Draw" WHERE "id" = ${drawId} FOR UPDATE`;
      const draw = await tx.draw.findUnique({ where: { id: drawId } });
      if (!draw || draw.drawDate.getTime() !== drawDate.getTime()) {
        return { kind: "error" as const, error: "Draw not found for today's IST date.", status: 404 as const };
      }
      if (draw.session !== "ROUND_1" && draw.session !== "ROUND_2" && draw.session !== "ROUND_3" && draw.session !== "ROUND_4") {
        return { kind: "error" as const, error: "Draw has an invalid round.", status: 409 as const };
      }
      if (draw.mode !== "SINGLE" && draw.mode !== "JODI") {
        return { kind: "error" as const, error: "Draw has an invalid Parchi mode.", status: 409 as const };
      }
      if (!isResultTime(draw.session, minuteOfDay)) {
        return { kind: "error" as const, error: "Results can only be published at or after the scheduled announcement time.", status: 409 as const };
      }
      const finalResult = draw.result;
      if (draw.status !== "DRAFT" || !finalResult) {
        return { kind: "error" as const, error: "Only a draft result can be finalized.", status: 409 as const };
      }
      const finalizedAt = new Date();
      const changed = await tx.draw.updateMany({
        where: { id: draw.id, status: "DRAFT" },
        data: { status: "FINALIZED", finalizedBy: admin.id, finalizedAt },
      });
      if (changed.count !== 1) {
        return { kind: "error" as const, error: "This draw has already been finalized.", status: 409 as const };
      }

      const predictions = await tx.prediction.findMany({
        where: { drawId: draw.id, status: "OPEN" },
        select: { id: true, userId: true, number: true, stake: true },
      });
      let winners = 0;
      for (const prediction of predictions) {
        if (prediction.number === finalResult) {
          const multiplier = draw.mode === "SINGLE" ? 10 : 100;
          const amount = prediction.stake * multiplier;
          const account = await tx.user.update({
            where: { id: prediction.userId },
            data: { tokenBalance: { increment: amount } },
            select: { tokenBalance: true },
          });
          const transactionId = await createWalletPosting(tx, {
            userId: prediction.userId,
            actorId: admin.id,
            amount,
            reason: `${draw.mode} result payout`,
            idempotencyKey: `payout:${prediction.id}`,
            metadata: { drawId: draw.id, predictionId: prediction.id, multiplier },
          });
          await tx.ledgerEntry.create({
            data: {
              transactionId,
              userId: prediction.userId,
              amount,
              balanceAfter: account.tokenBalance,
              reason: `${draw.mode} result payout`,
              idempotencyKey: `payout:${prediction.id}`,
              metadata: { drawId: draw.id, predictionId: prediction.id, multiplier },
            },
          });
          await tx.prediction.update({ where: { id: prediction.id }, data: { status: "WON" } });
          winners += 1;
        } else {
          await tx.prediction.update({ where: { id: prediction.id }, data: { status: "LOST" } });
        }
      }
      await tx.auditEvent.create({
        data: {
          actorId: admin.id,
          action: "DRAW_FINALIZED",
          targetType: "Draw",
          targetId: draw.id,
          metadata: { result: finalResult, predictionCount: predictions.length, winnerCount: winners },
        },
      });
      return { kind: "success" as const, id: draw.id, result: finalResult, status: "FINALIZED", predictionCount: predictions.length, winnerCount: winners };
    });
    if (outcome.kind === "error") return jsonError(outcome.error, outcome.status);
    return NextResponse.json(outcome);
  } catch (error) {
    console.error("Draw finalization and settlement failed.", error);
    return jsonError("The draw could not be finalized. No settlement was committed.", 500);
  }
}
