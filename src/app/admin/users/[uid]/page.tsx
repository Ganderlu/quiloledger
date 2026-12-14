"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import AdminIcon from "../../_components/AdminIcon";
import {
  ConfirmDialog,
  EmptyState,
  LoadingState,
  Notice,
  Panel,
  PanelHeader,
  StatCard,
  StatusPill,
  statusTone,
} from "../../_components/AdminUI";
import {
  adminRequest,
  copyText,
  formatAmount,
  formatDateTime,
  initials,
  timeAgo,
  toErrorMessage,
  useAdminRefresh,
} from "../../_lib/admin-client";

interface UserDetail {
  profile: {
    uid: string;
    fullName: string;
    email: string;
    country: string;
    countryCode: string;
    currency: string;
    balance: number;
    createdAt: string | null;
    connectedWallet: {
      address: string;
      walletName: string;
      chainName: string;
      chainId: string;
      nativeSymbol: string;
      nativeBalance: string;
      manual: boolean;
      linkedAt: number;
      lastSeenAt: number;
    } | null;
  };
  account: {
    email: string;
    displayName: string;
    emailVerified: boolean;
    disabled: boolean;
    createdAt: string | null;
    lastSignIn: string | null;
    providers: string[];
  } | null;
  card: {
    last4: string;
    expiry: string;
    brand: string;
    currency: string;
    frozen: boolean;
    createdAt: string | null;
  } | null;
  counts: { deposits: number; trades: number; transactions: number };
  recentDeposits: {
    id: string;
    asset: string;
    network: string;
    amount: string;
    status: string;
    createdAt: number;
  }[];
  recentTrades: {
    id: string;
    action: string;
    fromSymbol: string;
    toSymbol: string;
    amountIn: string;
    amountOut: string;
    status: string;
    createdAt: number;
  }[];
  recentTransactions: {
    id: string;
    type: string;
    assetCode: string;
    amount: string;
    status: string;
    createdAt: number;
  }[];
  recentPurchases: {
    id: string;
    assetCode: string;
    networkCode: string;
    cryptoAmount: number;
    fiatAmount: number;
    fiatCurrency: string;
    walletAddress: string;
    provider: string;
    providerTransactionId: string;
    cryptoTransactionId: string;
    providerStatus: string;
    verification: string;
    status: string;
    createdAt: number;
  }[];
  balanceAdjustments: {
    id: string;
    direction: "add" | "subtract";
    amount: number;
    previousBalance: number;
    newBalance: number;
    reason: string;
    adminEmail: string;
    createdAt: number;
  }[];
  auditLog: {
    id: string;
    action: string;
    summary: string;
    reason: string;
    adminEmail: string;
    createdAt: number;
  }[];
}

function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        const success = await copyText(value);
        if (!success) return;
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1600);
      }}
      aria-label={label}
      title={label}
      className="inline-grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 hover:text-slate-800 active:scale-95"
    >
      <AdminIcon name={copied ? "check" : "copy"} className="h-3.5 w-3.5" />
    </button>
  );
}

const inputClass =
  "h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-300 focus:bg-white focus:ring-4 focus:ring-blue-500/10";
const areaClass =
  "w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-300 focus:bg-white focus:ring-4 focus:ring-blue-500/10";

function Field({
  label,
  value,
  onChange,
  placeholder,
  area = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  area?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-semibold text-slate-600">
        {label}
      </span>
      {area ? (
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          rows={3}
          className={areaClass}
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className={inputClass}
        />
      )}
    </label>
  );
}

type CardAction = "freeze" | "unfreeze" | "regenerate" | "delete";

