import { NextResponse } from "next/server";
import { requireAdmin, jsonError } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return jsonError("Administrator access is required.", 403);
  try {
    const users = await db.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        email: true,
        nickname: true,
        role: true,
        emailVerifiedAt: true,
        tokenBalance: true,
        createdAt: true,
      },
    });
    return NextResponse.json({ users });
  } catch (error) {
    console.error("Admin user list query failed.", error);
    return NextResponse.json({ error: "User list is temporarily unavailable." }, { status: 503 });
  }
}
