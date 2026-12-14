import "server-only";

import {
  FirebaseAdminConfigurationError,
  getFirebaseAdminServices,
} from "@/lib/firebase-admin";
import { getAdminEmails, isAdminEmail, isOwnerEmail } from "@/lib/admin-access";

type AdminAuthorization =
  | { ok: true; uid: string; email: string }
  | { ok: false; status: 401 | 403 | 503; error: string };

function readBearerToken(request: Request) {
  return request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
}

export async function authorizeAdmin(
  request: Request,
): Promise<AdminAuthorization> {
  const token = readBearerToken(request);
  if (!token || token.length > 8192) {
    return {
      ok: false,
      status: 401,
      error: "Please sign in to continue.",
    };
  }

  const allowedEmails = await getAdminEmails();
  if (!allowedEmails.length) {
    return {
      ok: false,
      status: 503,
      error: "Admin access is not configured on this server.",
    };
  }

  let decoded;
  try {
    const { auth } = getFirebaseAdminServices();
    decoded = await auth.verifyIdToken(token, true);
  } catch (error) {
    if (error instanceof FirebaseAdminConfigurationError) {
      return {
        ok: false,
        status: 503,
        error: "Firebase Admin credentials are not configured on this server.",
      };
    }
    return {
      ok: false,
      status: 401,
      error:
        "Your sign-in session could not be verified. Please sign in again.",
    };
  }

  const email = decoded.email?.toLowerCase();
  if (!email || !allowedEmails.includes(email)) {
    return {
      ok: false,
      status: 403,
      error: "This account is not authorized to access the admin console.",
    };
  }

  // The owner account always keeps access; emails granted from the console
  // must confirm ownership by verifying their address first.
  if (!decoded.email_verified && !isOwnerEmail(email)) {
    return {
      ok: false,
      status: 403,
      error:
        "This administrator account still needs a verified email address. Verify it, then sign in again.",
    };
  }

  return { ok: true, uid: decoded.uid, email };
}

/**
 * Lightweight, non-throwing check used to decide whether to surface the admin
 * entry point in the wallet UI. Real authorization is still enforced by
 * `authorizeAdmin` on every admin API route.
 */
export async function isRequestAdmin(request: Request): Promise<boolean> {
  const token = readBearerToken(request);
  if (!token || token.length > 8192) return false;

  try {
    const { auth } = getFirebaseAdminServices();
    const decoded = await auth.verifyIdToken(token, true);
    const email = decoded.email?.toLowerCase();
    if (!email) return false;
    if (!decoded.email_verified && !isOwnerEmail(email)) return false;
    return await isAdminEmail(email);
  } catch {
    return false;
  }
}
