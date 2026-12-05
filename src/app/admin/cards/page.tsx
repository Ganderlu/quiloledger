"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AdminIcon from "../_components/AdminIcon";
import {
  ConfirmDialog,
  EmptyState,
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
  formatDate,
  initials,
  toErrorMessage,
  useAdminRefresh,
} from "../_lib/admin-client";

interface AdminCard {
  uid: string;
  cardholderName: string;
  email: string;
  last4: string;
  expiry: string;
  brand: string;
  currency: string;
  frozen: boolean;
  createdAt: string | null;
}

interface CardsResponse {
  cards: AdminCard[];
  nextCursor: string | null;
}

type CardAction = "freeze" | "unfreeze" | "regenerate" | "delete";

export default function AdminCardsPage() {
  const [cards, setCards] = useState<AdminCard[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [current, setCurrent] = useState<{ card: AdminCard; action: CardAction } | null>(
    null,
  );
  const [working, setWorking] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await adminRequest<CardsResponse>("/api/admin/cards");
      setCards(result.cards);
      setCursor(result.nextCursor);
    } catch (caught) {
      setError(toErrorMessage(caught, "We couldn’t load virtual cards."));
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
      const result = await adminRequest<CardsResponse>(
        `/api/admin/cards?cursor=${encodeURIComponent(cursor)}`,
      );
      setCards((currentCards) => [...currentCards, ...result.cards]);
      setCursor(result.nextCursor);
    } catch (caught) {
      setError(toErrorMessage(caught, "We couldn’t load more cards."));
    } finally {
      setLoadingMore(false);
    }
  }, [cursor]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return cards;
    return cards.filter(
      (card) =>
        card.cardholderName.toLowerCase().includes(query) ||
        card.email.toLowerCase().includes(query) ||
        card.last4.includes(query),
    );
  }, [cards, search]);

  const frozenCount = cards.filter((card) => card.frozen).length;

  async function runAction() {
    if (!current) return;
    const { card, action } = current;
    setWorking(true);
    try {
      if (action === "delete") {
        await adminRequest(`/api/admin/cards?uid=${encodeURIComponent(card.uid)}`, {
          method: "DELETE",
        });
        setCards((list) => list.filter((item) => item.uid !== card.uid));
        setNotice(`Virtual card ending ${card.last4} was deleted.`);
      } else {
        const result = await adminRequest<{
          last4: string;
          expiry: string;
          frozen: boolean;
        }>("/api/admin/cards", {
          method: "PATCH",
          body: JSON.stringify({ uid: card.uid, action }),
        });
        setCards((list) =>
          list.map((item) =>
            item.uid === card.uid
              ? {
                  ...item,
                  last4: result.last4,
                  expiry: result.expiry,
                  frozen: result.frozen,
                }
              : item,
          ),
        );
        setNotice(
          action === "regenerate"
            ? `A new card was issued for ${card.cardholderName}.`
            : action === "freeze"
              ? `${card.cardholderName}’s card has been frozen.`
              : `${card.cardholderName}’s card is active again.`,
        );
      }
      setCurrent(null);
    } catch (caught) {
      setError(toErrorMessage(caught, "We couldn’t update this card."));
    } finally {
      setWorking(false);
    }
  }

  const dialogCopy = (() => {
    if (!current) return null;
    switch (current.action) {
      case "freeze":
        return {
          tone: "blue" as const,
          title: "Freeze this card?",
          description: "The member will not be able to spend until the card is unfrozen.",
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
            "A brand new card number, expiry and CVV will be generated. The old card details stop working.",
          confirmLabel: "Regenerate card",
        };
      default:
        return {
          tone: "rose" as const,
          title: "Delete this virtual card?",
          description:
            "This permanently removes the card. The member can request a new one afterwards.",
          confirmLabel: "Delete card",
        };
    }
  })();

  return (
    <div className="space-y-6">
      {error ? (
        <Notice tone="error" title="Cards unavailable" onClose={() => setError("")}>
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
          label="Issued cards"
          value={String(cards.length)}
          hint="Loaded on this page"
          icon="card"
          tone="emerald"
        />
        <StatCard
          label="Frozen cards"
          value={String(frozenCount)}
          hint="Temporarily blocked"
          icon="snowflake"
          tone="rose"
        />
        <StatCard
          label="Active cards"
          value={String(cards.length - frozenCount)}
          hint="Ready for spending"
          icon="check"
          tone="blue"
        />
      </div>

      <Panel>
        <PanelHeader
          title="Virtual card management"
          description="Freeze, regenerate or remove cards issued to members."
          action={
            <span className="text-[11px] font-medium text-slate-400">
              {filtered.length} shown
            </span>
          }
        />
        <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search by cardholder, email or last 4 digits"
            className="sm:max-w-md"
          />
        </div>

        {loading ? (
          <LoadingState label="Loading virtual cards…" />
        ) : filtered.length ? (
          <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6 xl:grid-cols-3">
            {filtered.map((card) => (
              <div
                key={card.uid}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
              >
                <div
                  className={`relative p-5 text-white ${
                    card.frozen
                      ? "bg-gradient-to-br from-slate-500 to-slate-700"
                      : "bg-gradient-to-br from-[#0f2b46] to-[#075b9d]"
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <span className="text-[10px] font-semibold uppercase tracking-[.2em] text-white/70">
                      {card.brand}
                    </span>
                    <span className="grid h-6 w-9 place-items-center rounded bg-white/20">
                      <span className="h-3 w-5 rounded-sm border border-white/50" />
                    </span>
                  </div>
                  <p className="mt-7 font-mono text-base tracking-[.25em] text-white">
                    •••• •••• •••• {card.last4}
                  </p>
                  <div className="mt-5 flex items-end justify-between text-[10px] text-white/80">
                    <span className="max-w-[60%] truncate uppercase">
                      {card.cardholderName}
                    </span>
                    <span>{card.expiry}</span>
                  </div>
                  {card.frozen ? (
                    <span className="absolute right-4 top-1/2 inline-flex -translate-y-1/2 items-center gap-1 rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-semibold">
                      <AdminIcon name="snowflake" className="h-3 w-3" />
                      Frozen
                    </span>
                  ) : null}
                </div>

                <div className="space-y-3 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`/admin/users/${card.uid}`}
                      className="flex min-w-0 items-center gap-2"
                    >
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#edf4f8] text-[10px] font-bold text-[#075b9d]">
                        {initials(card.cardholderName)}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-semibold text-slate-800">
                          {card.cardholderName}
                        </span>
                        <span className="block truncate text-[10px] text-slate-400">
                          {card.email || "No email"}
                        </span>
                      </span>
                    </Link>
                    <StatusPill
                      label={card.frozen ? "frozen" : "active"}
                      tone={card.frozen ? "rose" : "emerald"}
                    />
                  </div>
                  <p className="text-[10px] text-slate-400">
                    Issued {formatDate(card.createdAt)} · {card.currency}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        setCurrent({
                          card,
                          action: card.frozen ? "unfreeze" : "freeze",
                        })
                      }
                      className={`inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border px-2 text-[11px] font-semibold transition active:scale-[.98] ${
                        card.frozen
                          ? "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                          : "border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <AdminIcon
                        name={card.frozen ? "check" : "snowflake"}
                        className="h-3.5 w-3.5"
                      />
                      {card.frozen ? "Unfreeze" : "Freeze"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCurrent({ card, action: "regenerate" })}
                      className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-2 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50 active:scale-[.98]"
                    >
                      <AdminIcon name="rotate" className="h-3.5 w-3.5" />
                      Regenerate
                    </button>
                    <button
                      type="button"
                      onClick={() => setCurrent({ card, action: "delete" })}
                      aria-label="Delete card"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-rose-200 text-rose-600 transition hover:bg-rose-50 active:scale-[.98]"
                    >
                      <AdminIcon name="trash" className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon="card"
            title="No virtual cards yet"
            description="Cards requested by members will appear here for management."
          />
        )}

        {cursor ? (
          <LoadMore onClick={loadMore} loading={loadingMore} label="Load more cards" />
        ) : null}
      </Panel>

      <ConfirmDialog
        open={Boolean(current)}
        tone={dialogCopy?.tone ?? "blue"}
        title={dialogCopy?.title ?? ""}
        description={dialogCopy?.description}
        confirmLabel={dialogCopy?.confirmLabel}
        busy={working}
        onCancel={() => setCurrent(null)}
        onConfirm={runAction}
      >
        {current ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
            <p className="text-xs font-semibold text-slate-800">
              {current.card.cardholderName}
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-slate-500">
              •••• {current.card.last4} · exp {current.card.expiry}
            </p>
          </div>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
