import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import {
  FirebaseAdminConfigurationError,
  getFirebaseAdminServices,
} from "@/lib/firebase-admin";

export const runtime = "nodejs";

function validAddress(value: unknown): value is string {
  return typeof value === "string" && /^0x[a-fA-F0-9]{40}$/.test(value);
}

export async function POST(request: NextRequest) {
  const token = request.headers
    .get("authorization")
    ?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token || token.length > 8192) {
    return NextResponse.json(
      { error: "Please sign in to save wallet information." },
      { status: 401 },
    );
  }

  let uid: string;
  try {
    const { auth } = getFirebaseAdminServices();
    uid = (await auth.verifyIdToken(token, true)).uid;
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof FirebaseAdminConfigurationError
            ? "Wallet history is not configured on this server."
            : "Your session could not be verified. Please sign in again.",
      },
      { status: error instanceof FirebaseAdminConfigurationError ? 503 : 401 },
    );
  }

  let body: Record<string, unknown>;
  try {
    const value: unknown = await request.json();
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
      throw new Error("Invalid body");
    }
    body = value as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const { db } = getFirebaseAdminServices();
  const profileRef = db.collection("users").doc(uid);

  if (body.connection === null) {
    await profileRef.set(
      {
        connectedWallet: {
          active: false,
          lastSeenAt: FieldValue.serverTimestamp(),
        },
      },
      { merge: true },
    );
    return NextResponse.json({ saved: true });
  }

  const connection = body.connection;
  if (
    typeof connection !== "object" ||
    connection === null ||
    Array.isArray(connection)
  ) {
    return NextResponse.json(
      { error: "Wallet connection details are invalid." },
      { status: 400 },
    );
  }

  const data = connection as Record<string, unknown>;
  const manual = data.manual === true;
  const addressValid = manual
    ? typeof data.address === "string" &&
      data.address.trim().length >= 1 &&
      data.address.length <= 400
    : validAddress(data.address);
  if (
    !addressValid ||
    typeof data.walletName !== "string" ||
    data.walletName.length < 1 ||
    data.walletName.length > 80 ||
    typeof data.chainId !== "string" ||
    data.chainId.length > 32 ||
    typeof data.chainName !== "string" ||
    data.chainName.length > 80 ||
    typeof data.nativeSymbol !== "string" ||
    data.nativeSymbol.length > 24 ||
    typeof data.nativeBalance !== "string" ||
    data.nativeBalance.length > 64 ||
    typeof data.manual !== "boolean"
  ) {
    return NextResponse.json(
      { error: "Wallet connection details are invalid." },
      { status: 400 },
    );
  }

  const address = manual
    ? (data.address as string)
    : (data.address as string).toLowerCase();
  try {
    await db.runTransaction(async (transaction) => {
      const profile = await transaction.get(profileRef);
      const existing = profile.get("connectedWallet") ?? {};
      const sameWallet =
        typeof existing.address === "string" &&
        existing.address.toLowerCase() === address;

      transaction.set(
        profileRef,
        {
          connectedWallet: {
            address,
            walletName: data.walletName,
            chainId: data.chainId,
            chainName: data.chainName,
            nativeSymbol: data.nativeSymbol,
            nativeBalance: data.nativeBalance,
            manual: data.manual,
            active: true,
            linkedAt: sameWallet
              ? (existing.linkedAt ?? FieldValue.serverTimestamp())
              : FieldValue.serverTimestamp(),
            lastSeenAt: FieldValue.serverTimestamp(),
          },
        },
        { merge: true },
      );
    });

    return NextResponse.json({ saved: true });
  } catch {
    return NextResponse.json(
      { error: "Could not save wallet information." },
      { status: 503 },
    );
  }
}
