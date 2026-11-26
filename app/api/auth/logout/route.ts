import { NextRequest, NextResponse } from "next/server";
import { destroySession, jsonError, verifySameOrigin } from "@/lib/auth";

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) return jsonError("Request origin could not be verified.", 403);
  try {
    const response = NextResponse.json({ message: "Signed out." });
    await destroySession(response);
    return response;
  } catch (error) {
    console.error("Logout request failed.", error);
    return jsonError("Sign out is temporarily unavailable.", 503);
  }
}
