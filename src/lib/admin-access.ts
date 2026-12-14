import "server-only";

import { getFirebaseAdminServices } from "@/lib/firebase-admin";

/** Firestore collection holding emails granted console access at runtime. */
const ADMIN_ACCESS_COLLECTION = "adminAccess";

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

/**
 * Immutable owner allowlist defined by the server environment. These accounts
 * always keep console access and are the only ones able to grant access.
 */
export function getOwnerEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map(normalizeEmail)
    .filter(Boolean);
}

export function isOwnerEmail(email: string) {
  return getOwnerEmails().includes(normalizeEmail(email));
}

export interface GrantedAdmin {
  email: string;
  grantedBy: string | null;
  grantedAt: string | null;
}

/** Emails granted console access from the admin settings page. */
export async function getGrantedAdmins(): Promise<GrantedAdmin[]> {
  try {
    const { db } = getFirebaseAdminServices();
    const snapshot = await db.collection(ADMIN_ACCESS_COLLECTION).get();
    return snapshot.docs
      .map((document) => {
        const data = document.data();
        const grantedAt = data.grantedAt?.toDate?.();
        return {
          email: normalizeEmail(document.id),
          grantedBy:
            typeof data.grantedBy === "string" ? data.grantedBy : null,
          grantedAt: grantedAt instanceof Date ? grantedAt.toISOString() : null,
        };
      })
      .filter((admin) => Boolean(admin.email));
  } catch {
    return [];
  }
}

export async function getGrantedEmails(): Promise<string[]> {
  const granted = await getGrantedAdmins();
  return granted.map((admin) => admin.email);
}

/** Owner emails plus runtime grants, de-duplicated. */
export async function getAdminEmails(): Promise<string[]> {
  const owner = getOwnerEmails();
  const granted = await getGrantedEmails();
  return Array.from(new Set([...owner, ...granted]));
}

export async function isAdminEmail(email: string): Promise<boolean> {
  const normalized = normalizeEmail(email);
  if (!normalized) return false;
  if (isOwnerEmail(normalized)) return true;
  const granted = await getGrantedEmails();
  return granted.includes(normalized);
}

export async function grantAdminAccess(email: string, grantedBy: string) {
  const normalized = normalizeEmail(email);
  const { db } = getFirebaseAdminServices();
  await db
    .collection(ADMIN_ACCESS_COLLECTION)
    .doc(normalized)
    .set(
      {
        email: normalized,
        grantedBy: normalizeEmail(grantedBy),
        grantedAt: new Date(),
      },
      { merge: true },
    );
  return normalized;
}

export async function revokeAdminAccess(email: string) {
  const normalized = normalizeEmail(email);
  const { db } = getFirebaseAdminServices();
  await db.collection(ADMIN_ACCESS_COLLECTION).doc(normalized).delete();
  return normalized;
}