export default function AdminUserDetailPage() {
  const params = useParams<{ uid: string }>();
  const uid = params?.uid ?? "";

  const [data, setData] = useState<UserDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [working, setWorking] = useState(false);
  const [adjusting, setAdjusting] = useState(false);
  const [balanceDirection, setBalanceDirection] = useState<"add" | "subtract">(
    "add",
  );
  const [balanceAmount, setBalanceAmount] = useState("");
  const [balanceReason, setBalanceReason] = useState("");
  const [balanceError, setBalanceError] = useState("");

  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    fullName: "",
    country: "",
    countryCode: "",
    currency: "",
  });
  const [profileReason, setProfileReason] = useState("");
  const [profileError, setProfileError] = useState("");
  const [profileWorking, setProfileWorking] = useState(false);

  const [editingWallet, setEditingWallet] = useState(false);
  const [walletForm, setWalletForm] = useState({
    address: "",
    walletName: "",
    chainName: "",
    nativeSymbol: "",
    nativeBalance: "",
  });
  const [walletReason, setWalletReason] = useState("");
  const [walletError, setWalletError] = useState("");
  const [walletWorking, setWalletWorking] = useState(false);

  const [clearingWallet, setClearingWallet] = useState(false);
  const [walletClearReason, setWalletClearReason] = useState("");
  const [walletClearError, setWalletClearError] = useState("");

  const [cardAction, setCardAction] = useState<CardAction | null>(null);
  const [cardWorking, setCardWorking] = useState(false);

  const load = useCallback(async () => {
    if (!uid) return;
    setLoading(true);
    setError("");
    try {
      setData(await adminRequest<UserDetail>(`/api/admin/users/${uid}`));
    } catch (caught) {
      setError(
        toErrorMessage(caught, "We couldn’t load this member’s account."),
      );
    } finally {
      setLoading(false);
    }
  }, [uid]);

  useEffect(() => {
    void load();
  }, [load]);

  useAdminRefresh(load);

  async function toggleDisabled() {
    if (!data) return;
    const nextDisabled = data.account?.disabled !== true;
    setWorking(true);
    try {
      await adminRequest("/api/admin/users", {
        method: "PATCH",
        body: JSON.stringify({ uid, disabled: nextDisabled }),
      });
      setData((current) =>
        current && current.account
          ? {
              ...current,
              account: { ...current.account, disabled: nextDisabled },
            }
          : current,
      );
      setNotice(
        nextDisabled
          ? "This account has been disabled. The member can no longer sign in."
          : "This account is active again.",
      );
      setConfirming(false);
    } catch (caught) {
      setError(toErrorMessage(caught, "We couldn’t update this account."));
    } finally {
      setWorking(false);
    }
  }

  async function adjustBalance() {
    const amount = Number(balanceAmount);
    if (!Number.isFinite(amount) || amount <= 0 || !balanceReason.trim()) {
      setBalanceError(
        "Enter a positive amount and a reason for the adjustment.",
      );
      return;
    }
    setWorking(true);
    setBalanceError("");
    try {
      const result = await adminRequest<{
        balance: number;
        adjustment: UserDetail["balanceAdjustments"][number];
      }>(`/api/admin/users/${uid}`, {
        method: "PATCH",
        body: JSON.stringify({
          action: "adjust-balance",
          direction: balanceDirection,
          amount,
          reason: balanceReason.trim(),
        }),
      });
      setData((current) =>
        current
          ? {
              ...current,
              profile: { ...current.profile, balance: result.balance },
              balanceAdjustments: [
                result.adjustment,
                ...current.balanceAdjustments,
              ].slice(0, 5),
            }
          : current,
      );
      setNotice(
        `Total value ${balanceDirection === "add" ? "increased" : "decreased"} by ${formatAmount(amount, 2)}.`,
      );
      setAdjusting(false);
      setBalanceAmount("");
      setBalanceReason("");
    } catch (caught) {
      setBalanceError(
        toErrorMessage(caught, "We couldn’t adjust this user’s total value."),
      );
    } finally {
      setWorking(false);
    }
  }

  async function saveProfile() {
    setProfileWorking(true);
    setProfileError("");
    try {
      await adminRequest(`/api/admin/users/${uid}`, {
        method: "PATCH",
        body: JSON.stringify({
          action: "update-profile",
          ...profileForm,
          reason: profileReason.trim(),
        }),
      });
      await load();
      setNotice("Member profile updated.");
      setEditingProfile(false);
    } catch (caught) {
      setProfileError(
        toErrorMessage(caught, "We couldn’t update this profile."),
      );
    } finally {
      setProfileWorking(false);
    }
  }

  async function saveWallet() {
    setWalletWorking(true);
    setWalletError("");
    try {
      await adminRequest(`/api/admin/users/${uid}`, {
        method: "PATCH",
        body: JSON.stringify({
          action: "update-wallet",
          ...walletForm,
          reason: walletReason.trim(),
        }),
      });
      await load();
      setNotice("Wallet details updated.");
      setEditingWallet(false);
    } catch (caught) {
      setWalletError(toErrorMessage(caught, "We couldn’t update this wallet."));
    } finally {
      setWalletWorking(false);
    }
  }

  async function clearWalletRecord() {
    setWalletWorking(true);
    setWalletClearError("");
    try {
      await adminRequest(`/api/admin/users/${uid}`, {
        method: "PATCH",
        body: JSON.stringify({
          action: "clear-wallet",
          reason: walletClearReason.trim(),
        }),
      });
      await load();
      setNotice("Saved wallet record cleared.");
      setClearingWallet(false);
    } catch (caught) {
      setWalletClearError(
        toErrorMessage(caught, "We couldn’t clear this wallet."),
      );
    } finally {
      setWalletWorking(false);
    }
  }

  async function runCardAction() {
    if (!cardAction) return;
    setCardWorking(true);
    try {
      if (cardAction === "delete") {
        await adminRequest(
          `/api/admin/cards?uid=${encodeURIComponent(uid)}`,
          { method: "DELETE" },
        );
        setNotice("Virtual card deleted.");
      } else {
        await adminRequest("/api/admin/cards", {
          method: "PATCH",
          body: JSON.stringify({ uid, action: cardAction }),
        });
        setNotice(
          cardAction === "regenerate"
            ? "A new card was issued for this member."
            : cardAction === "freeze"
              ? "This member’s card has been frozen."
              : "This member’s card is active again.",
        );
      }
      setCardAction(null);
      await load();
    } catch (caught) {
      setError(toErrorMessage(caught, "We couldn’t update this card."));
      setCardAction(null);
    } finally {
      setCardWorking(false);
    }
  }

  if (loading && !data) {
    return (
      <Panel>
        <LoadingState label="Loading member profile…" />
      </Panel>
    );
  }

  if (!data) {
    return (
      <div className="space-y-6">
        <Notice tone="error" title="Profile unavailable">
          {error || "This member could not be found."}
        </Notice>
        <Link
          href="/admin/users"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#075b9d] hover:underline"
        >
          <AdminIcon name="chevron" className="h-4 w-4 rotate-180" />
          Back to users
        </Link>
      </div>
    );
  }

  const { profile, account } = data;
  const disabled = account?.disabled === true;
  const wallet = profile.connectedWallet;

  const cardDialog = (() => {
    switch (cardAction) {
      case "freeze":
        return {
          tone: "blue" as const,
          title: "Freeze this card?",
          description:
            "The member will not be able to spend until the card is unfrozen.",
          confirmLabel: "Freeze card",
        };
      case "unfreeze":
        return {
          tone: "blue" as const,
          title: "Unfreeze this card?",
          description: "The card will be active for spending immediately.",
          confirmLabel: "Unfreeze card",
        };
      case "regenerate":
        return {
          tone: "blue" as const,
          title: "Issue a new card number?",
          description:
            "A new card number, expiry and CVV will be generated. The old card details stop working.",
          confirmLabel: "Regenerate card",
        };
      case "delete":
        return {
          tone: "rose" as const,
          title: "Delete this virtual card?",
          description:
            "This permanently removes the card. The member can request a new one afterwards.",
          confirmLabel: "Delete card",
        };
      default:
        return null;
    }
  })();

  return (
    <div className="space-y-6">
      {error ? (
        <Notice
          tone="error"
          title="Something went wrong"
          onClose={() => setError("")}
        >
          {error}
        </Notice>
      ) : null}
      {notice ? (
        <Notice tone="success" onClose={() => setNotice("")}>
          {notice}
        </Notice>
      ) : null}

      <Link
        href="/admin/users"
        className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 transition hover:text-slate-800"
      >
        <AdminIcon name="chevron" className="h-4 w-4 rotate-180" />
        Back to users
      </Link>

      <Panel className="overflow-visible">
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-center gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#edf4f8] text-lg font-bold text-[#075b9d]">
              {initials(profile.fullName)}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-lg font-bold tracking-tight text-slate-900">
                  {profile.fullName}
                </h2>
                <StatusPill
                  label={disabled ? "disabled" : "active"}
                  tone={disabled ? "rose" : "emerald"}
                />
                {account?.emailVerified ? (
                  <StatusPill label="verified" tone="blue" />
                ) : (
                  <StatusPill label="unverified" tone="amber" />
                )}
              </div>
              <div className="mt-1 flex items-center gap-2">
                <p className="min-w-0 truncate text-xs text-slate-500">
                  {profile.email || account?.email || "No email on file"}
                </p>
                {profile.email || account?.email ? (
                  <CopyButton
                    value={profile.email || account?.email || ""}
                    label="Copy email"
                  />
                ) : null}
              </div>
              <div className="mt-0.5 flex items-center gap-2">
                <p className="min-w-0 truncate text-[10px] text-slate-400">
                  UID {profile.uid}
                </p>
                <CopyButton value={profile.uid} label="Copy UID" />
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setProfileForm({
                  fullName: profile.fullName || "",
                  country: profile.country || "",
                  countryCode: profile.countryCode || "",
                  currency: profile.currency || "",
                });
                setProfileReason("");
                setProfileError("");
                setEditingProfile(true);
              }}
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-[.98]"
            >
              <AdminIcon name="edit" className="h-4 w-4" />
              Edit profile
            </button>
            <button
              type="button"
              onClick={() => {
                setBalanceDirection("add");
                setBalanceError("");
                setAdjusting(true);
              }}
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-[#b8d7e8] bg-[#f1f8fc] px-4 text-xs font-semibold text-[#075b9d] transition hover:bg-[#e5f2f9] active:scale-[.98]"
            >
              <AdminIcon name="plus" className="h-4 w-4" />
              Adjust total value
            </button>
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border px-4 text-xs font-semibold transition active:scale-[.98] ${
                disabled
                  ? "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                  : "border-rose-200 text-rose-600 hover:bg-rose-50"
              }`}
            >
              <AdminIcon
                name={disabled ? "check" : "lock"}
                className="h-4 w-4"
              />
              {disabled ? "Enable account" : "Disable account"}
            </button>
          </div>
        </div>
      </Panel>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total value"
          value={formatAmount(profile.balance, 2)}
          hint={
            profile.currency ? `Recorded in ${profile.currency}` : undefined
          }
          icon="wallet"
          tone="blue"
        />
        <StatCard
          label="Deposit requests"
          value={String(data.counts.deposits)}
          icon="download"
          tone="amber"
        />
        <StatCard
          label="Trades"
          value={String(data.counts.trades)}
          icon="swap"
          tone="emerald"
        />
        <StatCard
          label="Wallet activity"
          value={String(data.counts.transactions)}
          icon="activity"
          tone="slate"
        />
      </div>

      <div className="grid min-w-0 gap-6 xl:grid-cols-2">
        <Panel>
          <PanelHeader
            title="Account details"
            description="Profile and auth record"
            action={
              <button
                type="button"
                onClick={() => {
                  setProfileForm({
                    fullName: profile.fullName || "",
                    country: profile.country || "",
                    countryCode: profile.countryCode || "",
                    currency: profile.currency || "",
                  });
                  setProfileReason("");
                  setProfileError("");
                  setEditingProfile(true);
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#b8d7e8] px-2.5 text-[11px] font-semibold text-[#075b9d] transition hover:bg-[#f1f8fc]"
              >
                <AdminIcon name="edit" className="h-3.5 w-3.5" />
                Edit
              </button>
            }
          />
          <dl className="divide-y divide-slate-100">
            {[
              {
                label: "Country",
                value: profile.country || "—",
                copy: Boolean(profile.country),
              },
              {
                label: "Country code",
                value: profile.countryCode || "—",
                copy: Boolean(profile.countryCode),
              },
              {
                label: "Preferred currency",
                value: profile.currency || "—",
                copy: Boolean(profile.currency),
              },
              {
                label: "Sign-in providers",
                value: account?.providers.length
                  ? account.providers.join(", ")
                  : "—",
                copy: Boolean(account?.providers.length),
              },
              {
                label: "Account created",
                value: formatDateTime(profile.createdAt),
                copy: false,
              },
              {
                label: "Last sign-in",
                value: formatDateTime(account?.lastSignIn),
                copy: false,
              },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between gap-4 px-5 py-3 sm:px-6"
              >
                <dt className="text-[11px] font-medium text-slate-500">
                  {row.label}
                </dt>
                <dd className="flex min-w-0 items-center gap-2">
                  <span className="min-w-0 truncate text-right text-xs font-semibold text-slate-800">
                    {row.value}
                  </span>
                  {row.copy ? (
                    <CopyButton value={row.value} label={`Copy ${row.label}`} />
                  ) : null}
                </dd>
              </div>
            ))}
          </dl>
        </Panel>

        <Panel>
          <PanelHeader
            title="Crypto purchases"
            description="MoonPay purchases reported or provider-verified"
          />
          {data.recentPurchases.length ? (
            <div className="divide-y divide-slate-100">
              {data.recentPurchases.map((purchase) => (
                <div key={purchase.id} className="space-y-2 px-5 py-4 sm:px-6">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        {formatAmount(purchase.cryptoAmount)}{" "}
                        {purchase.assetCode.toUpperCase()}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        Paid {formatAmount(purchase.fiatAmount, 2)}{" "}
                        {purchase.fiatCurrency.toUpperCase()} ·{" "}
                        {purchase.networkCode.toUpperCase() ||
                          "Network pending"}
                      </p>
                    </div>
                    <StatusPill
                      label={purchase.status.replaceAll("_", " ")}
                      tone={statusTone(purchase.status)}
                    />
                  </div>
                  <div className="grid gap-1 text-[10px] text-slate-400 sm:grid-cols-2">
                    <span>
                      Provider: {purchase.provider.toUpperCase()} ·{" "}
                      {purchase.verification === "moonpay_webhook_verified"
                        ? "Webhook verified"
                        : "Checkout report"}
                    </span>
                    <span>{timeAgo(purchase.createdAt)}</span>
                    {purchase.walletAddress ? (
                      <span className="break-all sm:col-span-2">
                        Receiving wallet: {purchase.walletAddress}
                      </span>
                    ) : null}
                    {purchase.providerTransactionId ? (
                      <span className="break-all sm:col-span-2">
                        Provider reference: {purchase.providerTransactionId}
                      </span>
                    ) : null}
                    {purchase.cryptoTransactionId ? (
                      <span className="break-all sm:col-span-2">
                        Crypto transaction: {purchase.cryptoTransactionId}
                      </span>
                    ) : null}
                    {purchase.providerStatus ? (
                      <span className="sm:col-span-2">
                        Provider status: {purchase.providerStatus}
                      </span>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon="wallet"
              title="No crypto purchases recorded"
              description="Saved Moonpay purchase callbacks and verified updates will appear here."
            />
          )}
        </Panel>

        <Panel>
          <PanelHeader
            title="Total value adjustments"
            description="Recent audited admin changes"
          />
          {data.balanceAdjustments.length ? (
            <div className="divide-y divide-slate-100">
              {data.balanceAdjustments.map((adjustment) => (
                <div
                  key={adjustment.id}
                  className="flex items-start justify-between gap-3 px-5 py-3.5 sm:px-6"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-800">
                      {adjustment.direction === "add" ? "Added" : "Subtracted"}{" "}
                      {formatAmount(adjustment.amount, 2)}
                    </p>
                    <p className="mt-0.5 break-words text-[11px] text-slate-500">
                      {adjustment.reason}
                    </p>
                    <p className="mt-1 text-[10px] text-slate-400">
                      {adjustment.adminEmail || "Admin"} ·{" "}
                      {timeAgo(adjustment.createdAt)}
                    </p>
                  </div>
                  <span className="shrink-0 text-right text-[10px] text-slate-400">
                    {formatAmount(adjustment.previousBalance, 2)} →{" "}
                    <span className="font-semibold text-slate-700">
                      {formatAmount(adjustment.newBalance, 2)}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon="activity"
              title="No manual adjustments"
              description="Admin changes to total value are recorded here with the operator and reason."
            />
          )}
        </Panel>

        <Panel>
          <PanelHeader
            title="Admin activity"
            description="Profile and wallet changes made by administrators"
          />
          {data.auditLog.length ? (
            <div className="divide-y divide-slate-100">
              {data.auditLog.map((entry) => (
                <div key={entry.id} className="px-5 py-3.5 sm:px-6">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-xs font-semibold text-slate-800">
                      {entry.summary || "Admin update"}
                    </p>
                    <span className="shrink-0 text-[10px] text-slate-400">
                      {timeAgo(entry.createdAt)}
                    </span>
                  </div>
                  {entry.reason ? (
                    <p className="mt-0.5 break-words text-[11px] text-slate-500">
                      {entry.reason}
                    </p>
                  ) : null}
                  <p className="mt-1 text-[10px] text-slate-400">
                    {entry.adminEmail || "Admin"}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon="settings"
              title="No admin edits yet"
              description="Profile and wallet changes made by administrators are recorded here."
            />
          )}
        </Panel>

        <Panel>
          <PanelHeader
            title="Connected wallet"
            description="Latest wallet details saved from this member’s session"
            action={
              wallet ? (
                <StatusPill
                  label={wallet.manual ? "watch-only" : "recorded"}
                  tone={wallet.manual ? "slate" : "blue"}
                />
              ) : undefined
            }
          />
          {wallet ? (
            <div className="p-5 sm:p-6">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-[#075b9d] shadow-sm">
                    <AdminIcon name="wallet" className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {wallet.walletName}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {wallet.chainName || "Network unavailable"}
                      {wallet.manual ? " · Read-only" : ""}
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex items-start gap-2">
                  <div className="min-w-0 flex-1 break-all rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-mono text-[11px] leading-5 text-slate-700">
                    {wallet.address}
                  </div>
                  <CopyButton value={wallet.address} label="Copy wallet" />
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] text-slate-400">Native balance</p>
                    <p className="mt-1 truncate text-xs font-semibold text-slate-800">
                      {wallet.nativeBalance} {wallet.nativeSymbol}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] text-slate-400">Last reported</p>
                    <p className="mt-1 truncate text-xs font-semibold text-slate-800">
                      {timeAgo(wallet.lastSeenAt)}
                    </p>
                  </div>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setWalletForm({
                      address: wallet.address ?? "",
                      walletName: wallet.walletName ?? "",
                      chainName: wallet.chainName ?? "",
                      nativeSymbol: wallet.nativeSymbol ?? "",
                      nativeBalance: wallet.nativeBalance ?? "",
                    });
                    setWalletReason("");
                    setWalletError("");
                    setEditingWallet(true);
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#b8d7e8] px-3 text-[11px] font-semibold text-[#075b9d] transition hover:bg-[#f1f8fc] active:scale-[.98]"
                >
                  <AdminIcon name="edit" className="h-3.5 w-3.5" />
                  Edit details
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWalletClearReason("");
                    setWalletClearError("");
                    setClearingWallet(true);
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-rose-200 px-3 text-[11px] font-semibold text-rose-600 transition hover:bg-rose-50 active:scale-[.98]"
                >
                  <AdminIcon name="trash" className="h-3.5 w-3.5" />
                  Clear wallet
                </button>
              </div>
              <p className="mt-3 text-[10px] leading-4 text-slate-400">
                Wallet links are snapshots from the member’s last saved session,
                not a live connection indicator.
              </p>
            </div>
          ) : (
            <div className="px-6 py-12 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-500">
                <AdminIcon name="wallet" />
              </span>
              <h3 className="mt-4 text-sm font-bold text-slate-800">
                No connected wallet recorded
              </h3>
              <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500">
                A wallet will appear after the member connects it while signed
                in, or you can add one manually.
              </p>
              <button
                type="button"
                onClick={() => {
                  setWalletForm({
                    address: "",
                    walletName: "",
                    chainName: "",
                    nativeSymbol: "",
                    nativeBalance: "",
                  });
                  setWalletReason("");
                  setWalletError("");
                  setEditingWallet(true);
                }}
                className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#b8d7e8] px-3 text-[11px] font-semibold text-[#075b9d] transition hover:bg-[#f1f8fc] active:scale-[.98]"
              >
                <AdminIcon name="plus" className="h-3.5 w-3.5" />
                Add wallet record
              </button>
            </div>
          )}
        </Panel>

        <Panel>
          <PanelHeader
            title="Virtual card"
            description="Issued payment card for this member"
            action={
              data.card ? (
                <StatusPill
                  label={data.card.frozen ? "frozen" : "active"}
                  tone={data.card.frozen ? "rose" : "emerald"}
                />
              ) : undefined
            }
          />
          {data.card ? (
            <div className="p-5 sm:p-6">
              <div className="rounded-2xl bg-[#111f2d] p-5 text-white">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-[.2em] text-slate-400">
                    {data.card.brand}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {data.card.currency}
                  </span>
                </div>
                <p className="mt-6 font-mono text-lg tracking-[.25em]">
                  •••• •••• •••• {data.card.last4}
                </p>
                <div className="mt-5 flex items-center justify-between text-[11px] text-slate-300">
                  <span>{profile.fullName}</span>
                  <span>{data.card.expiry}</span>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setCardAction(data.card?.frozen ? "unfreeze" : "freeze")
                  }
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50 active:scale-[.98]"
                >
                  <AdminIcon name="snowflake" className="h-3.5 w-3.5" />
                  {data.card.frozen ? "Unfreeze" : "Freeze"}
                </button>
                <button
                  type="button"
                  onClick={() => setCardAction("regenerate")}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50 active:scale-[.98]"
                >
                  <AdminIcon name="rotate" className="h-3.5 w-3.5" />
                  Regenerate
                </button>
                <button
                  type="button"
                  onClick={() => setCardAction("delete")}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-rose-200 px-3 text-[11px] font-semibold text-rose-600 transition hover:bg-rose-50 active:scale-[.98]"
                >
                  <AdminIcon name="trash" className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
              <p className="mt-3 text-[10px] text-slate-400">
                Issued {formatDateTime(data.card.createdAt)}
              </p>
            </div>
          ) : (
            <EmptyState
              icon="card"
              title="No virtual card"
              description="This member has not requested a card yet."
            />
          )}
        </Panel>

        <Panel>
          <PanelHeader title="Recent deposits" description="Last 5 requests" />
          {data.recentDeposits.length ? (
            <div className="divide-y divide-slate-100">
              {data.recentDeposits.map((deposit) => (
                <div
                  key={deposit.id}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 sm:px-6"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-800">
                      {deposit.amount} {deposit.asset}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-500">
                      {deposit.network} · {timeAgo(deposit.createdAt)}
                    </p>
                  </div>
                  <StatusPill
                    label={deposit.status}
                    tone={statusTone(deposit.status)}
                  />
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon="download" title="No deposit requests" />
          )}
        </Panel>

        <Panel>
          <PanelHeader
            title="Recent trades"
            description="Last 5 swaps and sells"
          />
          {data.recentTrades.length ? (
            <div className="divide-y divide-slate-100">
              {data.recentTrades.map((trade) => (
                <div
                  key={trade.id}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 sm:px-6"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-800">
                      {trade.amountIn} {trade.fromSymbol} → {trade.amountOut}{" "}
                      {trade.toSymbol}
                    </p>
                    <p className="mt-0.5 text-[11px] capitalize text-slate-500">
                      {trade.action} · {timeAgo(trade.createdAt)}
                    </p>
                  </div>
                  <StatusPill
                    label={trade.status}
                    tone={statusTone(trade.status)}
                  />
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon="swap" title="No trade history" />
          )}
        </Panel>

        <Panel className="xl:col-span-2">
          <PanelHeader
            title="Recent wallet activity"
            description="Buys, sends and receives"
          />
          {data.recentTransactions.length ? (
            <>
              <div className="divide-y divide-slate-100 md:hidden">
                {data.recentTransactions.map((transaction) => (
                  <div
                    key={`mobile-${transaction.id}`}
                    className="flex items-center justify-between gap-3 px-5 py-3.5"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold capitalize text-slate-800">
                        {transaction.type} · {transaction.assetCode || "Asset"}
                      </p>
                      <p className="mt-0.5 text-[10px] text-slate-500">
                        {transaction.amount || "—"} ·{" "}
                        {timeAgo(transaction.createdAt)}
                      </p>
                    </div>
                    <StatusPill
                      label={transaction.status}
                      tone={statusTone(transaction.status)}
                    />
                  </div>
                ))}
              </div>
              <div className="hidden overflow-x-auto md:block">
                <table className="min-w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-[10px] uppercase tracking-wider text-slate-400">
                      <th className="px-5 py-3 font-semibold sm:px-6">Type</th>
                      <th className="px-4 py-3 font-semibold">Asset</th>
                      <th className="px-4 py-3 font-semibold">Amount</th>
                      <th className="px-4 py-3 font-semibold">When</th>
                      <th className="px-5 py-3 text-right font-semibold sm:px-6">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.recentTransactions.map((transaction) => (
                      <tr key={transaction.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3 capitalize text-slate-700 sm:px-6">
                          {transaction.type}
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-800">
                          {transaction.assetCode || "—"}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {transaction.amount || "—"}
                        </td>
                        <td className="px-4 py-3 text-slate-500">
                          {timeAgo(transaction.createdAt)}
                        </td>
                        <td className="px-5 py-3 text-right sm:px-6">
                          <StatusPill
                            label={transaction.status}
                            tone={statusTone(transaction.status)}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <EmptyState icon="activity" title="No wallet activity" />
          )}
        </Panel>
      </div>

      <ConfirmDialog
        open={confirming}
        tone={disabled ? "blue" : "rose"}
        title={disabled ? "Re-enable this account?" : "Disable this account?"}
        description={
          disabled
            ? "The member will be able to sign in again immediately."
            : "The member will be signed out and blocked from signing in until you re-enable the account."
        }
        confirmLabel={disabled ? "Enable account" : "Disable account"}
        busy={working}
        onCancel={() => setConfirming(false)}
        onConfirm={toggleDisabled}
      />

      <ConfirmDialog
        open={editingProfile}
        title="Edit member profile"
        description="Update this member’s profile details. Every change is written to the admin activity log with your email."
        confirmLabel="Save changes"
        busy={profileWorking}
        onCancel={() => setEditingProfile(false)}
        onConfirm={saveProfile}
      >
        <div className="space-y-3">
          <Field
            label="Full name"
            value={profileForm.fullName}
            onChange={(value) =>
              setProfileForm((current) => ({ ...current, fullName: value }))
            }
            placeholder="Member’s full name"
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label="Country"
              value={profileForm.country}
              onChange={(value) =>
                setProfileForm((current) => ({ ...current, country: value }))
              }
              placeholder="Country"
            />
            <Field
              label="Country code"
              value={profileForm.countryCode}
              onChange={(value) =>
                setProfileForm((current) => ({ ...current, countryCode: value }))
              }
              placeholder="NG"
            />
          </div>
          <Field
            label="Preferred currency"
            value={profileForm.currency}
            onChange={(value) =>
              setProfileForm((current) => ({ ...current, currency: value }))
            }
            placeholder="USD"
          />
          <Field
            label="Reason (required)"
            value={profileReason}
            onChange={(value) => setProfileReason(value.slice(0, 300))}
            placeholder="Record why this profile is being changed"
            area
          />
          {profileError ? (
            <p role="alert" className="text-[11px] leading-5 text-rose-600">
              {profileError}
            </p>
          ) : null}
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={editingWallet}
        title={wallet ? "Edit connected wallet" : "Add connected wallet"}
        description="Set the wallet details saved against this member. Every change is written to the admin activity log with your email."
        confirmLabel="Save wallet"
        busy={walletWorking}
        onCancel={() => setEditingWallet(false)}
        onConfirm={saveWallet}
      >
        <div className="space-y-3">
          <Field
            label="Wallet address or note"
            value={walletForm.address}
            onChange={(value) =>
              setWalletForm((current) => ({ ...current, address: value }))
            }
            placeholder="0x… or a short note"
            area
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label="Wallet name"
              value={walletForm.walletName}
              onChange={(value) =>
                setWalletForm((current) => ({ ...current, walletName: value }))
              }
              placeholder="Trust Wallet"
            />
            <Field
              label="Network name"
              value={walletForm.chainName}
              onChange={(value) =>
                setWalletForm((current) => ({ ...current, chainName: value }))
              }
              placeholder="Ethereum Mainnet"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label="Native symbol"
              value={walletForm.nativeSymbol}
              onChange={(value) =>
                setWalletForm((current) => ({
                  ...current,
                  nativeSymbol: value,
                }))
              }
              placeholder="ETH"
            />
            <Field
              label="Native balance"
              value={walletForm.nativeBalance}
              onChange={(value) =>
                setWalletForm((current) => ({
                  ...current,
                  nativeBalance: value,
                }))
              }
              placeholder="0.00"
            />
          </div>
          <Field
            label="Reason (required)"
            value={walletReason}
            onChange={(value) => setWalletReason(value.slice(0, 300))}
            placeholder="Record why this wallet is being changed"
            area
          />
          {walletError ? (
            <p role="alert" className="text-[11px] leading-5 text-rose-600">
              {walletError}
            </p>
          ) : null}
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={clearingWallet}
        tone="rose"
        title="Clear this wallet record?"
        description="The saved wallet details for this member will be removed. This is recorded in the admin activity log."
        confirmLabel="Clear wallet"
        busy={walletWorking}
        onCancel={() => setClearingWallet(false)}
        onConfirm={clearWalletRecord}
      >
        <div className="space-y-3">
          <Field
            label="Reason (required)"
            value={walletClearReason}
            onChange={(value) => setWalletClearReason(value.slice(0, 300))}
            placeholder="Record why this wallet is being cleared"
            area
          />
          {walletClearError ? (
            <p role="alert" className="text-[11px] leading-5 text-rose-600">
              {walletClearError}
            </p>
          ) : null}
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(cardAction)}
        tone={cardDialog?.tone ?? "blue"}
        title={cardDialog?.title ?? ""}
        description={cardDialog?.description}
        confirmLabel={cardDialog?.confirmLabel ?? "Confirm"}
        busy={cardWorking}
        onCancel={() => setCardAction(null)}
        onConfirm={runCardAction}
      />

      <ConfirmDialog
        open={adjusting}
        title="Adjust member total value"
        description={`Current total value: ${formatAmount(profile.balance, 2)} ${profile.currency || "account currency"}. Every adjustment is recorded in the audit history.`}
        confirmLabel={
          balanceDirection === "add"
            ? "Add total value"
            : "Subtract total value"
        }
        tone={balanceDirection === "subtract" ? "rose" : "blue"}
        busy={working}
        onCancel={() => setAdjusting(false)}
        onConfirm={adjustBalance}
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setBalanceDirection("add")}
              className={`h-9 rounded-lg text-xs font-semibold transition ${
                balanceDirection === "add"
                  ? "bg-white text-emerald-700 shadow-sm"
                  : "text-slate-500"
              }`}
            >
              Add
            </button>
            <button
              type="button"
              onClick={() => setBalanceDirection("subtract")}
              className={`h-9 rounded-lg text-xs font-semibold transition ${
                balanceDirection === "subtract"
                  ? "bg-white text-rose-600 shadow-sm"
                  : "text-slate-500"
              }`}
            >
              Subtract
            </button>
          </div>
          <label className="block">
            <span className="mb-1.5 block text-[11px] font-semibold text-slate-600">
              Amount ({profile.currency || "account currency"})
            </span>
            <input
              type="number"
              min="0.01"
              max="1000000000"
              step="0.01"
              inputMode="decimal"
              value={balanceAmount}
              onChange={(event) => setBalanceAmount(event.target.value)}
              placeholder="0.00"
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[11px] font-semibold text-slate-600">
              Reason (required)
            </span>
            <textarea
              value={balanceReason}
              onChange={(event) =>
                setBalanceReason(event.target.value.slice(0, 300))
              }
              rows={3}
              placeholder="Record why this adjustment is being made"
              className={areaClass}
            />
          </label>
          {balanceError ? (
            <p role="alert" className="text-[11px] leading-5 text-rose-600">
              {balanceError}
            </p>
          ) : null}
        </div>
      </ConfirmDialog>
    </div>
  );
}
