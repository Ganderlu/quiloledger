import { NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/admin-auth";
import {
  AdminCursorError,
  collectSubcollection,
  loadUserBatch,
  optionalString,
  timestampToMillis,
} from "@/lib/admin-fanout";

export const runtime = "nodejs";

function readType(value: unknown): "buy" | "send" | "receive" {
  if (value === "buy" || value === "send") return value;
  return "receive";
}

export async function GET(request: Request) {
  const authorization = await authorizeAdmin(request);
  if (!authorization.ok) {
    return NextResponse.json(
      { error: authorization.error },
      { status: authorization.status },
    );
  }

  const params = new URL(request.url).searchParams;
  const cursor = params.get("cursor");
  const typeFilter = params.get("type");
  if (cursor && (cursor.length > 128 || cursor.includes("/"))) {
    return NextResponse.json(
      { error: "Invalid page cursor." },
      { status: 400 },
    );
  }

  try {
    const batch = await loadUserBatch(cursor);
    const entries = await collectSubcollection(
      batch.users,
      "walletTransactions",
      20,
    );

    const transactions = entries
      .map((entry) => {
        const type = readType(entry.data.type);
        const cryptoAmount =
          type === "buy"
            ? typeof entry.data.cryptoAmount === "number"
              ? entry.data.cryptoAmount
              : Number(entry.data.cryptoAmount ?? 0)
            : undefined;
        const fiatAmount =
          type === "buy"
            ? typeof entry.data.fiatAmount === "number"
              ? entry.data.fiatAmount
              : Number(entry.data.fiatAmount ?? 0)
            : undefined;
        return {
          id: entry.id,
          uid: entry.uid,
          userName: entry.profile.fullName,
          userEmail: entry.profile.email,
          type,
          status:
            typeof entry.data.status === "string"
              ? entry.data.status
              : "pending",
          assetCode:
            typeof entry.data.assetCode === "string"
              ? entry.data.assetCode
              : "",
          chainId: entry.data.chainId === 8453 ? 8453 : 1,
          hash: typeof entry.data.hash === "string" ? entry.data.hash : "",
          amount:
            type === "buy"
              ? cryptoAmount !== undefined && Number.isFinite(cryptoAmount)
                ? String(cryptoAmount)
                : ""
              : typeof entry.data.amount === "string"
                ? entry.data.amount
                : "",
          fiatAmount:
            fiatAmount !== undefined && Number.isFinite(fiatAmount)
              ? fiatAmount
              : undefined,
          fiatCurrency: optionalString(entry.data.fiatCurrency),
          provider: optionalString(entry.data.provider),
          networkCode: optionalString(entry.data.networkCode),
          providerTransactionId: optionalString(
            entry.data.providerTransactionId,
          ),
          providerStatus: optionalString(entry.data.providerStatus),
          verification: optionalString(entry.data.verification),
          cryptoTransactionId: optionalString(entry.data.cryptoTransactionId),
          walletAddress: optionalString(entry.data.walletAddress),
          counterpartyAddress: optionalString(entry.data.counterpartyAddress),
          createdAt: timestampToMillis(entry.data.createdAt),
        };
      })
      .filter((entry) => !typeFilter || entry.type === typeFilter)
      .sort((a, b) => b.createdAt - a.createdAt);

    return NextResponse.json(
      { transactions, nextCursor: batch.nextCursor },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof AdminCursorError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json(
      { error: "Could not load wallet activity from Firestore." },
      { status: 503 },
    );
  }
}
