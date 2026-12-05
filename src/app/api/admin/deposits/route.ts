import { FieldValue } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/admin-auth";
import {
  AdminCursorError,
  collectSubcollection,
  loadUserBatch,
  optionalString,
  timestampToMillis,
} from "@/lib/admin-fanout";
import { getFirebaseAdminServices } from "@/lib/firebase-admin";

export const runtime = "nodejs";

type DepositStatus = "pending" | "confirmed" | "rejected";

function readStatus(value: unknown): DepositStatus {
  return value === "confirmed" || value === "rejected" ? value : "pending";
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
  const statusFilter = params.get("status");
  if (cursor && (cursor.length > 128 || cursor.includes("/"))) {
    return NextResponse.json({ error: "Invalid page cursor." }, { status: 400 });
  }

  try {
    const batch = await loadUserBatch(cursor);
    const entries = await collectSubcollection(
      batch.users,
      "depositRequests",
      20,
    );

    const deposits = entries
      .map((entry) => ({
        id: entry.id,
        uid: entry.uid,
        userName: entry.profile.fullName,
        userEmail: entry.profile.email,
        amount: typeof entry.data.amount === "string" ? entry.data.amount : "0",
        asset: typeof entry.data.asset === "string" ? entry.data.asset : "",
        network: typeof entry.data.network === "string" ? entry.data.network : "",
        txHash: typeof entry.data.txHash === "string" ? entry.data.txHash : "",
        note: typeof entry.data.note === "string" ? entry.data.note : "",
        status: readStatus(entry.data.status),
        createdAt: timestampToMillis(entry.data.createdAt),
        reviewedAt: entry.data.reviewedAt
          ? timestampToMillis(entry.data.reviewedAt)
          : undefined,
        reviewedBy: optionalString(entry.data.reviewedBy),
        reviewNote: optionalString(entry.data.reviewNote),
      }))
      .filter((entry) => !statusFilter || entry.status === statusFilter)
      .sort((a, b) => b.createdAt - a.createdAt);

    return NextResponse.json(
      { deposits, nextCursor: batch.nextCursor },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof AdminCursorError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json(
      { error: "Could not load deposit requests from Firestore." },
      { status: 503 },
    );
  }
}

export async function PATCH(request: Request) {
  const authorization = await authorizeAdmin(request);
  if (!authorization.ok) {
    return NextResponse.json(
      { error: authorization.error },
      { status: authorization.status },
    );
  }

  let body: { uid?: unknown; id?: unknown; status?: unknown; reviewNote?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const uid = typeof body.uid === "string" ? body.uid : "";
  const id = typeof body.id === "string" ? body.id : "";
  const status = body.status;
  const reviewNote =
    typeof body.reviewNote === "string" ? body.reviewNote.trim().slice(0, 500) : "";

  if (
    !uid ||
    uid.length > 128 ||
    uid.includes("/") ||
    !id ||
    id.length > 128 ||
    id.includes("/") ||
    (status !== "pending" && status !== "confirmed" && status !== "rejected")
  ) {
    return NextResponse.json(
      { error: "Choose a valid deposit decision." },
      { status: 400 },
    );
  }

  try {
    const { db } = getFirebaseAdminServices();
    const depositRef = db
      .collection("users")
      .doc(uid)
      .collection("depositRequests")
      .doc(id);
    const deposit = await depositRef.get();
    if (!deposit.exists) {
      return NextResponse.json(
        { error: "This deposit request no longer exists." },
        { status: 404 },
      );
    }

    await depositRef.update({
      status,
      reviewNote,
      reviewedBy: authorization.email,
      updatedAt: FieldValue.serverTimestamp(),
      reviewedAt:
        status === "pending" ? null : FieldValue.serverTimestamp(),
    });

    return NextResponse.json({ id, uid, status });
  } catch {
    return NextResponse.json(
      { error: "Could not update this deposit request. Please try again." },
      { status: 503 },
    );
  }
}
