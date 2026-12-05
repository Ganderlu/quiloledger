import { NextRequest, NextResponse } from "next/server";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import {
  FirebaseAdminConfigurationError,
  getFirebaseAdminServices,
} from "@/lib/firebase-admin";
import { tradeChains } from "@/lib/trade-tokens";

export const runtime = "nodejs";

// The custodial deposit wallet users send funds to.
export const DEPOSIT_WALLET_ADDRESS =
  "0xe011a321d770e742c83b1310343f196CE3b48783";

export type DepositStatus = "pending" | "confirmed" | "rejected";

export type DepositRequest = {
  id: string;
  amount: string;
  asset: string;
  network: string;
  txHash: string;
  note: string;
  status: DepositStatus;
  createdAt: number;
  reviewedAt?: number;
  reviewedBy?: string;
  reviewNote?: string;
};

type Session =
  | { ok: true; uid: string; email: string }
  | { ok: false; response: NextResponse };

async function resolveSession(request: NextRequest): Promise<Session> {
  const token = request.headers
    .get("authorization")
    ?.match(/^Bearer\s+(.+)$/i)?.[1];

  if (!token || token.length > 8192) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Please sign in to continue." },
        { status: 401 },
      ),
    };
  }

  try {
    const { auth } = getFirebaseAdminServices();
    const decoded = await auth.verifyIdToken(token);
    return { ok: true, uid: decoded.uid, email: decoded.email ?? "" };
  } catch (error) {
    if (error instanceof FirebaseAdminConfigurationError) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Deposit services are not configured on this server." },
          { status: 503 },
        ),
      };
    }
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Your session could not be verified. Please sign in again." },
        { status: 401 },
      ),
    };
  }
}

function serializeRequest(
  id: string,
  data: Record<string, unknown>,
): DepositRequest {
  return {
    id,
    amount: typeof data.amount === "string" ? data.amount : "0",
    asset: typeof data.asset === "string" ? data.asset : "",
    network: typeof data.network === "string" ? data.network : "",
    txHash: typeof data.txHash === "string" ? data.txHash : "",
    note: typeof data.note === "string" ? data.note : "",
    status:
      data.status === "confirmed" || data.status === "rejected"
        ? (data.status as DepositStatus)
        : "pending",
    createdAt:
      data.createdAt &&
      typeof (data.createdAt as Timestamp).toMillis === "function"
        ? (data.createdAt as Timestamp).toMillis()
        : 0,
    reviewedAt:
      data.reviewedAt &&
      typeof (data.reviewedAt as Timestamp).toMillis === "function"
        ? (data.reviewedAt as Timestamp).toMillis()
        : undefined,
    reviewedBy:
      typeof data.reviewedBy === "string" ? data.reviewedBy : undefined,
    reviewNote:
      typeof data.reviewNote === "string" ? data.reviewNote : undefined,
  };
}

export async function GET(request: NextRequest) {
  const session = await resolveSession(request);
  if (!session.ok) return session.response;

  try {
    const { db } = getFirebaseAdminServices();
    const userRef = db.collection("users").doc(session.uid);
    const [userDoc, requestsSnapshot] = await Promise.all([
      userRef.get(),
      userRef
        .collection("depositRequests")
        .orderBy("createdAt", "desc")
        .limit(20)
        .get(),
    ]);

    const balance =
      typeof userDoc.get("balance") === "number"
        ? (userDoc.get("balance") as number)
        : 0;
    const currency =
      typeof userDoc.get("currency") === "string"
        ? (userDoc.get("currency") as string)
        : "";

    const requests = requestsSnapshot.docs.map((document) =>
      serializeRequest(document.id, document.data() as Record<string, unknown>),
    );

    return NextResponse.json(
      { balance, currency, requests },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof FirebaseAdminConfigurationError) {
      return NextResponse.json(
        { error: "Deposit services are not configured on this server." },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: "Could not load your deposit history." },
      { status: 503 },
    );
  }
}

export async function POST(request: NextRequest) {
  const session = await resolveSession(request);
  if (!session.ok) return session.response;

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      throw new Error("Invalid request");
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "The deposit details are invalid." },
      { status: 400 },
    );
  }

  const amount = typeof body.amount === "string" ? body.amount.trim() : "";
  const asset = typeof body.asset === "string" ? body.asset.trim() : "";
  const network = typeof body.network === "string" ? body.network.trim() : "";
  const txHash = typeof body.txHash === "string" ? body.txHash.trim() : "";
  const note = typeof body.note === "string" ? body.note.trim() : "";

  const amountValue = Number(amount);
  if (!amount || Number.isNaN(amountValue) || amountValue <= 0) {
    return NextResponse.json(
      { error: "Enter an amount greater than zero." },
      { status: 400 },
    );
  }
  if (!asset) {
    return NextResponse.json(
      { error: "Select the asset you deposited." },
      { status: 400 },
    );
  }
  const supportedNetworks = Object.values(tradeChains).map(
    (chain) => chain.name,
  );
  if (!supportedNetworks.includes(network)) {
    return NextResponse.json(
      { error: "Select a supported network." },
      { status: 400 },
    );
  }
  if (!/^0x[a-fA-F0-9]{64}$/.test(txHash)) {
    return NextResponse.json(
      {
        error:
          "Enter a valid transaction hash (0x...). It is used to verify your deposit.",
      },
      { status: 400 },
    );
  }

  try {
    const { db } = getFirebaseAdminServices();
    const collectionRef = db
      .collection("users")
      .doc(session.uid)
      .collection("depositRequests");

    const docRef = collectionRef.doc();
    await docRef.set({
      amount,
      asset,
      network,
      txHash: txHash.toLowerCase(),
      note,
      depositAddress: DEPOSIT_WALLET_ADDRESS,
      status: "pending",
      userEmail: session.email,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    const saved = (await docRef.get()).data() as Record<string, unknown>;
    return NextResponse.json(
      { request: serializeRequest(docRef.id, saved) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof FirebaseAdminConfigurationError) {
      return NextResponse.json(
        { error: "Deposit services are not configured on this server." },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: "Could not submit your deposit request." },
      { status: 503 },
    );
  }
}
