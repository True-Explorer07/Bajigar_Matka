import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin, jsonError, verifySameOrigin } from "@/lib/auth";
import { db } from "@/lib/db";
import { getIstScheduleTime, isCorrectionOpen } from "@/lib/schedule";

const schema = z.object({
  result: z.string(),
  reason: z.string().trim().min(8).max(300),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ drawId: string }> },
) {
  if (!verifySameOrigin(request)) return jsonError("Request origin could not be verified.", 403);
  const admin = await requireAdmin();
  if (!admin) return jsonError("Administrator access is required.", 403);
  let body: z.infer<typeof schema>;
  try {
    body = schema.parse(await request.json());
  } catch {
    return jsonError("Enter a result and a correction reason.", 400);
  }
  const { drawId } = await context.params;
  try {
    const updated = await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Draw" WHERE "id" = ${drawId} FOR UPDATE`;
      const draw = await tx.draw.findUnique({ where: { id: drawId } });
      if (!draw || draw.status !== "DRAFT" || !draw.result) return null;
      if (draw.mode !== "SINGLE" && draw.mode !== "JODI") return null;
      if (draw.mode === "SINGLE" ? !/^[0-9]$/.test(body.result) : !/^\d{2}$/.test(body.result)) {
        return { validationError: draw.mode === "SINGLE" ? "Single result must be 0–9." : "Jodi result must be 00–99." };
      }
      if (draw.session !== "ROUND_1" && draw.session !== "ROUND_2" && draw.session !== "ROUND_3") return null;
      const { drawDate, minuteOfDay } = getIstScheduleTime();
      if (draw.drawDate.getTime() !== drawDate.getTime() || !isCorrectionOpen(draw.session, minuteOfDay)) return null;
      const changed = await tx.draw.updateMany({
        where: { id: draw.id, status: "DRAFT" },
        data: { result: body.result },
      });
      if (changed.count !== 1) return null;
      const result = await tx.draw.findUniqueOrThrow({ where: { id: draw.id } });
      await tx.auditEvent.create({
        data: {
          actorId: admin.id,
          action: "DRAW_CORRECTED",
          targetType: "Draw",
          targetId: draw.id,
          metadata: { previousResult: draw.result, result: body.result, reason: body.reason },
        },
      });
      return result;
    });
    if (updated && "validationError" in updated) return jsonError(updated.validationError, 400);
    if (!updated) return jsonError("The draw changed before the correction could be saved.", 409);
    return NextResponse.json({ id: updated.id, result: updated.result, status: updated.status });
  } catch (error) {
    console.error("Draw correction failed.", error);
    return jsonError("The result correction could not be saved.", 500);
  }
}
