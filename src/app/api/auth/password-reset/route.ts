import { NextRequest, NextResponse } from "next/server";
import { EmailConfigurationError, sendPasswordResetEmail } from "@/lib/email";
import {
  FirebaseAdminConfigurationError,
  getFirebaseAdminServices,
} from "@/lib/firebase-admin";

export const runtime = "nodejs";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: NextRequest) {
  let email = "";
  try {
    const value: unknown = await request.json();
    if (typeof value === "object" && value !== null && !Array.isArray(value)) {
      const raw = (value as Record<string, unknown>).email;
      if (typeof raw === "string") email = raw.trim();
    }
  } catch {
    // Fall through to validation below.
  }

  if (!emailPattern.test(email) || email.length > 254) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 },
    );
  }

  try {
    const { auth } = getFirebaseAdminServices();

    // Confirm the account exists before generating a link. Unknown addresses
    // still get a generic success response so accounts cannot be enumerated.
    try {
      await auth.getUserByEmail(email);
    } catch (error) {
      if ((error as { code?: string }).code === "auth/user-not-found") {
        return NextResponse.json({ sent: true });
      }
      throw error;
    }

    const resetUrl = await auth.generatePasswordResetLink(email);
    await sendPasswordResetEmail({ email, resetUrl });
    return NextResponse.json({ sent: true });
  } catch (error) {
    if (
      error instanceof FirebaseAdminConfigurationError ||
      error instanceof EmailConfigurationError
    ) {
      return NextResponse.json(
        { error: "Password recovery is not configured on this server." },
        { status: 503 },
      );
    }

    return NextResponse.json(
      {
        error: "We could not send the reset email right now. Please try again.",
      },
      { status: 502 },
    );
  }
}
