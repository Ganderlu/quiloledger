"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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
  SearchInput,
  StatusPill,
} from "../_components/AdminUI";
import {
  adminRequest,
  formatAmount,
  formatDate,
  initials,
  timeAgo,
  toErrorMessage,
  useAdminRefresh,
} from "../_lib/admin-client";

interface AdminUser {
  uid: string;
  fullName: string;
  email: string;
  country: string;
  countryCode: string;
  currency: string;
  balance: number;
  emailVerified: boolean;
  disabled: boolean | null;
  createdAt: string | null;
}

interface UsersResponse {
  users: AdminUser[];
  nextCursor: string | null;
}

type StatusFilter = "all" | "active" | "disabled";

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [notice, setNotice] = useState("");
  const [pendingUser, setPendingUser] = useState<AdminUser | null>(null);
  const [working, setWorking] = useState(false);
  const [adjustmentUser, setAdjustmentUser] = useState<AdminUser | null>(null);
  const [adjustmentDirection, setAdjustmentDirection] = useState<
    "add" | "subtract"
  >("add");
  const [adjustmentAmount, setAdjustmentAmount] = useState("");
  const [adjustmentReason, setAdjustmentReason] = useState("");
  const [adjustmentError, setAdjustmentError] = useState("");
  const [adjustmentWorking, setAdjustmentWorking] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await adminRequest<UsersResponse>("/api/admin/users");
      setUsers(result.users);
      setCursor(result.nextCursor);
    } catch (caught) {
      setError(toErrorMessage(caught, "We couldn’t load the user directory."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useAdminRefresh(load);

  const loadMore = useCallback(async () => {
    if (!cursor) return;
    setLoadingMore(true);
    try {
      const result = await adminRequest<UsersResponse>(
        `/api/admin/users?cursor=${encodeURIComponent(cursor)}`,
      );
      setUsers((current) => [...current, ...result.users]);
      setCursor(result.nextCursor);
    } catch (caught) {
      setError(toErrorMessage(caught, "We couldn’t load more users."));
    } finally {
      setLoadingMore(false);
    }
  }, [cursor]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return users.filter((user) => {
      if (filter === "active" && user.disabled !== false) return false;
      if (filter === "disabled" && user.disabled !== true) return false;
      if (!query) return true;
      return (
        user.fullName.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query) ||
        user.uid.toLowerCase().includes(query) ||
        user.country.toLowerCase().includes(query)
      );
    });
  }, [users, search, filter]);

  async function applyStatus() {
    if (!pendingUser) return;
    const nextDisabled = pendingUser.disabled !== true;
    setWorking(true);
    try {
      await adminRequest("/api/admin/users", {
        method: "PATCH",
        body: JSON.stringify({ uid: pendingUser.uid, disabled: nextDisabled }),
      });
      setUsers((current) =>
        current.map((user) =>
          user.uid === pendingUser.uid
            ? { ...user, disabled: nextDisabled }
            : user,
        ),
      );
      setNotice(
        nextDisabled
          ? `${pendingUser.fullName} can no longer sign in.`
          : `${pendingUser.fullName} can sign in again.`,
      );
      setPendingUser(null);
    } catch (caught) {
      setError(toErrorMessage(caught, "We couldn’t update this account."));
    } finally {
      setWorking(false);
    }
  }

  async function applyBalanceAdjustment() {
    if (!adjustmentUser) return;
    const amount = Number(adjustmentAmount);
    if (!Number.isFinite(amount) || amount <= 0 || !adjustmentReason.trim()) {
      setAdjustmentError(
        "Enter a positive amount and a reason for the adjustment.",
      );
      return;
    }

    setAdjustmentWorking(true);
    setAdjustmentError("");
    try {
      const result = await adminRequest<{ balance: number }>(
        `/api/admin/users/${adjustmentUser.uid}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            action: "adjust-balance",
            direction: adjustmentDirection,
            amount,
            reason: adjustmentReason.trim(),
          }),
        },
      );
      setUsers((current) =>
        current.map((user) =>
          user.uid === adjustmentUser.uid
            ? { ...user, balance: result.balance }
            : user,
        ),
      );
      setNotice(`Total value updated for ${adjustmentUser.fullName}.`);
      setAdjustmentUser(null);
      setAdjustmentAmount("");
      setAdjustmentReason("");
    } catch (caught) {
      setAdjustmentError(
        toErrorMessage(caught, "We couldn’t adjust this user’s total value."),
      );
    } finally {
      setAdjustmentWorking(false);
    }
  }

  return (
    <div className="space-y-6">
      {error ? (
        <Notice
          tone="error"
          title="Users unavailable"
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

      <Panel>
        <PanelHeader
          title="User directory"
          description="Every member account, linked to its Firebase Auth record."
          action={
            <span className="text-[11px] font-medium text-slate-400">
              {filtered.length} shown
            </span>
          }
        />
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search by name, email, UID or country"
            className="sm:max-w-sm"
          />
          <FilterTabs<StatusFilter>
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: "All" },
              { value: "active", label: "Active" },
              { value: "disabled", label: "Disabled" },
            ]}
          />
        </div>

        {loading ? (
          <LoadingState label="Loading users…" />
        ) : filtered.length ? (
          <>
            <div className="divide-y divide-slate-100 md:hidden">
              {filtered.map((user) => (
                <article key={user.uid} className="space-y-3 px-5 py-4">
                  <Link
                    href={`/admin/users/${user.uid}`}
                    className="flex min-w-0 items-center gap-3"
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#edf4f8] text-[11px] font-bold text-[#075b9d]">
                      {initials(user.fullName)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate text-xs font-semibold text-slate-800">
                          {user.fullName}
                        </span>
                        {user.emailVerified ? (
                          <AdminIcon
                            name="check"
                            className="h-3.5 w-3.5 shrink-0 text-emerald-500"
                          />
                        ) : null}
                      </span>
                      <span className="mt-0.5 block truncate text-[11px] text-slate-500">
                        {user.email || "No email on file"}
                      </span>
                    </span>
                    <StatusPill
                      label={user.disabled ? "disabled" : "active"}
                      tone={user.disabled ? "rose" : "emerald"}
                    />
                  </Link>
                  <div className="flex items-center justify-between gap-3 pl-[52px] text-[10px] text-slate-400">
                    <span>
                      {[user.country, timeAgo(user.createdAt)]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </span>
                    <span>{formatDate(user.createdAt)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 pl-[52px]">
                    <span className="text-[11px] font-semibold text-slate-700">
                      {formatAmount(user.balance, 2)} {user.currency}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAdjustmentUser(user);
                        setAdjustmentDirection("add");
                        setAdjustmentError("");
                      }}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#b8d7e8] px-2.5 text-[10px] font-semibold text-[#075b9d] transition hover:bg-[#f1f8fc]"
                    >
                      <AdminIcon name="plus" className="h-3 w-3" />
                      Adjust value
                    </button>
                  </div>
                  <div className="flex gap-2 pl-[52px]">
                    <Link
                      href={`/admin/users/${user.uid}`}
                      className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50"
                    >
                      <AdminIcon name="eye" className="h-3.5 w-3.5" />
                      View profile
                    </Link>
                    <button
                      type="button"
                      onClick={() => setPendingUser(user)}
                      className={`inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border text-[11px] font-semibold transition ${
                        user.disabled
                          ? "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                          : "border-rose-200 text-rose-600 hover:bg-rose-50"
                      }`}
                    >
                      <AdminIcon
                        name={user.disabled ? "check" : "lock"}
                        className="h-3.5 w-3.5"
                      />
                      {user.disabled ? "Enable" : "Disable"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="min-w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[10px] uppercase tracking-wider text-slate-400">
                    <th className="px-5 py-3 font-semibold sm:px-6">Member</th>
                    <th className="px-4 py-3 font-semibold">Country</th>
                    <th className="px-4 py-3 font-semibold">Total value</th>
                    <th className="px-4 py-3 font-semibold">Joined</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold sm:px-6">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((user) => (
                    <tr
                      key={user.uid}
                      className="transition hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-3.5 sm:px-6">
                        <Link
                          href={`/admin/users/${user.uid}`}
                          className="flex items-center gap-3"
                        >
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#edf4f8] text-[11px] font-bold text-[#075b9d]">
                            {initials(user.fullName)}
                          </span>
                          <span className="min-w-0">
                            <span className="flex items-center gap-1.5">
                              <span className="truncate text-xs font-semibold text-slate-800">
                                {user.fullName}
                              </span>
                              {user.emailVerified ? (
                                <AdminIcon
                                  name="check"
                                  className="h-3.5 w-3.5 shrink-0 text-emerald-500"
                                />
                              ) : null}
                            </span>
                            <span className="mt-0.5 block truncate text-[11px] text-slate-500">
                              {user.email || "No email on file"}
                            </span>
                          </span>
                        </Link>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {user.country || "—"}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-700">
                        {formatAmount(user.balance, 2)} {user.currency}
                      </td>
                      <td className="px-4 py-3.5 text-slate-500">
                        <span className="block">{timeAgo(user.createdAt)}</span>
                        <span className="mt-0.5 block text-[10px] text-slate-400">
                          {formatDate(user.createdAt)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusPill
                          label={user.disabled ? "disabled" : "active"}
                          tone={user.disabled ? "rose" : "emerald"}
                        />
                      </td>
                      <td className="px-5 py-3.5 sm:px-6">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setAdjustmentUser(user);
                              setAdjustmentDirection("add");
                              setAdjustmentError("");
                            }}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#b8d7e8] px-2.5 text-[11px] font-semibold text-[#075b9d] transition hover:bg-[#f1f8fc]"
                          >
                            <AdminIcon name="plus" className="h-3.5 w-3.5" />
                            Adjust
                          </button>
                          <Link
                            href={`/admin/users/${user.uid}`}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50"
                          >
                            <AdminIcon name="eye" className="h-3.5 w-3.5" />
                            View
                          </Link>
                          <button
                            type="button"
                            onClick={() => setPendingUser(user)}
                            className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-semibold transition ${
                              user.disabled
                                ? "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                                : "border-rose-200 text-rose-600 hover:bg-rose-50"
                            }`}
                          >
                            <AdminIcon
                              name={user.disabled ? "check" : "lock"}
                              className="h-3.5 w-3.5"
                            />
                            {user.disabled ? "Enable" : "Disable"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <EmptyState
            icon="users"
            title="No users match this view"
            description="Try a different search term or status filter."
          />
        )}

        {cursor ? (
          <LoadMore
            onClick={loadMore}
            loading={loadingMore}
            label="Load more users"
          />
        ) : null}
      </Panel>

      <ConfirmDialog
        open={Boolean(pendingUser)}
        tone={pendingUser?.disabled ? "blue" : "rose"}
        title={
          pendingUser?.disabled
            ? "Re-enable this account?"
            : "Disable this account?"
        }
        description={
          pendingUser?.disabled
            ? "The member will be able to sign in again immediately."
            : "The member will be signed out and blocked from signing in until you re-enable the account."
        }
        confirmLabel={
          pendingUser?.disabled ? "Enable account" : "Disable account"
        }
        busy={working}
        onCancel={() => setPendingUser(null)}
        onConfirm={applyStatus}
      >
        {pendingUser ? (
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-white text-[11px] font-bold text-[#075b9d]">
              {initials(pendingUser.fullName)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-800">
                {pendingUser.fullName}
              </p>
              <p className="truncate text-[11px] text-slate-500">
                {pendingUser.email || pendingUser.uid}
              </p>
            </div>
          </div>
        ) : null}
      </ConfirmDialog>
      <ConfirmDialog
        open={Boolean(adjustmentUser)}
        title="Adjust member total value"
        description={
          adjustmentUser
            ? `Current total value: ${formatAmount(adjustmentUser.balance, 2)} ${adjustmentUser.currency || "account currency"}. This change will be recorded in the audit history.`
            : undefined
        }
        confirmLabel={
          adjustmentDirection === "add"
            ? "Add total value"
            : "Subtract total value"
        }
        tone={adjustmentDirection === "subtract" ? "rose" : "blue"}
        busy={adjustmentWorking}
        onCancel={() => setAdjustmentUser(null)}
        onConfirm={applyBalanceAdjustment}
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setAdjustmentDirection("add")}
              className={`h-9 rounded-lg text-xs font-semibold transition ${
                adjustmentDirection === "add"
                  ? "bg-white text-emerald-700 shadow-sm"
                  : "text-slate-500"
              }`}
            >
              Add
            </button>
            <button
              type="button"
              onClick={() => setAdjustmentDirection("subtract")}
              className={`h-9 rounded-lg text-xs font-semibold transition ${
                adjustmentDirection === "subtract"
                  ? "bg-white text-rose-600 shadow-sm"
                  : "text-slate-500"
              }`}
            >
              Subtract
            </button>
          </div>
          <label className="block">
            <span className="mb-1.5 block text-[11px] font-semibold text-slate-600">
              Amount ({adjustmentUser?.currency || "account currency"})
            </span>
            <input
              type="number"
              min="0.01"
              max="1000000000"
              step="0.01"
              inputMode="decimal"
              value={adjustmentAmount}
              onChange={(event) => setAdjustmentAmount(event.target.value)}
              placeholder="0.00"
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-300 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[11px] font-semibold text-slate-600">
              Reason (required)
            </span>
            <textarea
              value={adjustmentReason}
              onChange={(event) =>
                setAdjustmentReason(event.target.value.slice(0, 300))
              }
              rows={3}
              placeholder="Record why this adjustment is being made"
              className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-300 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
            />
          </label>
          {adjustmentError ? (
            <p role="alert" className="text-[11px] leading-5 text-rose-600">
              {adjustmentError}
            </p>
          ) : null}
        </div>
      </ConfirmDialog>
    </div>
  );
}
