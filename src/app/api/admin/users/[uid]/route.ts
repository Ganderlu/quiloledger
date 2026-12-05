import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { authorizeAdmin } from "@/lib/admin-auth";
import { timestampToMillis } from "@/lib/admin-fanout";
import {
  FirebaseAdminConfigurationError,
  getFirebaseAdminServices,
} from "@/lib/firebase-admin";

export const runtime = "nodejs";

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

  let body: { direction?: unknown; amount?: unknown; reason?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const direction = body.direction;
  const amount = Number(body.amount);
  const reason = typeof body.reason === "string" ? body.reason.trim() : "";
  if (
    (direction !== "add" && direction !== "subtract") ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    amount > 1_000_000_000 ||
    Math.abs(Math.round(amount * 100) - amount * 100) > 0.000001 ||
    reason.length < 3 ||
    reason.length > 300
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
        adminUid: authorization.uid,
        adminEmail: authorization.email,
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
        adminEmail: authorization.email,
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
