import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { consumeRateLimit, createSession, generateOtp, hashOtp, jsonError, normalizeEmail, verifySameOrigin } from "@/lib/auth";
import { sendOtpEmail } from "@/lib/email";
import { createWalletPosting } from "@/lib/ledger";

const registrationSchema = z.object({
  name: z.string().trim().min(2).max(80),
  nickname: z.string().trim().min(3).max(24).regex(/^[a-zA-Z0-9_]+$/),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(128)
    .regex(/[a-z]/, "Password needs a lowercase letter.")
    .regex(/[A-Z]/, "Password needs an uppercase letter.")
    .regex(/\d/, "Password needs a number.")
    .regex(/[^A-Za-z0-9]/, "Password needs a special character."),
});

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) return jsonError("Request origin could not be verified.", 403);

  let body: z.infer<typeof registrationSchema>;
  try {
    body = registrationSchema.parse(await request.json());
  } catch (error) {
    return jsonError(error instanceof z.ZodError ? error.issues[0]?.message ?? "Invalid registration details." : "Invalid request body.", 400);
  }

  try {
    const email = normalizeEmail(body.email);
    const otp = generateOtp();
    if (!await consumeRateLimit(`register:${email}`, 3, 60)) {
      return jsonError("Too many signup attempts. Try again later.", 429);
    }
    const existing = await db.user.findFirst({
      where: { OR: [{ email }, { nickname: body.nickname }] },
      select: { email: true, nickname: true },
    });
    if (existing) {
      return jsonError(existing.email === email ? "An account with this email already exists." : "That nickname is already taken.", 409);
    }

    const passwordHash = await bcrypt.hash(body.password, 12);
    const user = await db.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email,
          name: body.name,
          nickname: body.nickname,
          passwordHash,
          tokenBalance: 50,
        },
        select: { id: true },
      });
      const startingTokens = 50;
      const reason = "Registration bonus";
      const idempotencyKey = `signup:${created.id}`;
      const transactionId = await createWalletPosting(tx, {
        userId: created.id,
        amount: startingTokens,
        reason,
        idempotencyKey,
      });
      await tx.ledgerEntry.create({
        data: {
          transactionId,
          userId: created.id,
          amount: startingTokens,
          balanceAfter: startingTokens,
          reason,
          idempotencyKey,
        },
      });
      await tx.otpChallenge.create({
        data: {
          userId: created.id,
          purpose: "VERIFY_EMAIL",
          codeHash: hashOtp(email, otp),
          expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        },
      });
      return created;
    });

    try {
      await sendOtpEmail(email, otp);
    } catch (error) {
      await db.otpChallenge.updateMany({
        where: { userId: user.id, purpose: "VERIFY_EMAIL", consumedAt: null },
        data: { consumedAt: new Date() },
      });
      console.error("Could not deliver signup OTP.", error);
      return jsonError("We could not send the verification email. Please try again later.", 503);
    }
    return NextResponse.json({ message: "Verification code sent. Check your email." }, { status: 201 });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return jsonError("An account already exists with those details. Please try again.", 409);
    }
    if (error instanceof Error && error.message.includes("DATABASE_URL")) {
      return jsonError("Database is not configured. Set DATABASE_URL before using signup.", 503);
    }
    console.error("Signup request failed.", error);
    return jsonError("Signup could not be completed. Please try again.", 500);
  }
}
