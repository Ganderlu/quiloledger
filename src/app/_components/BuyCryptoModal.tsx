"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CoinLogo } from "./CoinLogo";
import {
  formatMarketPrice,
  type MarketCoin,
  type MarketCurrency,
} from "@/lib/market";
import type { WalletCurrency } from "@/lib/wallet-preferences";

const SUPPORT_WHATSAPP_DISPLAY = "+447918479857";
const SUPPORT_WHATSAPP_URL = "https://wa.me/447918479857";
const SUPPORT_EMAIL = "contactquiloxwallet@gmail.com";

// Hide very long coin names (institutional fund products and the like) so the
// coin list stays clean and the buy/sell actions always fit on one row.
const MAX_COIN_NAME_LENGTH = 26;

type View = "coins" | "trade" | "support";
type TradeMode = "buy" | "sell";
type AmountMode = "fiat" | "crypto";

type IconName =
  | "back"
  | "search"
  | "close"
  | "cart"
  | "sell"
  | "chevron"
  | "swap"
  | "bank"
  | "headset"
  | "chat"
  | "whatsapp"
  | "mail"
  | "external";

function Icon({
  name,
  className = "h-5 w-5",
}: {
  name: IconName;
  className?: string;
}) {
  const props = {
    "aria-hidden": true as const,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
  };

  switch (name) {
    case "back":
      return (
        <svg {...props}>
          <path d="M15 5 8 12l7 7" />
        </svg>
      );
    case "search":
      return (
        <svg {...props}>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.2-3.2" />
        </svg>
      );
    case "close":
      return (
        <svg {...props}>
          <path d="M6 6 18 18M18 6 6 18" />
        </svg>
      );
    case "cart":
      return (
        <svg {...props}>
          <path d="M3 4h2l2.3 11.2a1.8 1.8 0 0 0 1.8 1.4h7.6a1.8 1.8 0 0 0 1.8-1.5L20.5 8H6" />
          <circle cx="9" cy="20" r="1.2" />
          <circle cx="17.5" cy="20" r="1.2" />
        </svg>
      );
    case "sell":
      return (
        <svg {...props}>
          <path d="M12.2 9.5h-4" />
          <circle cx="15.5" cy="7.5" r="3.5" />
          <path d="M15.5 6v3" />
          <path d="M3 16.5 6.8 13l3.4 3.4" />
          <path d="M6.8 13v7" />
          <path d="M9.6 15.5h3.6a1.7 1.7 0 0 1 0 3.4h-2.6" />
        </svg>
      );
    case "chevron":
      return (
        <svg {...props}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      );
    case "swap":
      return (
        <svg {...props}>
          <path d="M4 9a8 8 0 0 1 13.4-3.4" />
          <path d="M18 3v3.2h-3.2" />
          <path d="M20 15a8 8 0 0 1-13.4 3.4" />
          <path d="M6 21v-3.2h3.2" />
        </svg>
      );
    case "bank":
      return (
        <svg {...props}>
          <path d="M3 9.5 12 4l9 5.5" />
          <path d="M4.5 9.5h15" />
          <path d="M6.5 10v6.5M10.2 10v6.5M13.8 10v6.5M17.5 10v6.5" />
          <path d="M4 20h16" />
        </svg>
      );
    case "headset":
      return (
        <svg {...props}>
          <path d="M4 13v-1a8 8 0 0 1 16 0v1" />
          <path d="M4 13.5a2 2 0 0 1 2-2h1v6H6a2 2 0 0 1-2-2Z" />
          <path d="M20 13.5a2 2 0 0 0-2-2h-1v6h1a2 2 0 0 0 2-2Z" />
          <path d="M18 17.5v.5a3 3 0 0 1-3 3h-2" />
        </svg>
      );
    case "chat":
      return (
        <svg {...props}>
          <path d="M20 15a3 3 0 0 1-3 3H8l-4 3V6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v9Z" />
        </svg>
      );
    case "whatsapp":
      return (
        <svg {...props}>
          <path d="M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.2A9 9 0 1 0 12 3Z" />
          <path d="M8.6 8.3c.3-.5.9-.5 1.2 0l.7 1.2c.2.3.1.7-.1.9l-.5.4c.5.9 1.2 1.6 2.1 2.1l.4-.5c.2-.2.6-.3.9-.1l1.2.7c.5.3.5.9 0 1.2-.9.7-2.1.6-3.4-.3-1.3-1-2.4-2.1-3.4-3.4-.9-1.3-1-2.5-.3-3.4Z" />
        </svg>
      );
    case "mail":
      return (
        <svg {...props}>
          <rect x="3" y="5" width="18" height="14" rx="2.5" />
          <path d="m4 7.5 8 5.5 8-5.5" />
        </svg>
      );
    case "external":
      return (
        <svg {...props}>
          <path d="M14 4h6v6" />
          <path d="M20 4 10 14" />
          <path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5" />
        </svg>
      );
    default:
      return null;
  }
}

