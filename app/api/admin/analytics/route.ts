import { NextResponse } from "next/server";
import { requireAdmin, jsonError } from "@/lib/auth";
import { db } from "@/lib/db";
import { getIstScheduleTime } from "@/lib/schedule";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return jsonError("Administrator access is required.", 403);
  const { drawDate } = getIstScheduleTime();
  const start = new Date(drawDate.getTime() - 330 * 60 * 1000);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  try {
    const counts = await db.$queryRaw<Array<{
      market: string;
      session: string;
      mode: string;
      number: string;
      participants: number;
      predictions: number;
      totalStake: number;
    }>>`
      SELECT "market", "session", "mode", "number",
        COUNT(DISTINCT "userId")::int AS "participants",
        COUNT(*)::int AS "predictions",
        COALESCE(SUM("stake"), 0)::int AS "totalStake"
      FROM "Prediction"
      WHERE "createdAt" >= ${start} AND "createdAt" < ${end}
      GROUP BY "market", "session", "mode", "number"
      ORDER BY "market", "session", "mode", "number"
    `;
    return NextResponse.json({
      date: drawDate.toISOString().slice(0, 10),
      data: counts,
      outcomeSelection: "Independent; participant and stake counts are informational only.",
    });
  } catch (error) {
    console.error("Admin analytics query failed.", error);
    return NextResponse.json({ error: "Participant analytics could not be loaded." }, { status: 500 });
  }
}
