import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { authorizeAdmin } from "@/lib/admin-auth";
import { timestampToMillis } from "@/lib/admin-fanout";
import {
  FirebaseAdminConfigurationError,
  getFirebaseAdminServices,
} from "@/lib/firebase-admin";

export const runtime = "nodejs";

const MAX_REASON = 300;
const AUDIT_COLLECTION = "adminAuditLog";

type AdminIdentity = { uid: string; email: string };

function readText(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

/** Returns a trimmed reason when it is valid (3–300 chars), otherwise "". */
function readReason(value: unknown) {
  const reason = readText(value, MAX_REASON);
  return reason.length >= 3 ? reason : "";
}

async function recordAudit(
  db: ReturnType<typeof getFirebaseAdminServices>["db"],
  uid: string,
  admin: AdminIdentity,
  entry: {
    action: string;
    entity: "profile" | "wallet";
    summary: string;
    reason: string;
    changes?: Record<string, { from: string; to: string }>;
  },
) {
  await db
    .collection("users")
    .doc(uid)
    .collection(AUDIT_COLLECTION)
    .add({
      action: entry.action,
      entity: entry.entity,
      summary: entry.summary,
      reason: entry.reason,
      changes: entry.changes ?? null,
      adminUid: admin.uid,
      adminEmail: admin.email,
      createdAt: FieldValue.serverTimestamp(),
    });
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ uid: string }> },
) {
  const authorization = await authorizeAdmin(request);
  if (!authorization.ok) {
    return NextResponse.json(
      { error: authorization.error },
      { status: authorization.status },
    );
  }

  const { uid } = await params;
  if (!uid || uid.length > 128 || uid.includes("/")) {
    return NextResponse.json({ error: "Invalid user." }, { status: 400 });
  }

  try {
    const { auth, db } = getFirebaseAdminServices();
    const userRef = db.collection("users").doc(uid);

    const [profileDoc, account] = await Promise.all([
      userRef.get(),
      auth.getUser(uid).catch(() => null),
    ]);

    if (!profileDoc.exists && !account) {
      return NextResponse.json(
        { error: "This user could not be found." },
        { status: 404 },
      );
    }

    const profileData = profileDoc.data() ?? {};
    const profileCreatedAt = profileData.createdAt?.toDate?.();

    const [
      depositCount,
      tradeCount,
      transactionCount,
      cardDoc,
      depositDocs,
      tradeDocs,
      transactionDocs,
      adjustmentsDocs,
      auditDocs,
    ] = await Promise.all([
      userRef.collection("depositRequests").count().get(),
      userRef.collection("tradeHistory").count().get(),
      userRef.collection("walletTransactions").count().get(),
      db.collection("virtualCards").doc(uid).get(),
      userRef
        .collection("depositRequests")
        .orderBy("createdAt", "desc")
        .limit(5)
        .get(),
      userRef
        .collection("tradeHistory")
        .orderBy("createdAt", "desc")
        .limit(5)
        .get(),
      userRef
        .collection("walletTransactions")
        .orderBy("createdAt", "desc")
        .limit(50)
        .get(),
      userRef
        .collection("adminBalanceAdjustments")
        .orderBy("createdAt", "desc")
        .limit(5)
        .get(),
      userRef
        .collection(AUDIT_COLLECTION)
        .orderBy("createdAt", "desc")
        .limit(10)
        .get(),
    ]);

    const cardData = cardDoc.exists ? cardDoc.data() : null;

    return NextResponse.json(
      {
        profile: {
          uid,
          fullName:
            typeof profileData.fullName === "string"
              ? profileData.fullName
              : (account?.displayName ?? "Quilox member"),
          email:
            typeof profileData.email === "string"
              ? profileData.email
              : (account?.email ?? ""),
          country:
            typeof profileData.country === "string" ? profileData.country : "",
          countryCode:
            typeof profileData.countryCode === "string"
              ? profileData.countryCode
              : "",
          currency:
            typeof profileData.currency === "string"
              ? profileData.currency
              : "",
          balance:
            typeof profileData.balance === "number" ? profileData.balance : 0,
          connectedWallet: profileData.connectedWallet
            ? {
                address:
                  typeof profileData.connectedWallet.address === "string"
                    ? profileData.connectedWallet.address
                    : "",
                walletName:
                  typeof profileData.connectedWallet.walletName === "string"
                    ? profileData.connectedWallet.walletName
                    : "Wallet",
                chainName:
                  typeof profileData.connectedWallet.chainName === "string"
                    ? profileData.connectedWallet.chainName
                    : "",
                chainId:
                  typeof profileData.connectedWallet.chainId === "string"
                    ? profileData.connectedWallet.chainId
                    : "",
                nativeSymbol:
                  typeof profileData.connectedWallet.nativeSymbol === "string"
                    ? profileData.connectedWallet.nativeSymbol
                    : "",
                nativeBalance:
                  typeof profileData.connectedWallet.nativeBalance === "string"
                    ? profileData.connectedWallet.nativeBalance
                    : "",
                manual: profileData.connectedWallet.manual === true,
                linkedAt: timestampToMillis(
                  profileData.connectedWallet.linkedAt,
                ),
                lastSeenAt: timestampToMillis(
                  profileData.connectedWallet.lastSeenAt,
                ),
              }
            : null,
          createdAt:
            profileCreatedAt instanceof Date
              ? profileCreatedAt.toISOString()
              : null,
        },
        account: account
          ? {
              email: account.email ?? "",
              displayName: account.displayName ?? "",
              emailVerified: account.emailVerified,
              disabled: account.disabled,
              createdAt: account.metadata.creationTime ?? null,
              lastSignIn: account.metadata.lastSignInTime ?? null,
              providers: account.providerData.map(
                (provider) => provider.providerId,
              ),
            }
          : null,
        card: cardData
          ? {
              last4:
                typeof cardData.last4 === "string"
                  ? cardData.last4
                  : typeof cardData.cardNumber === "string"
                    ? cardData.cardNumber.slice(-4)
                    : "",
              expiry:
                typeof cardData.expiry === "string" ? cardData.expiry : "",
              brand: "Quilox",
              currency:
                typeof cardData.currency === "string"
                  ? cardData.currency
                  : "USD",
              frozen: cardData.frozen === true,
              createdAt:
                cardData.createdAt?.toDate?.() instanceof Date
                  ? (cardData.createdAt.toDate() as Date).toISOString()
                  : null,
            }
          : null,
        counts: {
          deposits: depositCount.data().count,
          trades: tradeCount.data().count,
          transactions: transactionCount.data().count,
        },
        recentDeposits: depositDocs.docs.map((document) => {
          const data = document.data();
          return {
            id: document.id,
            asset: typeof data.asset === "string" ? data.asset : "",
            network: typeof data.network === "string" ? data.network : "",
            amount: typeof data.amount === "string" ? data.amount : "0",
            status:
              data.status === "confirmed" || data.status === "rejected"
                ? data.status
                : "pending",
            createdAt: timestampToMillis(data.createdAt),
          };
        }),
        recentTrades: tradeDocs.docs.map((document) => {
          const data = document.data();
          return {
            id: document.id,
            action: data.action === "sell" ? "sell" : "swap",
            fromSymbol:
              typeof data.fromSymbol === "string" ? data.fromSymbol : "",
            toSymbol: typeof data.toSymbol === "string" ? data.toSymbol : "",
            amountIn: typeof data.amountIn === "string" ? data.amountIn : "",
            amountOut: typeof data.amountOut === "string" ? data.amountOut : "",
            status:
              data.status === "confirmed" || data.status === "failed"
                ? data.status
                : "pending",
            createdAt: timestampToMillis(data.createdAt),
          };
        }),
        recentTransactions: transactionDocs.docs.slice(0, 5).map((document) => {
          const data = document.data();
          return {
            id: document.id,
            type:
              data.type === "buy"
                ? "buy"
                : data.type === "send"
                  ? "send"
                  : "receive",
            assetCode: typeof data.assetCode === "string" ? data.assetCode : "",
            amount:
              typeof data.amount === "string"
                ? data.amount
                : typeof data.cryptoAmount === "number"
                  ? String(data.cryptoAmount)
                  : "",
            status: typeof data.status === "string" ? data.status : "pending",
            createdAt: timestampToMillis(data.createdAt),
          };
        }),
        recentPurchases: transactionDocs.docs
          .filter((document) => document.get("type") === "buy")
          .slice(0, 5)
          .map((document) => {
            const data = document.data();
            return {
              id: document.id,
              assetCode:
                typeof data.assetCode === "string" ? data.assetCode : "",
              networkCode:
                typeof data.networkCode === "string" ? data.networkCode : "",
              cryptoAmount:
                typeof data.cryptoAmount === "number"
                  ? data.cryptoAmount
                  : Number(data.cryptoAmount ?? 0),
              fiatAmount:
                typeof data.fiatAmount === "number"
                  ? data.fiatAmount
                  : Number(data.fiatAmount ?? 0),
              fiatCurrency:
                typeof data.fiatCurrency === "string" ? data.fiatCurrency : "",
              walletAddress:
                typeof data.walletAddress === "string"
                  ? data.walletAddress
                  : "",
              provider:
                typeof data.provider === "string" ? data.provider : "moonpay",
              providerTransactionId:
                typeof data.providerTransactionId === "string"
                  ? data.providerTransactionId
                  : "",
              cryptoTransactionId:
                typeof data.cryptoTransactionId === "string"
                  ? data.cryptoTransactionId
                  : "",
              providerStatus:
                typeof data.providerStatus === "string"
                  ? data.providerStatus
                  : "",
              verification:
                typeof data.verification === "string"
                  ? data.verification
                  : "unverified",
              status:
                typeof data.status === "string" ? data.status : "reported",
              createdAt: timestampToMillis(data.createdAt),
            };
          }),
        balanceAdjustments: adjustmentsDocs.docs.map((document) => {
          const data = document.data();
          return {
            id: document.id,
            direction: data.direction === "subtract" ? "subtract" : "add",
            amount: typeof data.amount === "number" ? data.amount : 0,
            previousBalance:
              typeof data.previousBalance === "number"
                ? data.previousBalance
                : 0,
            newBalance:
              typeof data.newBalance === "number" ? data.newBalance : 0,
            reason: typeof data.reason === "string" ? data.reason : "",
            adminEmail:
              typeof data.adminEmail === "string" ? data.adminEmail : "",
            createdAt: timestampToMillis(data.createdAt),
          };
        }),
        auditLog: auditDocs.docs.map((document) => {
          const data = document.data();
          return {
            id: document.id,
            action: typeof data.action === "string" ? data.action : "",
            summary: typeof data.summary === "string" ? data.summary : "",
            reason: typeof data.reason === "string" ? data.reason : "",
            adminEmail:
              typeof data.adminEmail === "string" ? data.adminEmail : "",
            createdAt: timestampToMillis(data.createdAt),
          };
        }),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof FirebaseAdminConfigurationError) {
      return NextResponse.json(
        { error: "Admin database access is not configured on this server." },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: "Could not load this user's account." },
      { status: 503 },
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ uid: string }> },
) {
  const authorization = await authorizeAdmin(request);
  if (!authorization.ok) {
    return NextResponse.json(
      { error: authorization.error },
      { status: authorization.status },
    );
  }

  const { uid } = await params;
  if (!uid || uid.length > 128 || uid.includes("/")) {
    return NextResponse.json({ error: "Invalid user." }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const admin: AdminIdentity = {
    uid: authorization.uid,
    email: authorization.email,
  };

  switch (body.action) {
    case "update-profile":
      return updateProfile(admin, uid, body);
    case "update-wallet":
      return updateWallet(admin, uid, body);
    case "clear-wallet":
      return clearWallet(admin, uid, body);
    case "adjust-balance":
      return adjustBalance(admin, uid, body);
    default:
      return NextResponse.json(
        { error: "Choose a valid user account action." },
        { status: 400 },
      );
  }
}

async function adjustBalance(
  admin: AdminIdentity,
  uid: string,
  body: Record<string, unknown>,
) {
  const direction = body.direction;
  const amount = Number(body.amount);
  const reason = readReason(body.reason);
  if (
    (direction !== "add" && direction !== "subtract") ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    amount > 1_000_000_000 ||
    Math.abs(Math.round(amount * 100) - amount * 100) > 0.000001 ||
    !reason
  ) {
    return NextResponse.json(
      { error: "Enter a valid amount and a reason (3–300 characters)." },
      { status: 400 },
    );
  }

  try {
    const { db } = getFirebaseAdminServices();
    const userRef = db.collection("users").doc(uid);
    const adjustmentRef = userRef.collection("adminBalanceAdjustments").doc();
    const result = await db.runTransaction(async (transaction) => {
      const user = await transaction.get(userRef);
      if (!user.exists) return null;

      const previousBalance =
        typeof user.get("balance") === "number" ? user.get("balance") : 0;
      const newBalance =
        direction === "add"
          ? previousBalance + amount
          : previousBalance - amount;
      if (!Number.isFinite(newBalance) || newBalance < 0) {
        throw new Error("INSUFFICIENT_BALANCE");
      }

      transaction.set(
        userRef,
        { balance: newBalance, balanceUpdatedAt: FieldValue.serverTimestamp() },
        { merge: true },
      );
      transaction.create(adjustmentRef, {
        direction,
        amount,
        previousBalance,
        newBalance,
        reason,
        adminUid: admin.uid,
        adminEmail: admin.email,
        createdAt: FieldValue.serverTimestamp(),
      });
      return { previousBalance, newBalance, id: adjustmentRef.id };
    });

    if (!result) {
      return NextResponse.json(
        { error: "This user profile could not be found." },
        { status: 404 },
      );
    }

    return NextResponse.json({
      uid,
      balance: result.newBalance,
      adjustment: {
        id: result.id,
        direction,
        amount,
        previousBalance: result.previousBalance,
        newBalance: result.newBalance,
        reason,
        adminEmail: admin.email,
        createdAt: Date.now(),
      },
    });
  } catch (error) {
    if (error instanceof Error && error.message === "INSUFFICIENT_BALANCE") {
      return NextResponse.json(
        {
          error:
            "The subtraction is greater than this user’s current total value.",
        },
        { status: 400 },
      );
    }
    return NextResponse.json(
      { error: "Could not adjust this user’s total value. Please try again." },
      { status: 503 },
    );
  }
}

async function updateProfile(
  admin: AdminIdentity,
  uid: string,
  body: Record<string, unknown>,
) {
  const fullName = readText(body.fullName, 80);
  const country = readText(body.country, 60);
  const countryCode = readText(body.countryCode, 8);
  const currency = readText(body.currency, 8);
  const reason = readReason(body.reason);
  if (fullName.length < 2) {
    return NextResponse.json(
      { error: "Enter the member’s full name." },
      { status: 400 },
    );
  }
  if (!reason) {
    return NextResponse.json(
      { error: "Add a short reason (3–300 characters)." },
      { status: 400 },
    );
  }

  try {
    const { db } = getFirebaseAdminServices();
    const userRef = db.collection("users").doc(uid);
    const snapshot = await userRef.get();
    const existing = snapshot.data() ?? {};
    const changes: Record<string, { from: string; to: string }> = {};
    const updates: Record<string, unknown> = {
      updatedAt: FieldValue.serverTimestamp(),
    };
    const fields: [string, string][] = [
      ["fullName", fullName],
      ["country", country],
      ["countryCode", countryCode],
      ["currency", currency],
    ];
    for (const [key, value] of fields) {
      const previous = typeof existing[key] === "string" ? existing[key] : "";
      if (previous !== value) changes[key] = { from: previous, to: value };
      updates[key] = value;
    }
    if (!Object.keys(changes).length) {
      return NextResponse.json(
        { error: "There are no changes to save." },
        { status: 400 },
      );
    }

    await userRef.set(updates, { merge: true });
    await recordAudit(db, uid, admin, {
      action: "update-profile",
      entity: "profile",
      summary: `Updated profile (${Object.keys(changes).join(", ")})`,
      reason,
      changes,
    });

    return NextResponse.json({
      uid,
      profile: { fullName, country, countryCode, currency },
    });
  } catch {
    return NextResponse.json(
      { error: "Could not update this profile. Please try again." },
      { status: 503 },
    );
  }
}

async function updateWallet(
  admin: AdminIdentity,
  uid: string,
  body: Record<string, unknown>,
) {
  const address = readText(body.address, 400);
  const walletName = readText(body.walletName, 80);
  const chainName = readText(body.chainName, 80);
  const nativeSymbol = readText(body.nativeSymbol, 24);
  const nativeBalance = readText(body.nativeBalance, 64);
  const reason = readReason(body.reason);
  if (!address) {
    return NextResponse.json(
      { error: "Enter the wallet address or note." },
      { status: 400 },
    );
  }
  if (!reason) {
    return NextResponse.json(
      { error: "Add a short reason (3–300 characters)." },
      { status: 400 },
    );
  }

  try {
    const { db } = getFirebaseAdminServices();
    const userRef = db.collection("users").doc(uid);
    const snapshot = await userRef.get();
    const current = snapshot.exists ? snapshot.get("connectedWallet") : null;
    const existing =
      current && typeof current === "object"
        ? (current as Record<string, unknown>)
        : null;
    const previousAddress =
      existing && typeof existing.address === "string" ? existing.address : "";

    await userRef.set(
      {
        connectedWallet: {
          address,
          walletName:
            walletName ||
            (existing && typeof existing.walletName === "string"
              ? existing.walletName
              : "Wallet"),
          chainName:
            chainName ||
            (existing && typeof existing.chainName === "string"
              ? existing.chainName
              : ""),
          chainId:
            existing && typeof existing.chainId === "string"
              ? existing.chainId
              : "",
          nativeSymbol:
            nativeSymbol ||
            (existing && typeof existing.nativeSymbol === "string"
              ? existing.nativeSymbol
              : ""),
          nativeBalance:
            nativeBalance ||
            (existing && typeof existing.nativeBalance === "string"
              ? existing.nativeBalance
              : ""),
          manual: existing ? existing.manual === true : true,
          linkedAt: existing?.linkedAt ?? FieldValue.serverTimestamp(),
          lastSeenAt: FieldValue.serverTimestamp(),
        },
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    await recordAudit(db, uid, admin, {
      action: "update-wallet",
      entity: "wallet",
      summary: existing
        ? "Updated the saved wallet details"
        : "Added a wallet record",
      reason,
      changes: { address: { from: previousAddress, to: address } },
    });

    return NextResponse.json({ uid, updated: true });
  } catch {
    return NextResponse.json(
      { error: "Could not update this wallet. Please try again." },
      { status: 503 },
    );
  }
}

async function clearWallet(
  admin: AdminIdentity,
  uid: string,
  body: Record<string, unknown>,
) {
  const reason = readReason(body.reason);
  if (!reason) {
    return NextResponse.json(
      { error: "Add a short reason (3–300 characters)." },
      { status: 400 },
    );
  }

  try {
    const { db } = getFirebaseAdminServices();
    const userRef = db.collection("users").doc(uid);
    const snapshot = await userRef.get();
    if (!snapshot.exists || !snapshot.get("connectedWallet")) {
      return NextResponse.json(
        { error: "This member has no saved wallet to clear." },
        { status: 404 },
      );
    }

    await userRef.set(
      {
        connectedWallet: FieldValue.delete(),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    await recordAudit(db, uid, admin, {
      action: "clear-wallet",
      entity: "wallet",
      summary: "Cleared the saved wallet record",
      reason,
    });

    return NextResponse.json({ uid, cleared: true });
  } catch {
    return NextResponse.json(
      { error: "Could not clear this wallet. Please try again." },
      { status: 503 },
    );
  }
}