function marketLocale(currency: MarketCurrency) {
  return currency === "ngn" ? "en-NG" : currency === "eur" ? "en-IE" : "en-US";
}

function formatFiatCompact(value: number, currency: MarketCurrency) {
  if (!Number.isFinite(value)) value = 0;
  return new Intl.NumberFormat(marketLocale(currency), {
    style: "currency",
    currency: currency.toUpperCase(),
    maximumFractionDigits: 0,
  }).format(value);
}

function formatCrypto(value: number) {
  if (!Number.isFinite(value)) return "0";
  return new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 8,
  }).format(value);
}

function formatCryptoInput(value: number) {
  if (!Number.isFinite(value) || value <= 0) return "";
  return String(Number(value.toFixed(8)));
}

function toNumber(value: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function BuyCryptoModal({
  open,
  onClose,
  currency,
  coins,
  initialAssetSymbol,
}: {
  open: boolean;
  onClose: () => void;
  currency: WalletCurrency;
  coins: MarketCoin[];
  initialAssetSymbol?: string;
}) {
  const [view, setView] = useState<View>("coins");
  const [mode, setMode] = useState<TradeMode>("buy");
  const [amountMode, setAmountMode] = useState<AmountMode>("fiat");
  const [search, setSearch] = useState("");
  const [selectedCoinId, setSelectedCoinId] = useState("");
  const [fiatAmount, setFiatAmount] = useState("");
  const [cryptoAmount, setCryptoAmount] = useState("");
  const [coinListOpen, setCoinListOpen] = useState(false);

  const marketCurrency = currency.toLowerCase() as MarketCurrency;

  const selectedCoin = useMemo(
    () => coins.find((coin) => coin.id === selectedCoinId) ?? coins[0],
    [coins, selectedCoinId],
  );
  const price = selectedCoin?.current_price ?? null;
  const symbol = selectedCoin?.symbol?.toUpperCase() ?? "";

  const filteredCoins = useMemo(() => {
    const term = search.trim().toLowerCase();
    const visible = coins.filter(
      (coin) => coin.name.length <= MAX_COIN_NAME_LENGTH,
    );
    if (!term) return visible;
    return visible.filter(
      (coin) =>
        coin.name.toLowerCase().includes(term) ||
        coin.symbol.toLowerCase().includes(term),
    );
  }, [coins, search]);

  const closeModal = useCallback(() => onClose(), [onClose]);

  // Reset the flow every time the modal is opened.
  useEffect(() => {
    if (!open) return;
    const requested = initialAssetSymbol?.trim().toLowerCase();
    const match = requested
      ? coins.find((coin) => coin.symbol.toLowerCase() === requested)
      : undefined;
    setView("coins");
    setMode("buy");
    setAmountMode("fiat");
    setSearch("");
    setCoinListOpen(false);
    setFiatAmount("");
    setCryptoAmount("");
    setSelectedCoinId(match?.id ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialAssetSymbol]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (coinListOpen) {
        setCoinListOpen(false);
      } else if (view === "support") {
        setView("trade");
      } else if (view === "trade") {
        setView("coins");
      } else {
        closeModal();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [closeModal, coinListOpen, open, view]);

  function recomputeCounterpartMode(nextCoin: MarketCoin | undefined) {
    const nextPrice = nextCoin?.current_price ?? null;
    if (!nextPrice) return;
    if (amountMode === "fiat") {
      setCryptoAmount(formatCryptoInput(toNumber(fiatAmount) / nextPrice));
    } else {
      setFiatAmount(
        String(Number((toNumber(cryptoAmount) * nextPrice).toFixed(2))),
      );
    }
  }

  function selectCoin(coin: MarketCoin) {
    setSelectedCoinId(coin.id);
    setCoinListOpen(false);
    recomputeCounterpartMode(coin);
  }

  function openTrade(coin: MarketCoin, nextMode: TradeMode) {
    setSelectedCoinId(coin.id);
    setMode(nextMode);
    setAmountMode("fiat");
    setFiatAmount("");
    setCryptoAmount("");
    setView("trade");
  }

  function handleFiatChange(value: string) {
    setFiatAmount(value);
    setCryptoAmount(price ? formatCryptoInput(toNumber(value) / price) : "");
  }

  function handleCryptoChange(value: string) {
    setCryptoAmount(value);
    setFiatAmount(
      price ? String(Number((toNumber(value) * price).toFixed(2))) : "",
    );
  }

  function toggleAmountMode() {
    setAmountMode((current) => (current === "fiat" ? "crypto" : "fiat"));
  }

  if (!open) return null;

  const fiatValue = toNumber(fiatAmount);
  const cryptoValue = toNumber(cryptoAmount);
  const buyLabel =
    mode === "buy" ? "Buy with Bank Transfer" : "Sell with Bank Transfer";
  const supportAmountLabel = formatFiatCompact(fiatValue, marketCurrency);

  const title = view === "support" ? "CUSTOMER SUPPORT" : "SELECT COIN";

  return (
    <div
      className="fixed inset-0 z-[80] flex items-stretch justify-center bg-[#07131a]/55 backdrop-blur-sm sm:items-center sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeModal();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Buy crypto"
        className="flex h-full w-full flex-col overflow-hidden border border-white/60 bg-white shadow-2xl sm:h-auto sm:max-h-[92dvh] sm:max-w-3xl sm:rounded-[26px] dark:border-[#262626] dark:bg-black"
      >
        {view === "trade" ? (
          <div className="relative flex shrink-0 items-start justify-between gap-3 px-4 pb-2 pt-3 sm:px-6 sm:pt-5">
            <div className="inline-flex rounded-full bg-[#f1f2f4] p-1 dark:bg-[#171717]">
              {(["buy", "sell"] as TradeMode[]).map((option) => {
                const active = mode === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setMode(option)}
                    aria-pressed={active}
                    className={`min-w-[64px] rounded-full px-5 py-2 text-sm font-semibold capitalize transition ${
                      active
                        ? "bg-[#22a06b] text-white shadow-sm"
                        : "text-[#7a838d] hover:text-[#4a535c] dark:text-[#9aa4ad]"
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>

            <div className="relative flex flex-col items-end gap-2">
              <button
                type="button"
                onClick={() => setCoinListOpen((current) => !current)}
                aria-expanded={coinListOpen}
                className="inline-flex items-center gap-2 rounded-xl border border-[#e6e9ec] bg-white px-3 py-2 text-sm font-bold text-[#1c2430] shadow-sm transition hover:bg-[#f7f8fa] dark:border-[#2a2a2a] dark:bg-[#0d0d0d] dark:text-white"
              >
                {selectedCoin ? (
                  <CoinLogo
                    src={selectedCoin.image}
                    name={selectedCoin.name}
                    symbol={selectedCoin.symbol}
                    size={22}
                  />
                ) : null}
                <span>{symbol || "—"}</span>
                <Icon name="chevron" className="h-4 w-4 text-[#8a93a0]" />
              </button>

              <span className="flex h-9 w-[120px] items-center gap-1.5 rounded-full border border-[#e6e9ec] bg-[#f7f8f9] px-3 text-right dark:border-[#2a2a2a] dark:bg-[#101010]">
                <span className="min-w-0 flex-1 truncate text-right text-sm font-semibold tabular-nums text-[#4a545d] dark:text-[#d5dce1]">
                  {amountMode === "fiat"
                    ? formatCrypto(cryptoValue)
                    : formatCrypto(fiatValue)}
                </span>
                {amountMode === "fiat" && selectedCoin ? (
                  <CoinLogo
                    src={selectedCoin.image}
                    name={selectedCoin.name}
                    symbol={selectedCoin.symbol}
                    size={18}
                  />
                ) : (
                  <span className="text-[11px] font-bold text-[#8a93a0]">
                    {marketCurrency.toUpperCase()}
                  </span>
                )}
              </span>

              {coinListOpen ? (
                <>
                  <button
                    type="button"
                    aria-label="Close coin list"
                    onClick={() => setCoinListOpen(false)}
                    className="fixed inset-0 z-[1] cursor-default"
                  />
                  <div className="absolute right-0 top-[46px] z-[2] max-h-72 w-64 overflow-y-auto rounded-2xl border border-[#e8ebee] bg-white p-1.5 shadow-2xl dark:border-[#2a2a2a] dark:bg-[#0d0d0d]">
                    {coins.map((coin) => (
                      <button
                        key={coin.id}
                        type="button"
                        onClick={() => selectCoin(coin)}
                        className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-[#f4f6f7] dark:hover:bg-[#181818] ${
                          coin.id === selectedCoin?.id
                            ? "bg-[#eef4f0] dark:bg-[#15251c]"
                            : ""
                        }`}
                      >
                        <CoinLogo
                          src={coin.image}
                          name={coin.name}
                          symbol={coin.symbol}
                          size={26}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-semibold text-[#1c2430] dark:text-white">
                            {coin.name}
                          </span>
                          <span className="block text-[10px] font-medium uppercase tracking-wide text-[#94999f]">
                            {coin.symbol}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="grid shrink-0 grid-cols-[40px_1fr_40px] items-center px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6 sm:py-3">
            <button
              type="button"
              aria-label={view === "support" ? "Back to amount" : "Close"}
              onClick={() =>
                view === "support" ? setView("trade") : closeModal()
              }
              className="grid h-9 w-9 place-items-center rounded-full text-[#4a545d] transition hover:bg-[#f1f4f5] active:scale-95 dark:text-[#d0d8dc] dark:hover:bg-[#1a1a1a]"
            >
              <Icon name="back" className="h-5 w-5" />
            </button>
            <h2 className="text-center text-lg font-semibold uppercase tracking-[.2em] text-[#1c2430] dark:text-white">
              {title}
            </h2>
            <span aria-hidden />
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto">
          {view === "coins" ? (
            <div className="px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-1 sm:px-6">
              <div className="flex h-12 items-center gap-3 rounded-2xl border border-[#eceef1] bg-[#f7f8f9] px-4 dark:border-[#232323] dark:bg-[#101010]">
                <Icon name="search" className="h-5 w-5 text-[#8a93a0]" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search a coin"
                  aria-label="Search a coin"
                  className="min-w-0 flex-1 bg-transparent text-sm text-[#1c2430] outline-none placeholder:text-[#9aa4ad] dark:text-white"
                />
                {search ? (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearch("")}
                    className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-[#7a838d] transition hover:bg-[#e7ecee] active:scale-90 dark:text-[#aab2b9] dark:hover:bg-[#1e1e1e]"
                  >
                    <Icon name="close" className="h-4 w-4" />
                  </button>
                ) : null}
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {filteredCoins.map((coin) => {
                  const change = coin.price_change_percentage_24h;
                  const positive = (change ?? 0) >= 0;
                  return (
                    <div
                      key={coin.id}
                      className="flex items-center gap-3 rounded-2xl border border-[#eceef1] bg-white px-3 py-3 shadow-[0_1px_2px_rgba(16,24,40,.04)] transition hover:border-[#dde3e7] dark:border-[#232323] dark:bg-[#0c0c0c] dark:hover:border-[#333]"
                    >
                      <CoinLogo
                        src={coin.image}
                        name={coin.name}
                        symbol={coin.symbol}
                        size={42}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] font-bold leading-5 text-[#1c2430] dark:text-white">
                          {coin.name}
                        </p>
                        <p className="mt-1 flex items-center gap-1.5 text-[12px] leading-4">
                          <span className="font-medium tabular-nums text-[#6b7680] dark:text-[#9aa4ad]">
                            {formatMarketPrice(
                              coin.current_price,
                              marketCurrency,
                            )}
                          </span>
                          {change == null ? null : (
                            <span
                              className={`font-semibold tabular-nums ${
                                positive ? "text-[#1fae5f]" : "text-[#e35a60]"
                              }`}
                            >
                              {positive ? "+" : ""}
                              {change.toFixed(2)}%
                            </span>
                          )}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          aria-label={`Buy ${coin.name}`}
                          onClick={() => openTrade(coin, "buy")}
                          className="grid h-10 w-10 place-items-center rounded-xl bg-[#22a06b] text-white shadow-sm transition hover:bg-[#1d8f5e] active:scale-95"
                        >
                          <Icon name="cart" className="h-5 w-5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Sell ${coin.name}`}
                          onClick={() => openTrade(coin, "sell")}
                          className="grid h-10 w-10 place-items-center rounded-xl bg-[#ef5350] text-white shadow-sm transition hover:bg-[#e04743] active:scale-95"
                        >
                          <Icon name="sell" className="h-5 w-5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {!filteredCoins.length ? (
                <p className="mt-6 rounded-2xl bg-[#f7f8f9] px-4 py-8 text-center text-sm text-[#7f8a91] dark:bg-[#101010]">
                  No coins match your search.
                </p>
              ) : null}
            </div>
          ) : null}

          {view === "trade" ? (
            <div className="flex min-h-[520px] flex-col px-4 pb-6 pt-2 sm:px-6">
              <div className="flex flex-1 flex-col items-center justify-center py-8">
                <div className="flex items-end justify-center gap-1.5">
                  <input
                    value={amountMode === "fiat" ? fiatAmount : cryptoAmount}
                    onChange={(event) =>
                      amountMode === "fiat"
                        ? handleFiatChange(event.target.value)
                        : handleCryptoChange(event.target.value)
                    }
                    inputMode="decimal"
                    aria-label={
                      amountMode === "fiat"
                        ? `Amount in ${marketCurrency.toUpperCase()}`
                        : `Amount in ${symbol}`
                    }
                    placeholder="0"
                    size={Math.max(
                      (amountMode === "fiat" ? fiatAmount : cryptoAmount)
                        .length || 1,
                      1,
                    )}
                    className="min-w-[1ch] max-w-[16rem] bg-transparent text-center text-5xl font-bold tabular-nums text-[#1c2430] outline-none placeholder:text-[#c4c9cf] dark:text-white dark:placeholder:text-[#3a3a3a]"
                  />
                  <span className="pb-2 text-lg font-semibold text-[#8a93a0]">
                    {amountMode === "fiat"
                      ? marketCurrency.toUpperCase()
                      : symbol}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={toggleAmountMode}
                  className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#e6e9ec] bg-[#f2f3f5] px-4 py-2 text-xs font-semibold text-[#4a545d] transition hover:bg-[#ebedef] active:scale-95 dark:border-[#2a2a2a] dark:bg-[#161616] dark:text-[#d5dce1]"
                >
                  {amountMode === "fiat" ? "By Amount" : "By Coin"}
                  <Icon name="swap" className="h-3.5 w-3.5" />
                </button>

                <p className="mt-4 text-sm font-medium tabular-nums text-[#6b7680] dark:text-[#9aa4ad]">
                  ={" "}
                  {amountMode === "fiat"
                    ? `${formatCrypto(cryptoValue)} ${symbol}`
                    : `${formatMarketPrice(fiatValue, marketCurrency)}`}
                </p>
              </div>

              <div className="mx-auto w-full max-w-md">
                <div className="overflow-hidden rounded-2xl border border-[#e8ebee] bg-white shadow-[0_10px_30px_rgba(16,24,40,.08)] dark:border-[#2a2a2a] dark:bg-[#0c0c0c]">
                  <div className="flex items-center gap-3 p-4">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#eaf3fb] text-[#1778c4] dark:bg-[#12222e]">
                      <Icon name="bank" className="h-6 w-6" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1c2430] dark:text-white">
                        Pay with Bank Transfer
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-[#1fae5f]">
                        Instant Bank Deposit &amp; Live Admin Support
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setView("support")}
                    className={`flex h-12 w-full items-center justify-center gap-2 text-sm font-semibold text-white transition active:scale-[.99] ${
                      mode === "buy"
                        ? "bg-gradient-to-r from-[#0b4f3f] via-[#12805a] to-[#22a06b] hover:from-[#0a4436] hover:to-[#1d8f5e]"
                        : "bg-gradient-to-r from-[#7c1d1d] via-[#c03636] to-[#ef5350] hover:from-[#6d1919] hover:to-[#e04743]"
                    }`}
                  >
                    {buyLabel}
                    <Icon name="bank" className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {view === "support" ? (
            <div className="mx-auto w-full max-w-xl space-y-3 px-4 pb-8 pt-1 sm:px-6">
              <div className="rounded-2xl bg-[#10233f] p-4 sm:p-5">
                <div className="flex items-center gap-2.5">
                  <span className="text-[#38bdf8]">
                    <Icon name="bank" className="h-6 w-6" />
                  </span>
                  <p className="text-sm font-bold text-white sm:text-base">
                    {mode === "buy"
                      ? "Bank Payment Transfer"
                      : "Sell Payout Transfer"}{" "}
                    <span className="font-semibold text-[#cbd5e1]">
                      ({supportAmountLabel} {symbol})
                    </span>
                  </p>
                </div>
                <p className="mt-2.5 text-xs leading-5 text-[#9fb0c7]">
                  Select any contact channel below to chat directly with
                  support/admin to receive bank transfer details and complete
                  your {mode === "buy" ? "deposit" : "payout"}.
                </p>
              </div>

              <button
                type="button"
                onClick={() => window.Tawk_API?.maximize?.()}
                className="flex w-full items-center gap-4 rounded-2xl bg-[#1266ad] p-4 text-left text-white transition hover:bg-[#0f5b9b] active:scale-[.99]"
              >
                <span className="shrink-0">
                  <Icon name="headset" className="h-9 w-9" />
                </span>
                <span className="min-w-0 flex-1 border-l border-white/25 pl-4">
                  <span className="block text-[11px] font-medium text-white/80">
                    Live Support
                  </span>
                  <span className="mt-0.5 block text-sm font-semibold leading-5">
                    Chat with a customer support assistant on our website.
                  </span>
                </span>
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/50">
                  <Icon name="chat" className="h-4 w-4" />
                </span>
              </button>

              <a
                href={SUPPORT_WHATSAPP_URL}
                target="_blank"
                rel="noreferrer"
                className="flex w-full items-center gap-4 rounded-2xl bg-[#0f6b4f] p-4 text-left text-white transition hover:bg-[#0d5e45] active:scale-[.99]"
              >
                <span className="shrink-0">
                  <Icon name="whatsapp" className="h-9 w-9" />
                </span>
                <span className="min-w-0 flex-1 border-l border-white/25 pl-4">
                  <span className="block text-[11px] font-medium text-white/80">
                    Whatsapp Support
                  </span>
                  <span className="mt-0.5 block text-sm font-semibold leading-5">
                    {SUPPORT_WHATSAPP_DISPLAY}
                  </span>
                </span>
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/50">
                  <Icon name="external" className="h-4 w-4" />
                </span>
              </a>

              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="flex w-full items-center gap-4 rounded-2xl bg-[#e05a2b] p-4 text-left text-white transition hover:bg-[#cf4f22] active:scale-[.99]"
              >
                <span className="shrink-0">
                  <Icon name="mail" className="h-9 w-9" />
                </span>
                <span className="min-w-0 flex-1 border-l border-white/25 pl-4">
                  <span className="block text-[11px] font-medium text-white/80">
                    E-mail
                  </span>
                  <span className="mt-0.5 block text-sm font-semibold leading-5">
                    {SUPPORT_EMAIL}
                  </span>
                </span>
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/50">
                  <Icon name="external" className="h-4 w-4" />
                </span>
              </a>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
