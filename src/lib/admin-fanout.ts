import "server-only";

import { FieldPath, type QueryDocumentSnapshot } from "firebase-admin/firestore";
import { getFirebaseAdminServices } from "@/lib/firebase-admin";

export const USER_BATCH_SIZE = 20;

export class AdminCursorError extends Error {
  constructor() {
    super("This page is no longer available. Refresh the list.");
    this.name = "AdminCursorError";
  }
}

export type UserBatch = {
  users: QueryDocumentSnapshot[];
  nextCursor: string | null;
};

/**
 * Reads a page of user profiles ordered by document id. Sub-collections
 * (deposits, trades, wallet activity) live under each user, so the admin
 * console fans out from the user list instead of relying on collection-group
 * indexes that would need extra Firestore configuration.
 */
export async function loadUserBatch(
  cursor: string | null,
  size = USER_BATCH_SIZE,
): Promise<UserBatch> {
  const { db } = getFirebaseAdminServices();
  let query = db.collection("users").orderBy(FieldPath.documentId()).limit(size + 1);

  if (cursor) {
    const cursorDoc = await db.collection("users").doc(cursor).get();
    if (!cursorDoc.exists) throw new AdminCursorError();
    query = query.startAfter(cursorDoc);
  }

  const snapshot = await query.get();
  const hasMore = snapshot.docs.length > size;
  const users = snapshot.docs.slice(0, size);
  return {
    users,
    nextCursor: hasMore ? (users[users.length - 1]?.id ?? null) : null,
  };
}

export type QuiloxUserProfile = {
  uid: string;
  fullName: string;
  email: string;
};

export function readProfile(user: QueryDocumentSnapshot): QuiloxUserProfile {
  const data = user.data();
  return {
    uid: user.id,
    fullName:
      typeof data.fullName === "string" && data.fullName.trim()
        ? data.fullName
        : "Quilox member",
    email: typeof data.email === "string" ? data.email : "",
  };
}

export type SubcollectionEntry = {
  id: string;
  uid: string;
  profile: QuiloxUserProfile;
  data: Record<string, unknown>;
};

/** Reads a page of documents from a per-user sub-collection across a user batch. */
export async function collectSubcollection(
  users: QueryDocumentSnapshot[],
  subcollection: string,
  perUserLimit = 15,
): Promise<SubcollectionEntry[]> {
  const { db } = getFirebaseAdminServices();
  const groups = await Promise.all(
    users.map(async (user) => {
      const profile = readProfile(user);
      try {
        const snapshot = await db
          .collection("users")
          .doc(user.id)
          .collection(subcollection)
          .orderBy("createdAt", "desc")
          .limit(perUserLimit)
          .get();
        return snapshot.docs.map((document) => ({
          id: document.id,
          uid: user.id,
          profile,
          data: document.data() as Record<string, unknown>,
        }));
      } catch {
        return [] as SubcollectionEntry[];
      }
    }),
  );
  return groups.flat();
}

export function timestampToMillis(value: unknown): number {
  if (
    value &&
    typeof (value as { toMillis?: unknown }).toMillis === "function"
  ) {
    return (value as { toMillis: () => number }).toMillis();
  }
  if (value instanceof Date) return value.getTime();
  return 0;
}

export function optionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.length ? value : undefined;
}
