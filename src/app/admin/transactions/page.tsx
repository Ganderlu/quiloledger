"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AdminIcon from "../_components/AdminIcon";
import {
  EmptyState,
  FilterTabs,
  LoadMore,
  LoadingState,
  Notice,
  Panel,
  PanelHeader,
  StatusPill,
  statusTone,
} from "../_components/AdminUI";
import {
  adminRequest,
  formatAmount,
  timeAgo,
  toErrorMessage,
  useAdminRefresh,
} from "../_lib/admin-client";
import { tradeChains } from "@/lib/trade-tokens";

interface AdminTransaction {
  id: string;
  uid: string;
  userName: string;
  userEmail: string;
  type: "buy" | "send" | "receive";
  status: string;
  assetCode: string;
  chainId: 1 | 8453;
  hash: string;
  amount: string;
  fiatAmount?: number;
  fiatCurrency?: string;
  provider?: string;
  networkCode?: string;
  providerTransactionId?: string;
  providerStatus?: string;
  verification?: string;
  cryptoTransactionId?: string;
  walletAddress?: string;
  counterpartyAddress?: string;
  createdAt: number;
}

interface TransactionsResponse {
  transactions: AdminTransaction[];
  nextCursor: string | null;
}

type TypeFilter = "all" | "buy" | "send" | "receive";

const typeIcon: Record<
  AdminTransaction["type"],
  "activity" | "external" | "download"
> = {
  buy: "download",
  send: "external",
  receive: "activity",
};

function buildQuery(filter: TypeFilter, cursor: string | null) {
  const params = new URLSearchParams();
  if (filter !== "all") params.set("type", filter);
  if (cursor) params.set("cursor", cursor);
  const query = params.toString();
  return query ? `?${query}` : "";
}

