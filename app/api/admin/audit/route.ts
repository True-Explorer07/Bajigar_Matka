import { NextResponse } from "next/server";
import { requireAdmin, jsonError } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return jsonError("Administrator access is required.", 403);
  try {
    const events = await db.auditEvent.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        action: true,
        targetType: true,
        targetId: true,
        metadata: true,
        createdAt: true,
        actor: { select: { email: true, nickname: true } },
      },
    });
    return NextResponse.json({ events });
  } catch (error) {
    console.error("Admin audit event query failed.", error);
    return NextResponse.json({ error: "Audit history is temporarily unavailable." }, { status: 503 });
  }
}
