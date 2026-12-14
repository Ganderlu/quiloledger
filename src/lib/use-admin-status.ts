"use client";

import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";

/**
 * Owner console email. This is only a UI hint so the owner always sees the
 * admin entry point — real authorization is enforced server-side by
 * /api/admin/access and every admin API route.
 */
const OWNER_ADMIN_EMAIL = "contactquiloxwallet@gmail.com";

/**
 * Resolves whether the signed-in account may open the admin console. Used to
 * surface the admin entry point; the server still authorizes every request.
 */
export function useAdminStatus() {
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        if (active) setIsAdmin(false);
        return;
      }

      const email = (user.email ?? "").trim().toLowerCase();
      if (email === OWNER_ADMIN_EMAIL) {
        if (active) setIsAdmin(true);
      }

      try {
        const token = await user.getIdToken();
        const response = await fetch("/api/admin/access", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        const result = (await response.json().catch(() => ({}))) as {
          admin?: boolean;
        };
        if (active) {
          setIsAdmin((previous) => previous || Boolean(result.admin));
        }
      } catch {
        // Keep the current state; the owner hint above still applies.
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return isAdmin;
}