export default function AdminTransactionsPage() {
  const [transactions, setTransactions] = useState<AdminTransaction[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<TypeFilter>("all");

  const load = useCallback(async (activeFilter: TypeFilter) => {
    setLoading(true);
    setError("");
    try {
      const result = await adminRequest<TransactionsResponse>(
        `/api/admin/transactions${buildQuery(activeFilter, null)}`,
      );
      setTransactions(result.transactions);
      setCursor(result.nextCursor);
    } catch (caught) {
      setError(toErrorMessage(caught, "We couldn’t load wallet activity."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(filter);
  }, [load, filter]);

  useAdminRefresh(() => void load(filter));

  const loadMore = useCallback(async () => {
    if (!cursor) return;
    setLoadingMore(true);
    try {
      const result = await adminRequest<TransactionsResponse>(
        `/api/admin/transactions${buildQuery(filter, cursor)}`,
      );
      setTransactions((current) => [...current, ...result.transactions]);
      setCursor(result.nextCursor);
    } catch (caught) {
      setError(toErrorMessage(caught, "We couldn’t load more activity."));
    } finally {
      setLoadingMore(false);
    }
  }, [cursor, filter]);

  return (
    <div className="space-y-6">
      {error ? (
        <Notice
          tone="error"
          title="Activity unavailable"
          onClose={() => setError("")}
        >
          {error}
        </Notice>
      ) : null}

      <Panel>
        <PanelHeader
          title="Wallet activity"
          description="Buys, sends and receives recorded across every member wallet."
          action={
            <FilterTabs<TypeFilter>
              value={filter}
              onChange={setFilter}
              options={[
                { value: "all", label: "All" },
                { value: "buy", label: "Buy" },
                { value: "send", label: "Send" },
                { value: "receive", label: "Receive" },
              ]}
            />
          }
        />

        {loading ? (
          <LoadingState label="Loading wallet activity…" />
        ) : transactions.length ? (
          <>
            <div className="divide-y divide-slate-100 md:hidden">
              {transactions.map((transaction) => (
                <article
                  key={`mobile-${transaction.uid}-${transaction.id}`}
                  className="space-y-3 px-5 py-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600">
                        <AdminIcon
                          name={typeIcon[transaction.type]}
                          className="h-4 w-4"
                        />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold capitalize text-slate-800">
                          {transaction.type}
                        </p>
                        <Link
                          href={`/admin/users/${transaction.uid}`}
                          className="block max-w-[200px] truncate text-[10px] text-[#075b9d]"
                        >
                          {transaction.userName}
                        </Link>
                      </div>
                    </div>
                    <StatusPill
                      label={transaction.status}
                      tone={statusTone(transaction.status)}
                    />
                  </div>
                  <div className="flex items-end justify-between gap-3 pl-11">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-800">
                        {transaction.amount
                          ? `${formatAmount(transaction.amount)} ${transaction.assetCode}`
                          : "Amount unavailable"}
                      </p>
                      {transaction.fiatAmount !== undefined ? (
                        <p className="mt-0.5 text-[10px] text-slate-500">
                          Paid {formatAmount(transaction.fiatAmount, 2)}{" "}
                          {transaction.fiatCurrency ?? ""}
                          {transaction.provider
                            ? ` via ${transaction.provider}`
                            : ""}
                        </p>
                      ) : null}
                      {transaction.walletAddress ? (
                        <p className="mt-1 break-all font-mono text-[9px] text-slate-400">
                          To {transaction.walletAddress}
                        </p>
                      ) : null}
                      {transaction.type === "buy" ? (
                        <p className="mt-1 text-[9px] text-slate-400">
                          {transaction.verification ===
                          "moonpay_webhook_verified"
                            ? "MoonPay webhook verified"
                            : "Checkout report, not provider-verified"}
                          {transaction.networkCode
                            ? ` · ${transaction.networkCode.toUpperCase()}`
                            : ""}
                        </p>
                      ) : null}
                    </div>
                    <span className="shrink-0 text-[10px] text-slate-400">
                      {timeAgo(transaction.createdAt)}
                    </span>
                  </div>
                  {transaction.hash && tradeChains[transaction.chainId] ? (
                    <a
                      href={`${tradeChains[transaction.chainId].explorer}/tx/${transaction.hash}`}
                      target="_blank"
                      rel="noreferrer"
                      className="ml-11 inline-flex max-w-[calc(100%-2.75rem)] items-center gap-1 truncate text-[10px] font-medium text-[#075b9d] hover:underline"
                    >
                      <AdminIcon name="external" className="h-3 w-3 shrink-0" />
                      <span className="truncate">{transaction.hash}</span>
                    </a>
                  ) : null}
                </article>
              ))}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="min-w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[10px] uppercase tracking-wider text-slate-400">
                    <th className="px-5 py-3 font-semibold sm:px-6">Type</th>
                    <th className="px-4 py-3 font-semibold">Member</th>
                    <th className="px-4 py-3 font-semibold">Amount</th>
                    <th className="px-4 py-3 font-semibold">Reference</th>
                    <th className="px-4 py-3 font-semibold">When</th>
                    <th className="px-5 py-3 text-right font-semibold sm:px-6">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {transactions.map((transaction) => {
                    const explorer = tradeChains[transaction.chainId]?.explorer;
                    return (
                      <tr
                        key={`${transaction.uid}-${transaction.id}`}
                        className="hover:bg-slate-50/70"
                      >
                        <td className="px-5 py-3.5 sm:px-6">
                          <span className="flex items-center gap-2">
                            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600">
                              <AdminIcon
                                name={typeIcon[transaction.type]}
                                className="h-4 w-4"
                              />
                            </span>
                            <span className="capitalize text-slate-700">
                              {transaction.type}
                            </span>
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <Link
                            href={`/admin/users/${transaction.uid}`}
                            className="block max-w-[200px] truncate font-semibold text-slate-800 hover:text-[#075b9d]"
                          >
                            {transaction.userName}
                          </Link>
                          <span className="mt-0.5 block max-w-[200px] truncate text-[10px] text-slate-400">
                            {transaction.userEmail}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-slate-700">
                          <span className="block font-semibold">
                            {transaction.amount
                              ? `${formatAmount(transaction.amount)} ${transaction.assetCode}`
                              : "—"}
                          </span>
                          {transaction.fiatAmount !== undefined ? (
                            <span className="mt-0.5 block text-[10px] text-slate-400">
                              {formatAmount(transaction.fiatAmount, 2)}{" "}
                              {transaction.fiatCurrency ?? ""}
                            </span>
                          ) : null}
                        </td>
                        <td className="px-4 py-3.5">
                          {transaction.hash && explorer ? (
                            <a
                              href={`${explorer}/tx/${transaction.hash}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex max-w-[180px] items-center gap-1 truncate font-mono text-[10px] text-[#075b9d] hover:underline"
                            >
                              <AdminIcon
                                name="external"
                                className="h-3 w-3 shrink-0"
                              />
                              <span className="truncate">
                                {transaction.hash}
                              </span>
                            </a>
                          ) : transaction.providerTransactionId ? (
                            <span className="block max-w-[180px]">
                              <span className="block text-[10px] text-slate-500">
                                {transaction.provider ?? "Provider"}
                                {transaction.networkCode
                                  ? ` · ${transaction.networkCode.toUpperCase()}`
                                  : ""}
                              </span>
                              <span className="mt-0.5 block truncate font-mono text-[9px] text-slate-400">
                                {transaction.providerTransactionId}
                              </span>
                              {transaction.verification ? (
                                <span className="mt-0.5 block text-[9px] text-slate-400">
                                  {transaction.verification ===
                                  "moonpay_webhook_verified"
                                    ? "Webhook verified"
                                    : "Checkout-reported"}
                                </span>
                              ) : null}
                            </span>
                          ) : (
                            <span className="text-[10px] text-slate-400">
                              {transaction.provider ?? "—"}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-slate-500">
                          {timeAgo(transaction.createdAt)}
                        </td>
                        <td className="px-5 py-3.5 text-right sm:px-6">
                          <StatusPill
                            label={transaction.status}
                            tone={statusTone(transaction.status)}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <EmptyState
            icon="activity"
            title="No wallet activity yet"
            description="Buys, sends and receives will appear here as members transact."
          />
        )}

        {cursor ? (
          <LoadMore
            onClick={loadMore}
            loading={loadingMore}
            label="Load more activity"
          />
        ) : null}
      </Panel>
    </div>
  );
}
