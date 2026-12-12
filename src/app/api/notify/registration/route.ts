import { NextRequest, NextResponse } from "next/server";
import {
  EmailConfigurationError,
  sendRegistrationEmails,
} from "@/lib/email";
import {
  FirebaseAdminConfigurationError,
  getFirebaseAdminServices,
} from "@/lib/firebase-admin";

export const runtime = "nodejs";

function readString(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > max) return null;
  return trimmed;
}

export async function POST(request: NextRequest) {
  const token = request.headers
    .get("authorization")
    ?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token || token.length > 8192) {
    return NextResponse.json(
      { error: "Please sign in to continue." },
      { status: 401 },
    );
  }

  let email: string | null;
  let uid: string;
  try {
    const { auth } = getFirebaseAdminServices();
    const decoded = await auth.verifyIdToken(token, true);
    email = decoded.email ?? null;
    uid = decoded.uid;
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof FirebaseAdminConfigurationError
            ? "Notifications are not configured on this server."
            : "Your session could not be verified.",
      },
      { status: error instanceof FirebaseAdminConfigurationError ? 503 : 401 },
    );
  }

  if (!email) {
    return NextResponse.json(
      { error: "Your account has no email address." },
      { status: 400 },
    );
  }

  let body: Record<string, unknown> = {};
  try {
    const value: unknown = await request.json();
    if (typeof value === "object" && value !== null && !Array.isArray(value)) {
      body = value as Record<string, unknown>;
    }
  } catch {
    body = {};
  }

  try {
    await sendRegistrationEmails({
      email,
      uid,
      name: readString(body.name, 120),
      country: readString(body.country, 80),
      currency: readString(body.currency, 12),
    });
    return NextResponse.json({ sent: true });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof EmailConfigurationError
            ? "Notifications are not configured on this server."
            : "We could not send the notification emails.",
      },
      { status: error instanceof EmailConfigurationError ? 503 : 502 },
    );
  }
}
