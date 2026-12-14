import { NextRequest, NextResponse } from "next/server";
import { EmailConfigurationError, sendContactMessageEmail } from "@/lib/email";

export const runtime = "nodejs";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function readString(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown> = {};
  try {
    const value: unknown = await request.json();
    if (typeof value === "object" && value !== null && !Array.isArray(value)) {
      body = value as Record<string, unknown>;
    }
  } catch {
    body = {};
  }

  const name = readString(body.name, 120);
  const email = readString(body.email, 200);
  const topic = readString(body.topic, 120);
  const message = readString(body.message, 5000);
  const reference = readString(body.reference, 32) || null;
  const uid = readString(body.uid, 128) || null;

  if (
    name.length < 2 ||
    !emailPattern.test(email) ||
    !topic ||
    message.length < 10
  ) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    await sendContactMessageEmail({
      name,
      email,
      topic,
      message,
      reference,
      uid,
    });
    return NextResponse.json({ sent: true });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof EmailConfigurationError
            ? "Notifications are not configured on this server."
            : "We could not send the notification.",
      },
      { status: error instanceof EmailConfigurationError ? 503 : 502 },
    );
  }
}
