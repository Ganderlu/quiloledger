import { NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/admin-auth";
import {
  getAdminEmails,
  getOwnerEmails,
  isOwnerEmail,
} from "@/lib/admin-access";
import { DEPOSIT_WALLET_ADDRESS } from "@/app/api/deposit/requests/route";
import { tradeChains } from "@/lib/trade-tokens";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const authorization = await authorizeAdmin(request);
  if (!authorization.ok) {
    return NextResponse.json(
      { error: authorization.error },
      { status: authorization.status },
    );
  }

  const [adminEmails, ownerEmails] = await Promise.all([
    getAdminEmails(),
    Promise.resolve(getOwnerEmails()),
  ]);

  const projectId =
    process.env.FIREBASE_PROJECT_ID ??
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ??
    null;

  return NextResponse.json(
    {
      currentAdmin: authorization.email,
      admins: adminEmails,
      ownerEmails,
      canManageAccess: isOwnerEmail(authorization.email),
      firebase: {
        projectId,
        serverConfigured: Boolean(
          projectId &&
          process.env.FIREBASE_CLIENT_EMAIL &&
          process.env.FIREBASE_PRIVATE_KEY,
        ),
      },
      moonpay: {
        environment: process.env.NEXT_PUBLIC_MOONPAY_ENVIRONMENT ?? "sandbox",
        publishableKey: Boolean(process.env.NEXT_PUBLIC_MOONPAY_API_KEY),
        secretKey: Boolean(process.env.MOONPAY_SECRET_KEY),
        webhookKey: Boolean(process.env.MOONPAY_WEBHOOK_KEY),
      },
      uniswap: {
        apiKey: Boolean(process.env.UNISWAP_API_KEY),
      },
      depositWallet: DEPOSIT_WALLET_ADDRESS,
      networks: Object.values(tradeChains).map((chain) => chain.name),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
