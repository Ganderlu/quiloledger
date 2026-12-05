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

interface AdminTrade {
  id: string;
  uid: string;
  userName: string;
  userEmail: string;
  hash: string;
  chainId: 1 | 8453;
  action: "swap" | "sell";
  fromSymbol: string;
  toSymbol: string;
  amountIn: string;
  amountOut: string;
  status: "pending" | "confirmed" | "failed";
  createdAt: number;
}

interface TradesResponse {
  trades: AdminTrade[];
  nextCursor: string | null;
}

type StatusFilter = "all" | "pending" | "confirmed" | "failed";

function buildQuery(filter: StatusFilter, cursor: string | null) {
  const params = new URLSearchParams();
  if (filter !== "all") params.set("status", filter);
  if (cursor) params.set("cursor", cursor);
  const query = params.toString();
  return query ? `?${query}` : "";
}

export default function AdminTradesPage() {
  const [trades, setTrades] = useState<AdminTrade[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<StatusFilter>("all");

  const load = useCallback(async (activeFilter: StatusFilter) => {
    setLoading(true);
    setError("");
    try {
      const result = await adminRequest<TradesResponse>(
        `/api/admin/trades${buildQuery(activeFilter, null)}`,
      );
      setTrades(result.trades);
      setCursor(result.nextCursor);
    } catch (caught) {
      setError(toErrorMessage(caught, "We couldn’t load trade history."));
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
      const result = await adminRequest<TradesResponse>(
        `/api/admin/trades${buildQuery(filter, cursor)}`,
      );
      setTrades((current) => [...current, ...result.trades]);
      setCursor(result.nextCursor);
    } catch (caught) {
      setError(toErrorMessage(caught, "We couldn’t load more trades."));
    } finally {
      setLoadingMore(false);
    }
  }, [cursor, filter]);

  return (
    <div className="space-y-6">
      {error ? (
        <Notice
          tone="error"
          title="Trades unavailable"
          onClose={() => setError("")}
        >
          {error}
        </Notice>
      ) : null}

      <Panel>
        <PanelHeader
          title="Trade history"
          description="Swaps and sells executed across Ethereum and Base."
          action={
            <FilterTabs<StatusFilter>
              value={filter}
              onChange={setFilter}
              options={[
                { value: "all", label: "All" },
                { value: "pending", label: "Pending" },
                { value: "confirmed", label: "Confirmed" },
                { value: "failed", label: "Failed" },
              ]}
            />
          }
        />

        {loading ? (
          <LoadingState label="Loading trades…" />
        ) : trades.length ? (
          <>
            <div className="divide-y divide-slate-100 md:hidden">
              {trades.map((trade) => {
                const chain = tradeChains[trade.chainId];
                return (
                  <article
                    key={`mobile-${trade.uid}-${trade.id}`}
                    className="space-y-3 px-5 py-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-600">
                          <AdminIcon name="swap" className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-800">
                            {formatAmount(trade.amountIn)} {trade.fromSymbol} →{" "}
                            {formatAmount(trade.amountOut)} {trade.toSymbol}
                          </p>
                          <Link
                            href={`/admin/users/${trade.uid}`}
                            className="mt-0.5 block truncate text-[10px] text-[#075b9d]"
                          >
                            {trade.userName} · {trade.action}
                          </Link>
                        </div>
                      </div>
                      <StatusPill
                        label={trade.status}
                        tone={statusTone(trade.status)}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-3 pl-11 text-[10px] text-slate-400">
                      <span>{chain?.name ?? `Chain ${trade.chainId}`}</span>
                      <span>{timeAgo(trade.createdAt)}</span>
                    </div>
                    {trade.hash && chain ? (
                      <a
                        href={`${chain.explorer}/tx/${trade.hash}`}
                        target="_blank"
                        rel="noreferrer"
                        className="ml-11 inline-flex max-w-[calc(100%-2.75rem)] items-center gap-1 truncate text-[10px] font-medium text-[#075b9d] hover:underline"
                      >
                        <AdminIcon
                          name="external"
                          className="h-3 w-3 shrink-0"
                        />
                        <span className="truncate">{trade.hash}</span>
                      </a>
                    ) : null}
                  </article>
                );
              })}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="min-w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[10px] uppercase tracking-wider text-slate-400">
                    <th className="px-5 py-3 font-semibold sm:px-6">Trade</th>
                    <th className="px-4 py-3 font-semibold">Member</th>
                    <th className="px-4 py-3 font-semibold">Network</th>
                    <th className="px-4 py-3 font-semibold">Transaction</th>
                    <th className="px-4 py-3 font-semibold">When</th>
                    <th className="px-5 py-3 text-right font-semibold sm:px-6">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {trades.map((trade) => {
                    const chain = tradeChains[trade.chainId];
                    return (
                      <tr
                        key={`${trade.uid}-${trade.id}`}
                        className="hover:bg-slate-50/70"
                      >
                        <td className="px-5 py-3.5 sm:px-6">
                          <span className="flex items-center gap-2">
                            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-600">
                              <AdminIcon name="swap" className="h-4 w-4" />
                            </span>
                            <span className="text-slate-700">
                              <span className="block font-semibold text-slate-800">
                                {formatAmount(trade.amountIn)}{" "}
                                {trade.fromSymbol}
                              </span>
                              <span className="mt-0.5 block text-[10px] text-slate-500">
                                → {formatAmount(trade.amountOut)}{" "}
                                {trade.toSymbol}
                              </span>
                            </span>
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <Link
                            href={`/admin/users/${trade.uid}`}
                            className="block max-w-[200px] truncate font-semibold text-slate-800 hover:text-[#075b9d]"
                          >
                            {trade.userName}
                          </Link>
                          <span className="mt-0.5 block max-w-[200px] truncate text-[10px] text-slate-400 capitalize">
                            {trade.action}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-slate-600">
                          {chain?.name ?? `Chain ${trade.chainId}`}
                        </td>
                        <td className="px-4 py-3.5">
                          {trade.hash && chain ? (
                            <a
                              href={`${chain.explorer}/tx/${trade.hash}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex max-w-[180px] items-center gap-1 truncate font-mono text-[10px] text-[#075b9d] hover:underline"
                            >
                              <AdminIcon
                                name="external"
                                className="h-3 w-3 shrink-0"
                              />
                              <span className="truncate">{trade.hash}</span>
                            </a>
                          ) : (
                            <span className="text-[10px] text-slate-400">
                              —
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-slate-500">
                          {timeAgo(trade.createdAt)}
                        </td>
                        <td className="px-5 py-3.5 text-right sm:px-6">
                          <StatusPill
                            label={trade.status}
                            tone={statusTone(trade.status)}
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
            icon="swap"
            title="No trades yet"
            description="Swap and sell activity will appear here as members trade."
          />
        )}

        {cursor ? (
          <LoadMore
            onClick={loadMore}
            loading={loadingMore}
            label="Load more trades"
          />
        ) : null}
      </Panel>
    </div>
  );
}
