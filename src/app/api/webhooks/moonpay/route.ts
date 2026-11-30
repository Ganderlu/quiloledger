import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import {
  FirebaseAdminConfigurationError,
  getFirebaseAdminServices,
} from "@/lib/firebase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 256 * 1024;
const MAX_SIGNATURE_AGE_SECONDS = 5 * 60;
const TRANSACTION_ID_PATTERN = /^[a-zA-Z0-9_-]{1,120}$/;

type PurchaseStatus = "pending" | "confirmed" | "failed";

const statusByProviderStatus: Record<string, PurchaseStatus> = {
  waitingpayment: "pending",
  waitingauthorization: "pending",
  pending: "pending",
  processing: "pending",
  completed: "confirmed",
  failed: "failed",
};

function safeEqual(expected: string, received: string) {
  const expectedBuffer = Buffer.from(expected);
  const receivedBuffer = Buffer.from(received);
  if (expectedBuffer.length !== receivedBuffer.length) return false;
  return timingSafeEqual(expectedBuffer, receivedBuffer);
}

/**
 * Verify the `Moonpay-Signature-V2` header: `t=<unixSeconds>,s=<base64 hmac>`.
 * The signed payload is `${t}.${rawBody}` using the webhook key.
 */
function verifyV2Signature(
  rawBody: string,
  header: string | null,
  webhookKey: string,
) {
  if (!header) return false;
  let timestamp = "";
  let signature = "";
  for (const part of header.split(",")) {
    const [key, ...rest] = part.trim().split("=");
    const value = rest.join("=");
    if (key === "t") timestamp = value;
    else if (key === "s") signature = value;
  }
  if (!timestamp || !signature) return false;

  const ageSeconds = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!Number.isFinite(ageSeconds) || ageSeconds > MAX_SIGNATURE_AGE_SECONDS) {
    return false;
  }

  const expected = createHmac("sha256", webhookKey)
    .update(`${timestamp}.${rawBody}`)
    .digest("base64");
  return safeEqual(expected, signature);
}

/** Legacy `Moonpay-Signature` header: hex HMAC-SHA256 of the raw body. */
function verifyLegacySignature(
  rawBody: string,
  header: string | null,
  webhookKey: string,
) {
  if (!header) return false;
  const expected = createHmac("sha256", webhookKey)
    .update(rawBody)
    .digest("hex");
  return safeEqual(expected, header.trim().toLowerCase());
}

function readTransaction(payload: unknown) {
  if (typeof payload !== "object" || payload === null) return null;
  const data = (payload as Record<string, unknown>).data;
  if (typeof data !== "object" || data === null) return null;
  const record = data as Record<string, unknown>;
  const id =
    typeof record.id === "string" || typeof record.id === "number"
      ? String(record.id).trim()
      : "";
  const status = typeof record.status === "string" ? record.status.trim() : "";
  if (!id || !status) return null;
  const cryptoTransactionId =
    typeof record.cryptoTransactionId === "string"
      ? record.cryptoTransactionId.trim()
      : null;
  return { id, status, cryptoTransactionId };
}

export async function POST(request: NextRequest) {
  const webhookKey = process.env.MOONPAY_WEBHOOK_KEY;
  if (!webhookKey) {
    return NextResponse.json(
      { error: "MoonPay webhooks are not configured on this server." },
      { status: 503 },
    );
  }

  const rawBody = await request.text();
  if (!rawBody || rawBody.length > MAX_BODY_BYTES) {
    return NextResponse.json(
      { error: "The webhook payload is invalid." },
      { status: 400 },
    );
  }

  const v2 = request.headers.get("moonpay-signature-v2");
  const legacy = request.headers.get("moonpay-signature");
  const verified = v2
    ? verifyV2Signature(rawBody, v2, webhookKey)
    : verifyLegacySignature(rawBody, legacy, webhookKey);
  if (!verified) {
    return NextResponse.json(
      { error: "The webhook signature could not be verified." },
      { status: 401 },
    );
  }

  let event: unknown;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { error: "The webhook payload is not valid JSON." },
      { status: 400 },
    );
  }

  const transaction = readTransaction(event);
  if (!transaction || !TRANSACTION_ID_PATTERN.test(transaction.id)) {
    // Signature was valid but there is nothing we can attribute to a purchase.
    return NextResponse.json(
      { received: true, matched: 0 },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const status =
    statusByProviderStatus[transaction.status.toLowerCase()] ?? "pending";

  try {
    const { db } = getFirebaseAdminServices();
    const mappingRef = db
      .collection("moonpayTransactions")
      .doc(transaction.id);
    const mapping = await mappingRef.get();
    const uid = mapping.get("uid");
    const transactionId = mapping.get("transactionId");

    await mappingRef.set(
      {
        moonpayStatus: status,
        providerStatus: transaction.status,
        verification: "moonpay_webhook_verified",
        cryptoTransactionId: transaction.cryptoTransactionId ?? null,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    let matched = 0;
    if (
      typeof uid === "string" &&
      uid &&
      typeof transactionId === "string" &&
      TRANSACTION_ID_PATTERN.test(transactionId)
    ) {
      await db
        .collection("users")
        .doc(uid)
        .collection("walletTransactions")
        .doc(`moonpay-${transactionId}`)
        .set(
          {
            status,
            providerStatus: transaction.status,
            verification: "moonpay_webhook_verified",
            cryptoTransactionId: transaction.cryptoTransactionId ?? null,
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true },
        );
      matched = 1;
    }

    return NextResponse.json(
      { received: true, matched },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof FirebaseAdminConfigurationError) {
      return NextResponse.json(
        { error: "Purchase history is not configured on this server." },
        { status: 503 },
      );
    }
    console.error("MoonPay webhook processing failed:", error);
    // Return 500 so MoonPay retries the delivery.
    return NextResponse.json(
      { error: "Could not record this MoonPay transaction update." },
      { status: 500 },
    );
  }
}
