"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AdminIcon from "./_components/AdminIcon";
import {
  EmptyState,
  LoadingState,
  Notice,
  Panel,
  PanelHeader,
  StatCard,
  StatusPill,
  statusTone,
} from "./_components/AdminUI";
import {
  adminRequest,
  formatNumber,
  initials,
  timeAgo,
  toErrorMessage,
  useAdminRefresh,
} from "./_lib/admin-client";

interface OverviewData {
  metrics: {
    totalUsers: number;
    newUsers7d: number;
    totalMessages: number;
    openMessages: number;
    totalCards: number;
    pendingDeposits: number;
  };
  signups: { date: string; label: string; count: number }[];
  recentUsers: {
    uid: string;
    fullName: string;
    email: string;
    country: string;
    createdAt: string | null;
  }[];
  recentMessages: {
    id: string;
    name: string;
    email: string;
    topic: string;
    message: string;
    status: "open" | "resolved";
    createdAt: string | null;
  }[];
  recentDeposits: {
    id: string;
    uid: string;
    userName: string;
    userEmail: string;
    asset: string;
    network: string;
    amount: string;
    status: string;
    createdAt: number;
  }[];
  recentTransactions: {
    id: string;
    uid: string;
    userName: string;
    userEmail: string;
    type: string;
    assetCode: string;
    amount: string;
    status: string;
    createdAt: number;
  }[];
  generatedAt: string;
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await adminRequest<OverviewData>("/api/admin/overview"));
    } catch (caught) {
      setError(toErrorMessage(caught, "We couldn’t load the platform overview."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useAdminRefresh(load);

  const maxSignups = data
    ? Math.max(1, ...data.signups.map((day) => day.count))
    : 1;

  return (
    <div className="space-y-6">
      {error ? (
        <Notice tone="error" title="Overview unavailable" onClose={() => setError("")}>
          {error}
        </Notice>
      ) : null}

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold tracking-tight text-slate-900">Platform snapshot</h2>
            <p className="mt-1 text-xs text-slate-500">
              Live counts and the latest activity across QuiloxWallet.
            </p>
          </div>
          {data?.generatedAt ? (
            <p className="text-[10px] text-slate-400">
              Updated {timeAgo(data.generatedAt)}
            </p>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Registered users"
            value={formatNumber(data?.metrics.totalUsers)}
            hint={`${formatNumber(data?.metrics.newUsers7d)} joined in the last 7 days`}
            icon="users"
            tone="blue"
          />
          <StatCard
            label="Virtual cards"
            value={formatNumber(data?.metrics.totalCards)}
            hint="Issued cards on the platform"
            icon="card"
            tone="emerald"
          />
          <StatCard
            label="Deposits awaiting review"
            value={formatNumber(data?.metrics.pendingDeposits)}
            hint="Open the deposits queue to approve or reject"
            icon="download"
            tone="amber"
          />
          <StatCard
            label="Contact messages"
            value={formatNumber(data?.metrics.totalMessages)}
            hint={`${formatNumber(data?.metrics.openMessages)} still open`}
            icon="inbox"
            tone="slate"
          />
        </div>
      </section>

      <Panel>
        <PanelHeader
          title="New sign-ups"
          description="Accounts created over the last 14 days"
        />
        {!data && loading ? (
          <LoadingState label="Loading sign-up trend…" />
        ) : data ? (
          <div className="px-5 py-6 sm:px-6">
            <div className="flex h-40 items-end gap-1.5 sm:gap-2.5">
              {data.signups.map((day) => (
                <div
                  key={day.date}
                  className="group flex h-full flex-1 flex-col items-center justify-end gap-2"
                  title={`${day.label}: ${day.count} new`}
                >
                  <span className="text-[9px] font-semibold text-slate-400 opacity-0 transition group-hover:opacity-100">
                    {day.count}
                  </span>
                  <div
                    className="w-full rounded-t-md bg-gradient-to-t from-[#075b9d] to-[#4aa3e0] transition-all group-hover:from-[#064c82]"
                    style={{
                      height: `${Math.max(4, (day.count / maxSignups) * 100)}%`,
                    }}
                  />
                  <span className="w-full truncate text-center text-[8px] text-slate-400">
                    {day.label.split(" ")[1]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </Panel>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel>
          <PanelHeader
            title="Recent users"
            description="Latest profile records"
            action={
              <Link
                href="/admin/users"
                className="text-xs font-semibold text-[#075b9d] hover:underline"
              >
                View users
              </Link>
            }
          />
          {!data && loading ? (
            <LoadingState label="Loading users…" />
          ) : data?.recentUsers.length ? (
            <div className="divide-y divide-slate-100">
              {data.recentUsers.map((user) => (
                <Link
                  key={user.uid}
                  href={`/admin/users/${user.uid}`}
                  className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-slate-50"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#edf4f8] text-[11px] font-bold text-[#075b9d]">
                    {initials(user.fullName)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-slate-800">
                      {user.fullName}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-500">
                      {user.email || "No email"}
                    </p>
                  </div>
                  <p className="hidden shrink-0 text-[10px] text-slate-400 sm:block">
                    {timeAgo(user.createdAt)}
                  </p>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState icon="users" title="No user profiles found" />
          )}
        </Panel>

        <Panel>
          <PanelHeader
            title="Recent deposits"
            description="Latest deposit requests"
            action={
              <Link
                href="/admin/deposits"
                className="text-xs font-semibold text-[#075b9d] hover:underline"
              >
                Review queue
              </Link>
            }
          />
          {!data && loading ? (
            <LoadingState label="Loading deposits…" />
          ) : data?.recentDeposits.length ? (
            <div className="divide-y divide-slate-100">
              {data.recentDeposits.map((deposit) => (
                <div
                  key={`${deposit.uid}-${deposit.id}`}
                  className="flex items-center justify-between gap-3 px-5 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-800">
                      {deposit.amount} {deposit.asset}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-500">
                      {deposit.userName} · {deposit.network}
                    </p>
                  </div>
                  <StatusPill label={deposit.status} tone={statusTone(deposit.status)} />
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon="download"
              title="No deposit requests"
              description="Deposit requests submitted by users will appear here."
            />
          )}
        </Panel>

        <Panel>
          <PanelHeader
            title="Recent transactions"
            description="Buys, sends and receives"
            action={
              <Link
                href="/admin/transactions"
                className="text-xs font-semibold text-[#075b9d] hover:underline"
              >
                View all
              </Link>
            }
          />
          {!data && loading ? (
            <LoadingState label="Loading transactions…" />
          ) : data?.recentTransactions.length ? (
            <div className="divide-y divide-slate-100">
              {data.recentTransactions.map((transaction) => (
                <div
                  key={`${transaction.uid}-${transaction.id}`}
                  className="flex items-center justify-between gap-3 px-5 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-800">
                      <span className="capitalize">{transaction.type}</span>{" "}
                      {transaction.amount} {transaction.assetCode}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-500">
                      {transaction.userName}
                    </p>
                  </div>
                  <StatusPill
                    label={transaction.status}
                    tone={statusTone(transaction.status)}
                  />
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon="activity" title="No transactions yet" />
          )}
        </Panel>

        <Panel>
          <PanelHeader
            title="Recent messages"
            description="Latest contact submissions"
            action={
              <Link
                href="/admin/inbox"
                className="text-xs font-semibold text-[#075b9d] hover:underline"
              >
                Open inbox
              </Link>
            }
          />
          {!data && loading ? (
            <LoadingState label="Loading messages…" />
          ) : data?.recentMessages.length ? (
            <div className="divide-y divide-slate-100">
              {data.recentMessages.map((message) => (
                <Link
                  key={message.id}
                  href="/admin/inbox"
                  className="flex items-start gap-3 px-5 py-3.5 transition hover:bg-slate-50"
                >
                  <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-500">
                    <AdminIcon name="inbox" className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-slate-800">
                        {message.topic}
                      </span>
                      <StatusPill
                        label={message.status}
                        tone={message.status === "resolved" ? "emerald" : "blue"}
                      />
                    </span>
                    <span className="mt-1 block truncate text-[11px] text-slate-500">
                      {message.name}: {message.message}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState icon="inbox" title="No contact messages yet" />
          )}
        </Panel>
      </div>
    </div>
  );
}
