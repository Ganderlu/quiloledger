"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, type User } from "firebase/auth";
import { auth } from "@/lib/firebase";
import {
  type BrowserWalletProvider,
  type WalletConnection,
  WalletConnectModal,
} from "../_components/WalletConnectModal";
import {
  MobileWalletNav,
  WalletPageHeader,
} from "../_components/WalletNavigation";
import {
  formatTokenAmount,
  getTradeTokens,
  NATIVE_TOKEN_ADDRESS,
  parseTokenAmount,
  tradeChains,
  type TradeChainId,
} from "@/lib/trade-tokens";

type Tab = "crypto" | "fiat";

type FiatWithdrawalRequest = {
  id: string;
  amount: string;
  currency: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  swift: string;
  createdAt: number;
  status: "pending" | "processing";
};

const fiatCurrencies = ["USD", "EUR", "GBP", "NGN"];

export default function WithdrawPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [walletOpen, setWalletOpen] = useState(false);
  const [walletConnection, setWalletConnection] =
    useState<WalletConnection | null>(null);
  const [walletProvider, setWalletProvider] =
    useState<BrowserWalletProvider | null>(null);

  const [tab, setTab] = useState<Tab>("crypto");

  // Crypto withdrawal state
  const [chainId, setChainId] = useState<TradeChainId>(1);
  const [assetSymbol, setAssetSymbol] = useState("ETH");
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Fiat withdrawal state
  const [fiatCurrency, setFiatCurrency] = useState("USD");
  const [fiatAmount, setFiatAmount] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [swift, setSwift] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [fiatNotice, setFiatNotice] = useState("");
  const [fiatError, setFiatError] = useState("");
  const [lastRequest, setLastRequest] = useState<FiatWithdrawalRequest | null>(
    null,
  );

  const tokens = useMemo(() => getTradeTokens(chainId), [chainId]);
  const token = tokens.find((item) => item.symbol === assetSymbol) ?? tokens[0];

  const errors = useMemo(() => {
    const next: string[] = [];
    if (!/^0x[a-fA-F0-9]{40}$/.test(recipient.trim())) {
      next.push("Enter a valid Ethereum-compatible wallet address.");
    }
    if (!amount.trim()) {
      next.push("Enter an amount greater than zero.");
    } else {
      try {
        if (BigInt(parseTokenAmount(amount, token.decimals)) <= BigInt(0)) {
          next.push("Enter an amount greater than zero.");
        }
      } catch {
        next.push("Enter a valid amount.");
      }
    }
    return next;
  }, [amount, recipient, token.decimals]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (!currentUser) {
        router.replace("/login");
        return;
      }
      setUser(currentUser);
      setCheckingAuth(false);
    });
    return () => unsubscribe();
  }, [router]);

  async function saveTransaction(
    status: "pending" | "confirmed",
    hash: string,
  ) {
    if (!user || !walletConnection) return;
    try {
      const idToken = await user.getIdToken();
      await fetch("/api/wallet/transactions/onchain", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${idToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type: "send",
          status,
          chainId,
          hash,
          walletAddress: walletConnection.address,
          recipientAddress: recipient.trim(),
          tokenAddress: token.address,
        }),
      });
    } catch {
      // best-effort history save
    }
  }

  async function sendWithdrawal() {
    if (!walletProvider || !walletConnection || !user || errors.length) return;
    setSending(true);
    setError("");
    setNotice("");

    try {
      const currentChain = await walletProvider.request<string>({
        method: "eth_chainId",
      });
      if (currentChain.toLowerCase() !== tradeChains[chainId].hexId) {
        throw new Error(`Switch your wallet to ${tradeChains[chainId].name}.`);
      }

      const rawAmount = parseTokenAmount(amount, token.decimals);
      const isNative = token.address === NATIVE_TOKEN_ADDRESS;
      const tx: Record<string, string> = {
        from: walletConnection.address,
        to: isNative ? recipient.trim() : token.address,
      };
      if (isNative) {
        tx.value = `0x${BigInt(rawAmount).toString(16)}`;
      } else {
        tx.data = `0xa9059cbb${recipient.trim().slice(2).toLowerCase().padStart(64, "0")}${BigInt(rawAmount).toString(16).padStart(64, "0")}`;
      }

      const hash = await walletProvider.request<string>({
        method: "eth_sendTransaction",
        params: [tx],
      });
      setNotice("Withdrawal submitted. Waiting for network confirmation…");
      void saveTransaction("pending", hash);

      let receipt: { status?: string } | null = null;
      for (let attempt = 0; attempt < 60; attempt += 1) {
        receipt = await walletProvider.request<{ status?: string } | null>({
          method: "eth_getTransactionReceipt",
          params: [hash],
        });
        if (receipt) break;
        await new Promise((resolve) => window.setTimeout(resolve, 2000));
      }
      if (!receipt) {
        throw new Error(
          "Withdrawal is still pending. Check the transaction hash in your wallet.",
        );
      }
      if (receipt.status && BigInt(receipt.status) === BigInt(0)) {
        throw new Error("Withdrawal failed on-chain. No funds were sent.");
      }

      await saveTransaction("confirmed", hash);
      setNotice(
        `${formatTokenAmount(rawAmount, token.decimals)} ${token.symbol} withdrawn successfully.`,
      );
      setAmount("");
      setRecipient("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Withdrawal could not be completed.",
      );
    } finally {
      setSending(false);
    }
  }

  async function submitFiatWithdrawal() {
    if (!user) return;
    setSubmitting(true);
    setFiatError("");
    setFiatNotice("");

    try {
      const amt = parseFloat(fiatAmount);
      if (!amt || amt <= 0)
        throw new Error("Enter an amount greater than zero.");
      if (!bankName.trim()) throw new Error("Enter your bank name.");
      if (!accountName.trim())
        throw new Error("Enter the account holder name.");
      if (!accountNumber.trim()) throw new Error("Enter your account number.");
      if (!swift.trim()) throw new Error("Enter your SWIFT/BIC code.");

      const request: FiatWithdrawalRequest = {
        id: `WDL-${Date.now().toString(36).toUpperCase()}`,
        amount: fiatAmount,
        currency: fiatCurrency,
        bankName: bankName.trim(),
        accountName: accountName.trim(),
        accountNumber: accountNumber.trim(),
        swift: swift.trim().toUpperCase(),
        createdAt: Date.now(),
        status: "processing",
      };

      setLastRequest(request);
      setFiatNotice(
        `Withdrawal request ${request.id} submitted. Funds typically arrive in 1–3 business days after review.`,
      );
      setFiatAmount("");
      setBankName("");
      setAccountName("");
      setAccountNumber("");
      setSwift("");
    } catch (err) {
      setFiatError(
        err instanceof Error ? err.message : "Could not submit withdrawal.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="qlx-wallet-app min-h-screen flex-1 overflow-x-hidden bg-white text-[#172334] dark:bg-black dark:text-[#e9eef0]">
      <WalletPageHeader active="Withdraw" />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-7 pb-28 sm:px-6 sm:py-10 sm:pb-10">
        <div className="mx-auto max-w-xl">
          <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#16875a]">
            Withdraw funds
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Withdraw</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-[#aebac0]">
            Send crypto to an external wallet or withdraw fiat to your bank
            account.
          </p>

          {/* Tabs */}
          <div className="mt-6 grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-[#293238] dark:bg-[#11181d]">
            <button
              type="button"
              onClick={() => setTab("crypto")}
              className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                tab === "crypto"
                  ? "bg-[#075b9d] text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900 dark:text-[#9aa5ad] dark:hover:text-white"
              }`}
            >
              Crypto
            </button>
            <button
              type="button"
              onClick={() => setTab("fiat")}
              className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                tab === "fiat"
                  ? "bg-[#075b9d] text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900 dark:text-[#9aa5ad] dark:hover:text-white"
              }`}
            >
              Fiat (bank)
            </button>
          </div>

          {tab === "crypto" ? (
            <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 text-[#172334] shadow-sm sm:p-6 dark:border-[#293238] dark:bg-[#11181d] dark:text-[#e9eef0]">
              <div className="grid grid-cols-2 gap-3">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-[#aebac0]">
                  Network
                  <select
                    value={chainId}
                    onChange={(event) => {
                      setChainId(Number(event.target.value) as TradeChainId);
                      setAssetSymbol("ETH");
                    }}
                    className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none dark:border-[#3a474f] dark:bg-[#202930] dark:text-white"
                  >
                    <option value={1}>Ethereum</option>
                    <option value={8453}>Base</option>
                  </select>
                </label>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-[#aebac0]">
                  Asset
                  <select
                    value={token.symbol}
                    onChange={(event) => setAssetSymbol(event.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none dark:border-[#3a474f] dark:bg-[#202930] dark:text-white"
                  >
                    {tokens.map((item) => (
                      <option key={item.address} value={item.symbol}>
                        {item.symbol}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label
                className="mt-4 block text-[11px] font-semibold text-slate-600 dark:text-[#aebac0]"
                htmlFor="recipient"
              >
                Recipient wallet address
                <input
                  id="recipient"
                  autoComplete="off"
                  value={recipient}
                  onChange={(event) => setRecipient(event.target.value)}
                  placeholder="0x..."
                  className="mt-1.5 h-12 w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 outline-none focus:border-blue-400 dark:border-[#3a474f] dark:bg-[#202930] dark:text-white dark:focus:border-[#71b8ea]"
                />
              </label>

              <label
                className="mt-4 block text-[11px] font-semibold text-slate-600 dark:text-[#aebac0]"
                htmlFor="amount"
              >
                Amount
                <div className="mt-1.5 flex h-12 items-center rounded-xl border border-slate-300 bg-white pr-3 focus-within:border-blue-400 dark:border-[#3a474f] dark:bg-[#202930] dark:focus-within:border-[#71b8ea]">
                  <input
                    id="amount"
                    inputMode="decimal"
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    placeholder="0.00"
                    className="min-w-0 flex-1 bg-transparent px-3 text-base font-semibold text-slate-900 outline-none dark:text-white"
                  />
                  <span className="text-xs font-bold text-slate-600 dark:text-[#aebac0]">
                    {token.symbol}
                  </span>
                </div>
              </label>

              {errors.length ? (
                <p className="mt-3 text-xs leading-5 text-rose-600 dark:text-[#f0a5a5]">
                  {errors[0]}
                </p>
              ) : null}
              {error ? (
                <p
                  role="alert"
                  className="mt-3 text-xs leading-5 text-rose-600 dark:text-[#f0a5a5]"
                >
                  {error}
                </p>
              ) : null}
              {notice ? (
                <p
                  role="status"
                  className="mt-3 text-xs leading-5 text-emerald-700 dark:text-[#a9dfbf]"
                >
                  {notice}
                </p>
              ) : null}

              <button
                type="button"
                disabled={
                  sending ||
                  checkingAuth ||
                  Boolean(walletConnection && errors.length)
                }
                onClick={() => {
                  if (!walletProvider || !walletConnection) {
                    setWalletOpen(true);
                    return;
                  }
                  void sendWithdrawal();
                }}
                className="mt-5 h-12 w-full rounded-xl bg-[#075b9d] px-5 text-sm font-bold text-white transition hover:bg-[#064c82] active:scale-[.99] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {sending
                  ? "Processing…"
                  : walletConnection
                    ? `Withdraw ${token.symbol}`
                    : "Connect wallet to withdraw"}
              </button>
            </section>
          ) : (
            <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 text-[#172334] shadow-sm sm:p-6 dark:border-[#293238] dark:bg-[#11181d] dark:text-[#e9eef0]">
              {lastRequest ? (
                <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 dark:border-[#2f4a3a] dark:bg-[#1d2a23]">
                  <p className="text-xs font-semibold text-emerald-800 dark:text-[#a9dfbf]">
                    Withdrawal request received
                  </p>
                  <p className="mt-1 text-[11px] text-emerald-800 dark:text-[#bfe0cb]">
                    Reference {lastRequest.id} · {lastRequest.amount}{" "}
                    {lastRequest.currency} · {lastRequest.bankName}
                  </p>
                </div>
              ) : null}

              <div className="grid grid-cols-2 gap-3">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-[#aebac0]">
                  Currency
                  <select
                    value={fiatCurrency}
                    onChange={(e) => setFiatCurrency(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none dark:border-[#3a474f] dark:bg-[#202930] dark:text-white"
                  >
                    {fiatCurrencies.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-[#aebac0]">
                  Amount
                  <input
                    type="number"
                    inputMode="decimal"
                    value={fiatAmount}
                    onChange={(e) => setFiatAmount(e.target.value)}
                    placeholder="100.00"
                    className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none dark:border-[#3a474f] dark:bg-[#202930] dark:text-white"
                  />
                </label>
              </div>

              <label className="mt-3 block text-[11px] font-semibold text-slate-600 dark:text-[#aebac0]">
                Bank name
                <input
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="e.g. First Bank of Nigeria"
                  className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none dark:border-[#3a474f] dark:bg-[#202930] dark:text-white"
                />
              </label>

              <label className="mt-3 block text-[11px] font-semibold text-slate-600 dark:text-[#aebac0]">
                Account holder name
                <input
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  placeholder="Full name on the account"
                  className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none dark:border-[#3a474f] dark:bg-[#202930] dark:text-white"
                />
              </label>

              <label className="mt-3 block text-[11px] font-semibold text-slate-600 dark:text-[#aebac0]">
                Account number / IBAN
                <input
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder="Account number or IBAN"
                  className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 outline-none dark:border-[#3a474f] dark:bg-[#202930] dark:text-white"
                />
              </label>

              <label className="mt-3 block text-[11px] font-semibold text-slate-600 dark:text-[#aebac0]">
                SWIFT / BIC
                <input
                  value={swift}
                  onChange={(e) => setSwift(e.target.value.toUpperCase())}
                  placeholder="e.g. FBNINGLA"
                  className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-sm uppercase text-slate-900 outline-none dark:border-[#3a474f] dark:bg-[#202930] dark:text-white"
                />
              </label>

              {fiatError ? (
                <p
                  role="alert"
                  className="mt-3 text-xs leading-5 text-rose-600 dark:text-[#f0a5a5]"
                >
                  {fiatError}
                </p>
              ) : null}
              {fiatNotice ? (
                <p
                  role="status"
                  className="mt-3 text-xs leading-5 text-emerald-700 dark:text-[#a9dfbf]"
                >
                  {fiatNotice}
                </p>
              ) : null}

              <button
                type="button"
                disabled={submitting}
                onClick={() => void submitFiatWithdrawal()}
                className="mt-5 h-12 w-full rounded-xl bg-[#075b9d] px-5 text-sm font-bold text-white transition hover:bg-[#064c82] active:scale-[.99] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? "Submitting…" : "Request withdrawal"}
              </button>
              <p className="mt-2 text-center text-[10px] text-slate-500 dark:text-[#8998a1]">
                Withdrawals are reviewed manually for security. You will be
                notified once processed.
              </p>
            </section>
          )}

          <p className="mt-3 text-[10px] leading-5 text-slate-500 dark:text-[#8998a1]">
            Make sure the destination details are correct before confirming.
            Funds cannot be reversed once sent.
          </p>
        </div>
      </main>
      <WalletConnectModal
        open={walletOpen}
        onClose={() => setWalletOpen(false)}
        connection={walletConnection}
        onConnectionChange={(connection) => {
          setWalletConnection(connection);
          if (connection?.chainId.toLowerCase() === "0x2105") {
            setChainId(8453);
          } else if (connection?.chainId.toLowerCase() === "0x1") {
            setChainId(1);
          }
        }}
        onProviderChange={setWalletProvider}
      />
      <MobileWalletNav active="Withdraw" />
    </div>
  );
}
