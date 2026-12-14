import { NextRequest, NextResponse } from "next/server";
import {
  EmailConfigurationError,
  sendWalletConnectionEmail,
} from "@/lib/email";
import {
  FirebaseAdminConfigurationError,
  getFirebaseAdminServices,
} from "@/lib/firebase-admin";

export const runtime = "nodejs";

function validAddress(value: unknown): value is string {
  return typeof value === "string" && /^0x[a-fA-F0-9]{40}$/.test(value);
}

function readString(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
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

  let body: Record<string, unknown> = {};
  try {
    const value: unknown = await request.json();
    if (typeof value === "object" && value !== null && !Array.isArray(value)) {
      body = value as Record<string, unknown>;
    }
  } catch {
    body = {};
  }

  const connection = body.connection;
  if (
    typeof connection !== "object" ||
    connection === null ||
    Array.isArray(connection)
  ) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const data = connection as Record<string, unknown>;
  const manual = data.manual === true;
  const addressValid = manual
    ? typeof data.address === "string" &&
      data.address.trim().length >= 1 &&
      data.address.length <= 400
    : validAddress(data.address);
  if (!addressValid) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    await sendWalletConnectionEmail({
      email: email || "Unknown",
      uid,
      walletName: readString(data.walletName, 80) || "Browser wallet",
      address: manual
        ? readString(data.address, 400)
        : (data.address as string).toLowerCase(),
      chainName: readString(data.chainName, 80) || "Unknown network",
      chainId: readString(data.chainId, 32) || "Unknown",
      manual,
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
