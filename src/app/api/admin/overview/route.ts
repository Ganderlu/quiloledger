import { Timestamp } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/admin-auth";
import {
  collectSubcollection,
  loadUserBatch,
  timestampToMillis,
} from "@/lib/admin-fanout";
import {
  FirebaseAdminConfigurationError,
  getFirebaseAdminServices,
} from "@/lib/firebase-admin";

export const runtime = "nodejs";

const SIGNUP_DAYS = 14;

export async function GET(request: Request) {
  const authorization = await authorizeAdmin(request);
  if (!authorization.ok) {
    return NextResponse.json(
      { error: authorization.error },
      { status: authorization.status },
    );
  }

  try {
    const { db } = getFirebaseAdminServices();

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dayWindows = Array.from({ length: SIGNUP_DAYS }, (_, index) => {
      const start = new Date(today);
      start.setDate(start.getDate() - (SIGNUP_DAYS - 1 - index));
      const end = new Date(start);
      end.setDate(end.getDate() + 1);
      return { start, end };
    });
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

    const [
      userCount,
      newUsersCount,
      messageCount,
      openMessageCount,
      cardCount,
      recentUserDocs,
      recentMessageDocs,
      signupCounts,
    ] = await Promise.all([
      db.collection("users").count().get(),
      db
        .collection("users")
        .where("createdAt", ">=", Timestamp.fromDate(sevenDaysAgo))
        .count()
        .get(),
      db.collection("contactMessages").count().get(),
      db
        .collection("contactMessages")
        .where("status", "==", "open")
        .count()
        .get(),
      db.collection("virtualCards").count().get(),
      db.collection("users").orderBy("createdAt", "desc").limit(6).get(),
      db.collection("contactMessages").orderBy("createdAt", "desc").limit(6).get(),
      Promise.all(
        dayWindows.map((window) =>
          db
            .collection("users")
            .where("createdAt", ">=", Timestamp.fromDate(window.start))
            .where("createdAt", "<", Timestamp.fromDate(window.end))
            .count()
            .get(),
        ),
      ),
    ]);

    const activityBatch = await loadUserBatch(null, 60);
    const [depositEntries, transactionEntries] = await Promise.all([
      collectSubcollection(activityBatch.users, "depositRequests", 10),
      collectSubcollection(activityBatch.users, "walletTransactions", 10),
    ]);

    const recentUsers = recentUserDocs.docs.map((document) => {
      const data = document.data();
      const createdAt = data.createdAt?.toDate?.();
      return {
        uid: document.id,
        fullName: data.fullName ?? "Quilox member",
        email: data.email ?? "",
        country: data.country ?? "",
        createdAt: createdAt instanceof Date ? createdAt.toISOString() : null,
      };
    });

    const recentMessages = recentMessageDocs.docs.map((document) => {
      const data = document.data();
      const createdAt = data.createdAt?.toDate?.();
      return {
        id: document.id,
        name: data.name ?? "Unknown sender",
        email: data.email ?? "",
        topic: data.topic ?? "General",
        message: data.message ?? "",
        status: data.status === "resolved" ? "resolved" : "open",
        createdAt: createdAt instanceof Date ? createdAt.toISOString() : null,
      };
    });

    const deposits = depositEntries
      .map((entry) => ({
        id: entry.id,
        uid: entry.uid,
        userName: entry.profile.fullName,
        userEmail: entry.profile.email,
        asset: typeof entry.data.asset === "string" ? entry.data.asset : "",
        network: typeof entry.data.network === "string" ? entry.data.network : "",
        amount: typeof entry.data.amount === "string" ? entry.data.amount : "0",
        status:
          entry.data.status === "confirmed" || entry.data.status === "rejected"
            ? entry.data.status
            : "pending",
        createdAt: timestampToMillis(entry.data.createdAt),
      }))
      .sort((a, b) => b.createdAt - a.createdAt);

    const transactions = transactionEntries
      .map((entry) => ({
        id: entry.id,
        uid: entry.uid,
        userName: entry.profile.fullName,
        userEmail: entry.profile.email,
        type: entry.data.type === "buy" ? "buy" : entry.data.type === "send" ? "send" : "receive",
        assetCode:
          typeof entry.data.assetCode === "string" ? entry.data.assetCode : "",
        amount: typeof entry.data.amount === "string" ? entry.data.amount : "",
        status: typeof entry.data.status === "string" ? entry.data.status : "pending",
        createdAt: timestampToMillis(entry.data.createdAt),
      }))
      .sort((a, b) => b.createdAt - a.createdAt);

    return NextResponse.json(
      {
        metrics: {
          totalUsers: userCount.data().count,
          newUsers7d: newUsersCount.data().count,
          totalMessages: messageCount.data().count,
          openMessages: openMessageCount.data().count,
          totalCards: cardCount.data().count,
          pendingDeposits: deposits.filter((item) => item.status === "pending")
            .length,
        },
        signups: dayWindows.map((window, index) => ({
          date: window.start.toISOString().slice(0, 10),
          label: window.start.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          }),
          count: signupCounts[index]?.data().count ?? 0,
        })),
        recentUsers,
        recentMessages,
        recentDeposits: deposits.slice(0, 6),
        recentTransactions: transactions.slice(0, 6),
        generatedAt: new Date().toISOString(),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    const message =
      error instanceof FirebaseAdminConfigurationError
        ? "Admin database access is not configured on this server."
        : "Could not load admin data. Check the Firebase Admin credentials and Firestore connection.";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
