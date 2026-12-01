import { randomInt } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin, jsonError, verifySameOrigin } from "@/lib/auth";
import { db } from "@/lib/db";
import { getIstScheduleTime, isCorrectionOpen, isResultTime } from "@/lib/schedule";

const schema = z.object({
  market: z.enum(["DELHI_NCR", "MUMBAI"]),
  session: z.enum(["ROUND_1", "ROUND_2", "ROUND_3", "ROUND_4"]),
  mode: z.enum(["SINGLE", "JODI"]),
});

const querySchema = z.object({
  market: z.enum(["DELHI_NCR", "MUMBAI"]),
  session: z.enum(["ROUND_1", "ROUND_2", "ROUND_3", "ROUND_4"]),
  mode: z.enum(["SINGLE", "JODI"]),
});

function isUniqueConstraintError(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

export async function GET(request: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return jsonError("Administrator access is required.", 403);
  const query = querySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!query.success) return jsonError("Select a valid market, round, and Parchi mode.", 400);
  const { drawDate } = getIstScheduleTime();
  try {
    const draw = await db.draw.findUnique({
      where: {
        market_session_mode_drawDate: {
          ...query.data,
          drawDate,
        },
      },
      select: { id: true, result: true, status: true },
    });
    return NextResponse.json({ draw });
  } catch (error) {
    console.error("Admin draw lookup failed.", error);
    return jsonError("The draw could not be loaded.", 503);
  }
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) return jsonError("Request origin could not be verified.", 403);
  const admin = await requireAdmin();
  if (!admin) return jsonError("Administrator access is required.", 403);
  let body: z.infer<typeof schema>;
  try {
    body = schema.parse(await request.json());
  } catch {
    return jsonError("Select a valid market, round, and Parchi mode.", 400);
  }
  const { drawDate, minuteOfDay } = getIstScheduleTime();
  const canGenerate = body.session === "ROUND_4"
    ? isResultTime(body.session, minuteOfDay)
    : isCorrectionOpen(body.session, minuteOfDay);
  if (!canGenerate) {
    return jsonError(body.session === "ROUND_4"
      ? "Round 4 result generation opens at 10:10 PM IST; corrections are disabled."
      : "Draws can only be generated during that round's correction window.", 409);
  }

  const result = body.mode === "SINGLE"
    ? String(randomInt(0, 10))
    : String(randomInt(0, 100)).padStart(2, "0");
  try {
    const draw = await db.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT "id" FROM "Draw"
        WHERE "market" = ${body.market}
          AND "session" = ${body.session}
          AND "mode" = ${body.mode}
          AND "drawDate" = ${drawDate}
        FOR UPDATE
      `;
      const current = await tx.draw.findUnique({
        where: {
          market_session_mode_drawDate: {
            market: body.market,
            session: body.session,
            mode: body.mode,
            drawDate,
          },
        },
      });
      if (current && current.status !== "OPEN") {
        return null;
      }
      const draw = current
        ? await tx.draw.update({
          where: { id: current.id },
          data: { result, status: "DRAFT", generatedBy: admin.id },
        })
        : await tx.draw.create({
          data: { ...body, drawDate, result, status: "DRAFT", generatedBy: admin.id },
        });
      await tx.auditEvent.create({
        data: {
          actorId: admin.id,
          action: "DRAW_GENERATED",
          targetType: "Draw",
          targetId: draw.id,
          metadata: { market: body.market, session: body.session, mode: body.mode },
        },
      });
      return draw;
    });
    if (!draw) return jsonError("A result has already been generated or finalized for this draw.", 409);
    return NextResponse.json({ id: draw.id, result: draw.result, status: draw.status }, { status: 201 });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return jsonError("A result was generated for this draw concurrently. Reload the draw and continue.", 409);
    }
    console.error("Independent draw generation failed.", error);
    return jsonError("A result could not be generated.", 500);
  }
}
