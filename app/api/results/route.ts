import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const draws = await db.draw.findMany({
      where: { status: "FINALIZED", result: { not: null } },
      orderBy: [{ drawDate: "desc" }, { finalizedAt: "desc" }],
      take: 200,
      select: {
        id: true,
        market: true,
        session: true,
        mode: true,
        drawDate: true,
        result: true,
        finalizedAt: true,
      },
    });
    return NextResponse.json({ results: draws });
  } catch (error) {
    console.error("Published results query failed.", error);
    return NextResponse.json({ error: "Published results are temporarily unavailable." }, { status: 503 });
  }
}
