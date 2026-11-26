import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { consumeRateLimit, generateOtp, hashOtp, jsonError, normalizeEmail, verifySameOrigin } from "@/lib/auth";
import { db } from "@/lib/db";
import { sendOtpEmail } from "@/lib/email";

const schema = z.object({ email: z.string().email().max(254) });

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) return jsonError("Request origin could not be verified.", 403);
  let email: string;
  try {
    email = normalizeEmail(schema.parse(await request.json()).email);
  } catch {
    return jsonError("Enter a valid email address.", 400);
  }

  try {
    if (!await consumeRateLimit(`resend:${email}`, 3, 60)) {
      return jsonError("Too many code requests. Try again later.", 429);
    }
    const user = await db.user.findUnique({ where: { email }, select: { id: true, emailVerifiedAt: true } });
    if (!user || user.emailVerifiedAt) {
      return NextResponse.json({ message: "If the account needs verification, a new code will be sent." });
    }
    const otp = generateOtp();
    const challenge = await db.$transaction(async (tx) => {
      await tx.otpChallenge.updateMany({
        where: { userId: user.id, purpose: "VERIFY_EMAIL", consumedAt: null },
        data: { consumedAt: new Date() },
      });
      return tx.otpChallenge.create({
        data: {
          userId: user.id,
          purpose: "VERIFY_EMAIL",
          codeHash: hashOtp(email, otp),
          expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        },
        select: { id: true },
      });
    });
    try {
      await sendOtpEmail(email, otp);
    } catch (error) {
      await db.otpChallenge.update({ where: { id: challenge.id }, data: { consumedAt: new Date() } });
      throw error;
    }
    return NextResponse.json({ message: "If the account needs verification, a new code will be sent." });
  } catch (error) {
    console.error("Could not resend verification OTP.", error);
    return jsonError("A verification code could not be sent right now.", 503);
  }
}
