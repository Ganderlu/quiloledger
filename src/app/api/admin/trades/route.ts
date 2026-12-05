import { NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/admin-auth";
import {
  AdminCursorError,
  collectSubcollection,
  loadUserBatch,
  timestampToMillis,
} from "@/lib/admin-fanout";

export const runtime = "nodejs";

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
  const statusFilter = params.get("status");
  if (cursor && (cursor.length > 128 || cursor.includes("/"))) {
    return NextResponse.json(
      { error: "Invalid page cursor." },
      { status: 400 },
    );
  }

  try {
    const batch = await loadUserBatch(cursor);
    const entries = await collectSubcollection(batch.users, "tradeHistory", 20);

    const trades = entries
      .map((entry) => ({
        id: entry.id,
        uid: entry.uid,
        userName: entry.profile.fullName,
        userEmail: entry.profile.email,
        hash: typeof entry.data.hash === "string" ? entry.data.hash : "",
        chainId: entry.data.chainId === 8453 ? 8453 : 1,
        action: entry.data.action === "sell" ? "sell" : "swap",
        fromSymbol:
          typeof entry.data.fromSymbol === "string"
            ? entry.data.fromSymbol
            : "",
        toSymbol:
          typeof entry.data.toSymbol === "string" ? entry.data.toSymbol : "",
        amountIn:
          typeof entry.data.amountIn === "string" ? entry.data.amountIn : "",
        amountOut:
          typeof entry.data.amountOut === "string" ? entry.data.amountOut : "",
        status:
          entry.data.status === "confirmed" || entry.data.status === "failed"
            ? entry.data.status
            : "pending",
        createdAt: timestampToMillis(entry.data.createdAt),
      }))
      .filter((entry) => !statusFilter || entry.status === statusFilter)
      .sort((a, b) => b.createdAt - a.createdAt);

    return NextResponse.json(
      { trades, nextCursor: batch.nextCursor },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof AdminCursorError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json(
      { error: "Could not load trade history from Firestore." },
      { status: 503 },
    );
  }
}
