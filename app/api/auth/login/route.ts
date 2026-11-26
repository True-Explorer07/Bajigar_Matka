import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { consumeRateLimit, createSession, jsonError, normalizeEmail, verifySameOrigin } from "@/lib/auth";
import { isTestDemoEnabled } from "@/lib/demo";

const schema = z.object({ email: z.string().email().max(254), password: z.string().min(1).max(128) });

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) return jsonError("Request origin could not be verified.", 403);
  let body: z.infer<typeof schema>;
  try {
    body = schema.parse(await request.json());
  } catch {
    return jsonError("Enter a valid email address and password.", 400);
  }
  const email = normalizeEmail(body.email);
  try {
    if (!await consumeRateLimit(`login:${email}`, 8, 15)) {
      return jsonError("Too many login attempts. Try again later.", 429);
    }

    const user = await db.user.findUnique({ where: { email } });
    const passwordMatches = user ? await bcrypt.compare(body.password, user.passwordHash) : false;
    if (!user || !passwordMatches) return jsonError("Email or password is incorrect.", 401);
    if (!user.emailVerifiedAt && !(user.isDemo && isTestDemoEnabled())) {
      return jsonError("Verify your email address before signing in.", 403);
    }

    const response = NextResponse.json({
      message: "Signed in.",
      redirectTo: user.role === "ADMIN" ? "/admin" : "/dashboard",
    });
    await createSession(user.id, response);
    return response;
  } catch (error) {
    console.error("Login request failed.", error);
    return jsonError("Authentication is temporarily unavailable.", 503);
  }
}
