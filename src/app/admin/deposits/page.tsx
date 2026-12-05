"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AdminIcon from "../_components/AdminIcon";
import {
  ConfirmDialog,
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
  formatDateTime,
  timeAgo,
  toErrorMessage,
  useAdminRefresh,
} from "../_lib/admin-client";

interface AdminDeposit {
  id: string;
  uid: string;
  userName: string;
  userEmail: string;
  amount: string;
  asset: string;
  network: string;
  txHash: string;
  note: string;
  status: "pending" | "confirmed" | "rejected";
  createdAt: number;
  reviewedAt?: number;
  reviewedBy?: string;
  reviewNote?: string;
}

interface DepositsResponse {
  deposits: AdminDeposit[];
  nextCursor: string | null;
}

type StatusFilter = "all" | "pending" | "confirmed" | "rejected";

function buildQuery(filter: StatusFilter, cursor: string | null) {
  const params = new URLSearchParams();
  if (filter !== "all") params.set("status", filter);
  if (cursor) params.set("cursor", cursor);
  const query = params.toString();
  return query ? `?${query}` : "";
}

export default function AdminDepositsPage() {
  const [deposits, setDeposits] = useState<AdminDeposit[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [decision, setDecision] = useState<{
    deposit: AdminDeposit;
    status: "confirmed" | "rejected";
  } | null>(null);
  const [reviewNote, setReviewNote] = useState("");
  const [working, setWorking] = useState(false);

  const load = useCallback(async (activeFilter: StatusFilter) => {
    setLoading(true);
    setError("");
    try {
      const result = await adminRequest<DepositsResponse>(
        `/api/admin/deposits${buildQuery(activeFilter, null)}`,
      );
      setDeposits(result.deposits);
      setCursor(result.nextCursor);
    } catch (caught) {
      setError(toErrorMessage(caught, "We couldn’t load the deposit queue."));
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
      const result = await adminRequest<DepositsResponse>(
        `/api/admin/deposits${buildQuery(filter, cursor)}`,
      );
      setDeposits((current) => [...current, ...result.deposits]);
      setCursor(result.nextCursor);
    } catch (caught) {
      setError(toErrorMessage(caught, "We couldn’t load more deposits."));
    } finally {
      setLoadingMore(false);
    }
  }, [cursor, filter]);

  function openDecision(
    deposit: AdminDeposit,
    status: "confirmed" | "rejected",
  ) {
    setDecision({ deposit, status });
    setReviewNote(deposit.reviewNote ?? "");
  }

  async function applyDecision() {
    if (!decision) return;
    setWorking(true);
    try {
      await adminRequest("/api/admin/deposits", {
        method: "PATCH",
        body: JSON.stringify({
          uid: decision.deposit.uid,
          id: decision.deposit.id,
          status: decision.status,
          reviewNote,
        }),
      });
      setDeposits((current) =>
        current.map((item) =>
          item.id === decision.deposit.id && item.uid === decision.deposit.uid
            ? {
                ...item,
                status: decision.status,
                reviewNote,
                reviewedAt: Date.now(),
              }
            : item,
        ),
      );
      setNotice(
        decision.status === "confirmed"
          ? `Deposit of ${decision.deposit.amount} ${decision.deposit.asset} was approved.`
          : `Deposit of ${decision.deposit.amount} ${decision.deposit.asset} was rejected.`,
      );
      setDecision(null);
      if (filter !== "all" && filter !== decision.status) {
        setDeposits((current) =>
          current.filter(
            (item) =>
              !(
                item.id === decision.deposit.id &&
                item.uid === decision.deposit.uid
              ),
          ),
        );
      }
    } catch (caught) {
      setError(toErrorMessage(caught, "We couldn’t update this deposit."));
    } finally {
      setWorking(false);
    }
  }

  return (
    <div className="space-y-6">
      {error ? (
        <Notice tone="error" title="Deposits unavailable" onClose={() => setError("")}>
          {error}
        </Notice>
      ) : null}
      {notice ? (
        <Notice tone="success" onClose={() => setNotice("")}>
          {notice}
        </Notice>
      ) : null}

      <Panel>
        <PanelHeader
          title="Deposit review queue"
          description="Approve or reject crypto deposit requests submitted by members."
          action={
            <FilterTabs<StatusFilter>
              value={filter}
              onChange={setFilter}
              options={[
                { value: "all", label: "All" },
                { value: "pending", label: "Pending" },
                { value: "confirmed", label: "Approved" },
                { value: "rejected", label: "Rejected" },
              ]}
            />
          }
        />

        {loading ? (
          <LoadingState label="Loading deposit requests…" />
        ) : deposits.length ? (
          <div className="divide-y divide-slate-100">
            {deposits.map((deposit) => (
              <div
                key={`${deposit.uid}-${deposit.id}`}
                className="flex flex-col gap-4 px-5 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-600">
                    <AdminIcon name="download" className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900">
                      {formatAmount(deposit.amount)} {deposit.asset}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-500">
                      {deposit.network || "Network not specified"}
                    </p>
                    <Link
                      href={`/admin/users/${deposit.uid}`}
                      className="mt-1 inline-block truncate text-[11px] font-medium text-[#075b9d] hover:underline"
                    >
                      {deposit.userName} · {deposit.userEmail}
                    </Link>
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <AdminIcon name="calendar" className="h-3 w-3" />
                        {timeAgo(deposit.createdAt)}
                      </span>
                      {deposit.txHash ? (
                        <span className="inline-flex max-w-[240px] items-center gap-1">
                          <AdminIcon name="external" className="h-3 w-3" />
                          <span className="truncate font-mono">
                            {deposit.txHash}
                          </span>
                        </span>
                      ) : null}
                    </div>
                    {deposit.note ? (
                      <p className="mt-2 max-w-md rounded-lg bg-slate-50 px-2.5 py-2 text-[11px] text-slate-600">
                        “{deposit.note}”
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-start gap-2 lg:items-end">
                  <StatusPill
                    label={deposit.status}
                    tone={statusTone(deposit.status)}
                  />
                  {deposit.status === "pending" ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openDecision(deposit, "confirmed")}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-[11px] font-semibold text-white transition hover:bg-emerald-500 active:scale-[.98]"
                      >
                        <AdminIcon name="check" className="h-3.5 w-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => openDecision(deposit, "rejected")}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-rose-200 px-3 text-[11px] font-semibold text-rose-600 transition hover:bg-rose-50 active:scale-[.98]"
                      >
                        <AdminIcon name="close" className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    </div>
                  ) : (
                    <p className="text-[10px] text-slate-400">
                      Reviewed {formatDateTime(deposit.reviewedAt)}
                      {deposit.reviewedBy ? ` by ${deposit.reviewedBy}` : ""}
                    </p>
                  )}
                  {deposit.status !== "pending" && deposit.reviewNote ? (
                    <p className="max-w-xs rounded-lg bg-slate-50 px-2.5 py-1.5 text-[10px] text-slate-500 lg:text-right">
                      Note: {deposit.reviewNote}
                    </p>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon="download"
            title="No deposit requests here"
            description="Requests submitted through the deposit page will appear in this queue."
          />
        )}

        {cursor ? (
          <LoadMore
            onClick={loadMore}
            loading={loadingMore}
            label="Load more deposits"
          />
        ) : null}
      </Panel>

      <ConfirmDialog
        open={Boolean(decision)}
        tone={decision?.status === "rejected" ? "rose" : "blue"}
        title={
          decision?.status === "confirmed"
            ? "Approve this deposit?"
            : "Reject this deposit?"
        }
        description={
          decision?.status === "confirmed"
            ? "The deposit will be marked as confirmed and the member will be notified."
            : "The deposit will be marked as rejected. Add a short reason so the member understands the decision."
        }
        confirmLabel={decision?.status === "confirmed" ? "Approve" : "Reject"}
        busy={working}
        onCancel={() => setDecision(null)}
        onConfirm={applyDecision}
      >
        {decision ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
              <p className="text-xs font-semibold text-slate-800">
                {formatAmount(decision.deposit.amount)} {decision.deposit.asset}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {decision.deposit.userName} · {decision.deposit.network}
              </p>
            </div>
            <label className="block">
              <span className="mb-1.5 block text-[11px] font-semibold text-slate-600">
                Review note (optional)
              </span>
              <textarea
                value={reviewNote}
                onChange={(event) => setReviewNote(event.target.value.slice(0, 500))}
                rows={3}
                placeholder="Add context for this decision…"
                className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-300 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
              />
            </label>
          </div>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
