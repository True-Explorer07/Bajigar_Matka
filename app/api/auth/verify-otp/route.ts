import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { consumeRateLimit, createSession, jsonError, normalizeEmail, otpMatches, verifySameOrigin } from "@/lib/auth";

const schema = z.object({ email: z.string().email().max(254), otp: z.string().regex(/^\d{6}$/) });

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) return jsonError("Request origin could not be verified.", 403);
  let body: z.infer<typeof schema>;
  try {
    body = schema.parse(await request.json());
  } catch {
    return jsonError("Enter a valid email address and 6-digit code.", 400);
  }
  const email = normalizeEmail(body.email);
  try {
    if (!await consumeRateLimit(`verify:${email}`, 8, 15)) {
      return jsonError("Too many verification attempts. Request a new code later.", 429);
    }

    const user = await db.user.findUnique({ where: { email }, select: { id: true, emailVerifiedAt: true } });
    if (!user) return jsonError("The verification request is invalid or expired.", 400);
    if (user.emailVerifiedAt) return jsonError("This email is already verified. Please sign in.", 409);
    const challenge = await db.otpChallenge.findFirst({
      where: { userId: user.id, purpose: "VERIFY_EMAIL", consumedAt: null, expiresAt: { gt: new Date() }, attempts: { lt: 5 } },
      orderBy: { createdAt: "desc" },
    });
    if (!challenge) return jsonError("The code has expired. Request a new code.", 400);
    if (!otpMatches(email, body.otp, challenge.codeHash)) {
      await db.otpChallenge.updateMany({
        where: { id: challenge.id, attempts: { lt: 5 }, consumedAt: null },
        data: { attempts: { increment: 1 } },
      });
      return jsonError("The verification code is incorrect.", 400);
    }

    const response = NextResponse.json({ message: "Email verified.", redirectTo: "/dashboard" });
    await db.$transaction(async (tx) => {
      const consumed = await tx.otpChallenge.updateMany({
        where: { id: challenge.id, consumedAt: null, attempts: { lt: 5 }, expiresAt: { gt: new Date() } },
        data: { consumedAt: new Date() },
      });
      if (consumed.count !== 1) throw new Error("The verification code has already been used or expired.");
      await tx.user.update({ where: { id: user.id }, data: { emailVerifiedAt: new Date() } });
    });
    await createSession(user.id, response);
    return response;
  } catch (error) {
    console.error("Email verification failed.", error);
    return jsonError("Email verification is temporarily unavailable.", 503);
  }
}
