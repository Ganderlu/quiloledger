"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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
  StatCard,
  StatusPill,
} from "../_components/AdminUI";
import {
  adminRequest,
  formatDateTime,
  initials,
  timeAgo,
  toErrorMessage,
  useAdminRefresh,
} from "../_lib/admin-client";

interface AdminMessage {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  status: "open" | "resolved";
  createdAt: string | null;
}

interface MessagesResponse {
  messages: AdminMessage[];
  nextCursor: string | null;
}

type StatusFilter = "all" | "open" | "resolved";

export default function AdminInboxPage() {
  const [messages, setMessages] = useState<AdminMessage[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [pending, setPending] = useState<AdminMessage | null>(null);
  const [working, setWorking] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await adminRequest<MessagesResponse>("/api/admin/messages");
      setMessages(result.messages);
      setCursor(result.nextCursor);
    } catch (caught) {
      setError(toErrorMessage(caught, "We couldn’t load the contact inbox."));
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
      const result = await adminRequest<MessagesResponse>(
        `/api/admin/messages?cursor=${encodeURIComponent(cursor)}`,
      );
      setMessages((current) => [...current, ...result.messages]);
      setCursor(result.nextCursor);
    } catch (caught) {
      setError(toErrorMessage(caught, "We couldn’t load more messages."));
    } finally {
      setLoadingMore(false);
    }
  }, [cursor]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return messages.filter((message) => {
      if (filter !== "all" && message.status !== filter) return false;
      if (!query) return true;
      return (
        message.name.toLowerCase().includes(query) ||
        message.email.toLowerCase().includes(query) ||
        message.topic.toLowerCase().includes(query) ||
        message.message.toLowerCase().includes(query)
      );
    });
  }, [messages, search, filter]);

  const openCount = messages.filter((message) => message.status === "open").length;

  async function applyStatus() {
    if (!pending) return;
    const nextStatus = pending.status === "open" ? "resolved" : "open";
    setWorking(true);
    try {
      await adminRequest("/api/admin/messages", {
        method: "PATCH",
        body: JSON.stringify({ id: pending.id, status: nextStatus }),
      });
      setMessages((current) =>
        current.map((message) =>
          message.id === pending.id
            ? { ...message, status: nextStatus as AdminMessage["status"] }
            : message,
        ),
      );
      setNotice(
        nextStatus === "resolved"
          ? "Message marked as resolved."
          : "Message reopened.",
      );
      setPending(null);
    } catch (caught) {
      setError(toErrorMessage(caught, "We couldn’t update this message."));
    } finally {
      setWorking(false);
    }
  }

  return (
    <div className="space-y-6">
      {error ? (
        <Notice tone="error" title="Inbox unavailable" onClose={() => setError("")}>
          {error}
        </Notice>
      ) : null}
      {notice ? (
        <Notice tone="success" onClose={() => setNotice("")}>
          {notice}
        </Notice>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Messages loaded"
          value={String(messages.length)}
          icon="inbox"
          tone="blue"
        />
        <StatCard
          label="Open"
          value={String(openCount)}
          hint="Awaiting a response"
          icon="clock"
          tone="amber"
        />
        <StatCard
          label="Resolved"
          value={String(messages.length - openCount)}
          hint="Closed conversations"
          icon="check"
          tone="emerald"
        />
      </div>

      <Panel>
        <PanelHeader
          title="Contact inbox"
          description="Messages submitted through the public contact form."
          action={
            <FilterTabs<StatusFilter>
              value={filter}
              onChange={setFilter}
              options={[
                { value: "all", label: "All" },
                { value: "open", label: "Open" },
                { value: "resolved", label: "Resolved" },
              ]}
            />
          }
        />
        <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search by name, email, topic or message"
            className="sm:max-w-md"
          />
        </div>

        {loading ? (
          <LoadingState label="Loading messages…" />
        ) : filtered.length ? (
          <div className="divide-y divide-slate-100">
            {filtered.map((message) => {
              const isOpen = expanded === message.id;
              return (
                <div key={message.id} className="px-5 py-4 sm:px-6">
                  <div className="flex items-start gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#edf4f8] text-[11px] font-bold text-[#075b9d]">
                      {initials(message.name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-slate-800">
                            {message.name}
                          </p>
                          <p className="truncate text-[11px] text-slate-500">
                            {message.email || "No email"}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusPill
                            label={message.topic}
                            tone="slate"
                            withDot={false}
                          />
                          <StatusPill
                            label={message.status}
                            tone={message.status === "resolved" ? "emerald" : "blue"}
                          />
                        </div>
                      </div>

                      <p
                        className={`mt-2 text-xs leading-5 text-slate-600 ${
                          isOpen ? "" : "line-clamp-2"
                        }`}
                      >
                        {message.message}
                      </p>

                      <div className="mt-2.5 flex flex-wrap items-center gap-3">
                        <span className="text-[10px] text-slate-400">
                          {timeAgo(message.createdAt)} ·{" "}
                          {formatDateTime(message.createdAt)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setExpanded(isOpen ? null : message.id)}
                          className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#075b9d] hover:underline"
                        >
                          {isOpen ? "Show less" : "Read full message"}
                          <AdminIcon
                            name="chevron"
                            className={`h-3 w-3 transition ${isOpen ? "-rotate-90" : "rotate-90"}`}
                          />
                        </button>
                        {message.email ? (
                          <a
                            href={`mailto:${message.email}?subject=${encodeURIComponent(
                              `Re: ${message.topic}`,
                            )}`}
                            className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 hover:text-slate-800"
                          >
                            <AdminIcon name="external" className="h-3 w-3" />
                            Reply by email
                          </a>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => setPending(message)}
                          className={`ml-auto inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[10px] font-semibold transition active:scale-[.98] ${
                            message.status === "open"
                              ? "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                              : "border-slate-200 text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          <AdminIcon
                            name={message.status === "open" ? "check" : "rotate"}
                            className="h-3.5 w-3.5"
                          />
                          {message.status === "open" ? "Mark resolved" : "Reopen"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon="inbox"
            title="No messages here"
            description="Messages from the public contact form will land in this inbox."
          />
        )}

        {cursor ? (
          <LoadMore
            onClick={loadMore}
            loading={loadingMore}
            label="Load more messages"
          />
        ) : null}
      </Panel>

      <ConfirmDialog
        open={Boolean(pending)}
        tone={pending?.status === "open" ? "blue" : "blue"}
        title={
          pending?.status === "open"
            ? "Mark this message as resolved?"
            : "Reopen this message?"
        }
        description={
          pending?.status === "open"
            ? "This closes the conversation and removes it from your open queue."
            : "The message returns to your open queue for follow-up."
        }
        confirmLabel={pending?.status === "open" ? "Mark resolved" : "Reopen"}
        busy={working}
        onCancel={() => setPending(null)}
        onConfirm={applyStatus}
      >
        {pending ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
            <p className="text-xs font-semibold text-slate-800">{pending.topic}</p>
            <p className="mt-0.5 truncate text-[11px] text-slate-500">
              {pending.name} · {pending.email}
            </p>
          </div>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
