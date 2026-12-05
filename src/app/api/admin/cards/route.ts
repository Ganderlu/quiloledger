import { FieldValue } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/admin-auth";
import { getFirebaseAdminServices } from "@/lib/firebase-admin";

export const runtime = "nodejs";

const collection = "virtualCards";
const pageSize = 30;

function generateCardNumber() {
  let digits = "4821";
  for (let index = 0; index < 12; index += 1) {
    digits += Math.floor(Math.random() * 10);
  }
  return digits;
}

function generateExpiry() {
  const now = new Date();
  const month = `${now.getMonth() + 1}`.padStart(2, "0");
  const year = `${(now.getFullYear() + 3) % 100}`.padStart(2, "0");
  return `${month}/${year}`;
}

function generateCvv() {
  return `${Math.floor(100 + Math.random() * 900)}`;
}

export async function GET(request: Request) {
  const authorization = await authorizeAdmin(request);
  if (!authorization.ok) {
    return NextResponse.json(
      { error: authorization.error },
      { status: authorization.status },
    );
  }

  const cursor = new URL(request.url).searchParams.get("cursor");
  if (cursor && (cursor.length > 128 || cursor.includes("/"))) {
    return NextResponse.json({ error: "Invalid page cursor." }, { status: 400 });
  }

  try {
    const { auth, db } = getFirebaseAdminServices();
    const cardsCollection = db.collection(collection);
    let query = cardsCollection.orderBy("createdAt", "desc").limit(pageSize + 1);
    if (cursor) {
      const cursorDoc = await cardsCollection.doc(cursor).get();
      if (!cursorDoc.exists) {
        return NextResponse.json(
          { error: "This page is no longer available. Refresh the list." },
          { status: 400 },
        );
      }
      query = query.startAfter(cursorDoc);
    }

    const snapshot = await query.get();
    const hasMore = snapshot.docs.length > pageSize;
    const documents = snapshot.docs.slice(0, pageSize);

    const authResult = documents.length
      ? await auth.getUsers(documents.map((document) => ({ uid: document.id })))
      : { users: [] };
    const accountsByUid = new Map(
      authResult.users.map((account) => [account.uid, account]),
    );

    const cards = documents.map((document) => {
      const data = document.data();
      const account = accountsByUid.get(document.id);
      const createdAt = data.createdAt?.toDate?.();
      return {
        uid: document.id,
        cardholderName:
          typeof data.cardholderName === "string"
            ? data.cardholderName
            : account?.displayName ?? "Quilox member",
        email: account?.email ?? "",
        last4:
          typeof data.last4 === "string"
            ? data.last4
            : typeof data.cardNumber === "string"
              ? data.cardNumber.slice(-4)
              : "",
        expiry: typeof data.expiry === "string" ? data.expiry : "",
        brand: "Quilox",
        currency: typeof data.currency === "string" ? data.currency : "USD",
        frozen: data.frozen === true,
        createdAt: createdAt instanceof Date ? createdAt.toISOString() : null,
      };
    });

    return NextResponse.json(
      {
        cards,
        nextCursor: hasMore
          ? (documents[documents.length - 1]?.id ?? null)
          : null,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { error: "Could not load virtual cards from Firestore." },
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

  let body: { uid?: unknown; action?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const uid = typeof body.uid === "string" ? body.uid : "";
  const action = body.action;
  if (
    !uid ||
    uid.length > 128 ||
    uid.includes("/") ||
    (action !== "freeze" &&
      action !== "unfreeze" &&
      action !== "regenerate")
  ) {
    return NextResponse.json(
      { error: "Choose a valid card action." },
      { status: 400 },
    );
  }

  try {
    const { db } = getFirebaseAdminServices();
    const cardRef = db.collection(collection).doc(uid);
    const existing = await cardRef.get();
    if (!existing.exists) {
      return NextResponse.json(
        { error: "This virtual card no longer exists." },
        { status: 404 },
      );
    }

    const update: Record<string, unknown> = {
      updatedAt: FieldValue.serverTimestamp(),
    };
    if (action === "freeze" || action === "unfreeze") {
      update.frozen = action === "freeze";
    } else {
      const cardNumber = generateCardNumber();
      update.cardNumber = cardNumber;
      update.last4 = cardNumber.slice(-4);
      update.expiry = generateExpiry();
      update.cvv = generateCvv();
      update.frozen = false;
    }

    await cardRef.set(update, { merge: true });
    const updated = await cardRef.get();
    const data = updated.data() ?? {};
    return NextResponse.json({
      uid,
      last4: typeof data.last4 === "string" ? data.last4 : "",
      expiry: typeof data.expiry === "string" ? data.expiry : "",
      frozen: data.frozen === true,
    });
  } catch {
    return NextResponse.json(
      { error: "Could not update this virtual card. Please try again." },
      { status: 503 },
    );
  }
}

export async function DELETE(request: Request) {
  const authorization = await authorizeAdmin(request);
  if (!authorization.ok) {
    return NextResponse.json(
      { error: authorization.error },
      { status: authorization.status },
    );
  }

  const uid = new URL(request.url).searchParams.get("uid") ?? "";
  if (!uid || uid.length > 128 || uid.includes("/")) {
    return NextResponse.json(
      { error: "Choose a valid virtual card." },
      { status: 400 },
    );
  }

  try {
    const { db } = getFirebaseAdminServices();
    const cardRef = db.collection(collection).doc(uid);
    const existing = await cardRef.get();
    if (!existing.exists) {
      return NextResponse.json(
        { error: "This virtual card no longer exists." },
        { status: 404 },
      );
    }
    await cardRef.delete();
    return NextResponse.json({ uid, deleted: true });
  } catch {
    return NextResponse.json(
      { error: "Could not delete this virtual card. Please try again." },
      { status: 503 },
    );
  }
}
