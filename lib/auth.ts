import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { UserRole } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { isTestDemoEnabled } from "@/lib/demo";

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;
const COOKIE_NAME = process.env.NODE_ENV === "production"
  ? "__Host-bajigar_session"
  : "bajigar_session";

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function hashOtp(email: string, otp: string) {
  const secret = process.env.OTP_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("OTP_SECRET must contain at least 32 characters.");
  }
  return createHmac("sha256", secret).update(`${normalizeEmail(email)}:${otp}`).digest("hex");
}

export function otpMatches(email: string, otp: string, expectedHash: string) {
  const actual = Buffer.from(hashOtp(email, otp), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function generateOtp() {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string, response: NextResponse) {
  const token = randomBytes(32).toString("base64url");
  await db.userSession.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + SESSION_TTL_SECONDS * 1000),
    },
  });
  response.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function destroySession(response: NextResponse) {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (token) {
    await db.userSession.deleteMany({ where: { tokenHash: hashToken(token) } });
  }
  response.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await db.userSession.findUnique({
    where: { tokenHash: hashToken(token) },
    select: {
      expiresAt: true,
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          nickname: true,
          role: true,
          isDemo: true,
          emailVerifiedAt: true,
          tokenBalance: true,
        },
      },
    },
  });
  if (!session) return null;
  if (session.user.isDemo && !isTestDemoEnabled()) {
    await db.userSession.deleteMany({ where: { tokenHash: hashToken(token) } });
    return null;
  }
  if (session.expiresAt <= new Date()) {
    await db.userSession.deleteMany({ where: { tokenHash: hashToken(token) } });
    return null;
  }
  return session.user;
}

export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== UserRole.ADMIN || !user.emailVerifiedAt) return null;
  return user;
}

export function verifySameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  const configuredOrigin = process.env.APP_URL;
  if (!origin || !configuredOrigin) return false;
  try {
    return new URL(origin).origin === new URL(configuredOrigin).origin;
  } catch {
    return false;
  }
}

export function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function consumeRateLimit(key: string, limit: number, windowMinutes: number) {
  const id = createHash("sha256").update(key).digest("hex");
  const rows = await db.$queryRaw<Array<{ count: number }>>`
    INSERT INTO "AuthRateLimit" ("id", "count", "resetAt")
    VALUES (${id}, 1, NOW() + (${windowMinutes} * INTERVAL '1 minute'))
    ON CONFLICT ("id") DO UPDATE
    SET "count" = CASE
          WHEN "AuthRateLimit"."resetAt" <= NOW() THEN 1
          ELSE "AuthRateLimit"."count" + 1
        END,
        "resetAt" = CASE
          WHEN "AuthRateLimit"."resetAt" <= NOW()
            THEN NOW() + (${windowMinutes} * INTERVAL '1 minute')
          ELSE "AuthRateLimit"."resetAt"
        END
    RETURNING "count"
  `;
  return rows[0].count <= limit;
}

export { COOKIE_NAME };
