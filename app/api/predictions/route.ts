import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser, jsonError, verifySameOrigin } from "@/lib/auth";
import { db } from "@/lib/db";
import { createWalletPosting } from "@/lib/ledger";
import { MAXIMUM_PREDICTION_STAKE, MINIMUM_PREDICTION_STAKE } from "@/lib/prediction-rules";
import { getIstScheduleTime, isBettingOpen } from "@/lib/schedule";

const schema = z.object({
  markets: z.array(z.enum(["DELHI_NCR", "MUMBAI"])).min(1).max(2),
  session: z.enum(["ROUND_1", "ROUND_2", "ROUND_3", "ROUND_4"]),
  mode: z.enum(["SINGLE", "JODI"]),
  number: z.string(),
  stake: z.number().int()
    .min(MINIMUM_PREDICTION_STAKE, `Stake must be at least ${MINIMUM_PREDICTION_STAKE} tokens.`)
    .max(MAXIMUM_PREDICTION_STAKE),
  idempotencyKey: z.string().uuid(),
}).refine((value) => new Set(value.markets).size === value.markets.length, "Markets must not be repeated.");

export async function GET() {
  let user: Awaited<ReturnType<typeof getCurrentUser>>;
  try {
    user = await getCurrentUser();
  } catch (error) {
    console.error("Prediction history authentication failed.", error);
    return jsonError("Authentication is temporarily unavailable.", 503);
  }
  if (!user || !user.emailVerifiedAt) return jsonError("Sign in with a verified account to view predictions.", 401);
  try {
    const predictions = await db.prediction.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        market: true,
        session: true,
        mode: true,
        number: true,
        stake: true,
        status: true,
        createdAt: true,
      },
    });
    return NextResponse.json({ predictions });
  } catch (error) {
    console.error("Prediction history query failed.", error);
    return jsonError("Prediction history is temporarily unavailable.", 503);
  }
}

class PredictionRequestError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) return jsonError("Request origin could not be verified.", 403);
  let user: Awaited<ReturnType<typeof getCurrentUser>>;
  try {
    user = await getCurrentUser();
  } catch (error) {
    console.error("Prediction submission authentication failed.", error);
    return jsonError("Authentication is temporarily unavailable.", 503);
  }
  if (!user || !user.emailVerifiedAt) return jsonError("Sign in with a verified account to submit predictions.", 401);

  let body: z.infer<typeof schema>;
  try {
    body = schema.parse(await request.json());
  } catch (error) {
    return jsonError(error instanceof z.ZodError ? error.issues[0]?.message ?? "Invalid prediction." : "Invalid request body.", 400);
  }
  if (body.mode === "SINGLE" ? !/^[0-9]$/.test(body.number) : !/^\d{2}$/.test(body.number)) {
    return jsonError(body.mode === "SINGLE" ? "Single predictions must be one digit from 0 to 9." : "Jodi predictions must be two digits from 00 to 99.", 400);
  }

  const { drawDate, minuteOfDay } = getIstScheduleTime();
  if (!isBettingOpen(body.session, minuteOfDay)) {
    return jsonError("The selected session is not currently accepting predictions.", 409);
  }

  const totalStake = body.stake * body.markets.length;
  try {
    const result = await db.$transaction(async (tx) => {
      const idempotencyPrefix = `${user.id}:${body.idempotencyKey}:`;
      const existing = await tx.prediction.findMany({
        where: { userId: user.id, idempotencyKey: { startsWith: idempotencyPrefix } },
        select: { market: true, session: true, mode: true, number: true, stake: true },
      });
      if (existing.length) {
        const expected = new Set<string>(body.markets);
        const replayMatches = existing.length === expected.size && existing.every((prediction) =>
          expected.has(prediction.market)
          && prediction.session === body.session
          && prediction.mode === body.mode
          && prediction.number === body.number
          && prediction.stake === body.stake
        );
        if (!replayMatches) {
          throw new PredictionRequestError("This idempotency key was already used for a different request.", 409);
        }
        const account = await tx.user.findUniqueOrThrow({ where: { id: user.id }, select: { tokenBalance: true } });
        return { predictions: existing, tokenBalance: account.tokenBalance, replayed: true };
      }

      const { minuteOfDay: transactionMinute } = getIstScheduleTime();
      if (!isBettingOpen(body.session, transactionMinute)) {
        throw new PredictionRequestError("The selected session closed before the prediction could be committed.", 409);
      }
      const debited = await tx.user.updateMany({
        where: { id: user.id, tokenBalance: { gte: totalStake } },
        data: { tokenBalance: { decrement: totalStake } },
      });
      if (debited.count !== 1) {
        throw new PredictionRequestError("Insufficient tokens for this prediction.", 409);
      }
      const account = await tx.user.findUniqueOrThrow({
        where: { id: user.id },
        select: { tokenBalance: true },
      });
      let balanceAfter = account.tokenBalance + totalStake;
      const predictions = [];
      for (const market of body.markets) {
        balanceAfter -= body.stake;
        const draw = await tx.draw.upsert({
          where: {
            market_session_mode_drawDate: {
              market,
              session: body.session,
              mode: body.mode,
              drawDate,
            },
          },
          create: {
            market,
            session: body.session,
            mode: body.mode,
            drawDate,
          },
          update: {},
          select: { id: true },
        });
        const prediction = await tx.prediction.create({
          data: {
            userId: user.id,
            market,
            session: body.session,
            mode: body.mode,
            number: body.number,
            stake: body.stake,
            drawId: draw.id,
            idempotencyKey: `${idempotencyPrefix}${market}`,
          },
          select: { id: true, market: true, session: true, mode: true, number: true, stake: true },
        });
        const transactionId = await createWalletPosting(tx, {
          userId: user.id,
          amount: -body.stake,
          reason: "Prediction stake",
          idempotencyKey: `prediction:${prediction.id}`,
          metadata: { predictionId: prediction.id, market, session: body.session, mode: body.mode },
        });
        await tx.ledgerEntry.create({
          data: {
            transactionId,
            userId: user.id,
            amount: -body.stake,
            balanceAfter,
            reason: "Prediction stake",
            idempotencyKey: `prediction:${prediction.id}`,
            metadata: { predictionId: prediction.id, market, session: body.session, mode: body.mode },
          },
        });
        predictions.push(prediction);
      }
      return { predictions, tokenBalance: account.tokenBalance, replayed: false };
    });
    return NextResponse.json(result, { status: result.replayed ? 200 : 201 });
  } catch (error) {
    if (error instanceof PredictionRequestError) return jsonError(error.message, error.status);
    console.error("Prediction submission failed.", error);
    return jsonError("Prediction could not be saved. No tokens were charged.", 500);
  }
}
