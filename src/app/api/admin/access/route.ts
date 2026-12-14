import { NextResponse } from "next/server";
import { authorizeAdmin, isRequestAdmin } from "@/lib/admin-auth";
import {
  EMAIL_PATTERN,
  getGrantedAdmins,
  getOwnerEmails,
  grantAdminAccess,
  isOwnerEmail,
  normalizeEmail,
  revokeAdminAccess,
} from "@/lib/admin-access";

export const runtime = "nodejs";

/** Reports whether the signed-in account is allowed to open the console. */
export async function GET(request: Request) {
  const admin = await isRequestAdmin(request);
  return NextResponse.json(
    { admin },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/** Grants console access to an email. Restricted to the owner account. */
export async function POST(request: Request) {
  const authorization = await authorizeAdmin(request);
  if (!authorization.ok) {
    return NextResponse.json(
      { error: authorization.error },
      { status: authorization.status },
    );
  }
  if (!isOwnerEmail(authorization.email)) {
    return NextResponse.json(
      { error: "Only the owner account can grant admin access." },
      { status: 403 },
    );
  }

  let body: { email?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const email =
    typeof body.email === "string" ? normalizeEmail(body.email) : "";
  if (!email || email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return NextResponse.json(
      { error: "Enter a valid email address." },
      { status: 400 },
    );
  }
  if (isOwnerEmail(email)) {
    return NextResponse.json(
      { error: "This email already has owner access." },
      { status: 409 },
    );
  }

  try {
    await grantAdminAccess(email, authorization.email);
  } catch {
    return NextResponse.json(
      { error: "Could not save admin access. Please try again." },
      { status: 503 },
    );
  }

  return NextResponse.json(await accessPayload(), {
    headers: { "Cache-Control": "no-store" },
  });
}

/** Revokes a previously granted email. Restricted to the owner account. */
export async function DELETE(request: Request) {
  const authorization = await authorizeAdmin(request);
  if (!authorization.ok) {
    return NextResponse.json(
      { error: authorization.error },
      { status: authorization.status },
    );
  }
  if (!isOwnerEmail(authorization.email)) {
    return NextResponse.json(
      { error: "Only the owner account can revoke admin access." },
      { status: 403 },
    );
  }

  const email = normalizeEmail(
    new URL(request.url).searchParams.get("email") ?? "",
  );
  if (!email) {
    return NextResponse.json(
      { error: "Choose an admin to revoke." },
      { status: 400 },
    );
  }
  if (isOwnerEmail(email)) {
    return NextResponse.json(
      { error: "Owner access can’t be removed." },
      { status: 409 },
    );
  }

  try {
    await revokeAdminAccess(email);
  } catch {
    return NextResponse.json(
      { error: "Could not revoke admin access. Please try again." },
      { status: 503 },
    );
  }

  return NextResponse.json(await accessPayload(), {
    headers: { "Cache-Control": "no-store" },
  });
}

async function accessPayload() {
  const [ownerEmails, granted] = await Promise.all([
    Promise.resolve(getOwnerEmails()),
    getGrantedAdmins(),
  ]);
  return {
    ownerEmails,
    admins: Array.from(
      new Set([...ownerEmails, ...granted.map((admin) => admin.email)]),
    ),
  };
}
