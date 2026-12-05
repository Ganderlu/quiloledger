"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import {
  MobileWalletNav,
  WalletPageHeader,
} from "../_components/WalletNavigation";
import { getTradeTokens, type TradeChainId } from "@/lib/trade-tokens";

const DEPOSIT_ADDRESS = "0xe011a321d770e742c83b1310343f196CE3b48783";

const networkOptions: { id: TradeChainId; name: string }[] = [
  { id: 1, name: "Ethereum" },
  { id: 8453, name: "Base" },
];

export default function DepositPage() {
  const router = useRouter();
  const [user, setUser] = useState<{ uid: string; email: string } | null>(null);

  const [chainId, setChainId] = useState<TradeChainId>(1);
  const [assetSymbol, setAssetSymbol] = useState("ETH");

  const [balance, setBalance] = useState<number>(0);

  // Proof-of-payment form
  const [formAmount, setFormAmount] = useState("");
  const [formTxHash, setFormTxHash] = useState("");
  const [formNote, setFormNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");

  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">(
    "idle",
  );

  const tokens = useMemo(() => getTradeTokens(chainId), [chainId]);
  const token = tokens.find((item) => item.symbol === assetSymbol) ?? tokens[0];
  const networkName =
    networkOptions.find((item) => item.id === chainId)?.name ?? "Ethereum";

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (!currentUser) {
        router.replace("/login");
        return;
      }
      setUser({ uid: currentUser.uid, email: currentUser.email ?? "" });
    });
    return () => unsubscribe();
  }, [router]);

  // Load available balance
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      try {
        const idToken = await auth.currentUser?.getIdToken();
        const res = await fetch("/api/deposit/requests", {
          headers: { Authorization: `Bearer ${idToken ?? ""}` },
        });
        const payload = (await res.json()) as {
          balance?: number;
          error?: string;
        };
        if (!cancelled && res.ok) {
          setBalance(payload.balance ?? 0);
        }
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=10&data=${encodeURIComponent(DEPOSIT_ADDRESS)}`;

  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(DEPOSIT_ADDRESS);
      setCopyStatus("copied");
      window.setTimeout(() => setCopyStatus("idle"), 1800);
    } catch {
      setCopyStatus("failed");
      window.setTimeout(() => setCopyStatus("idle"), 2000);
    }
  };

  const submitProof = async () => {
    setFormError("");
    setFormSuccess("");
    if (!user) return;

    const amountValue = Number(formAmount);
    if (!formAmount.trim() || Number.isNaN(amountValue) || amountValue <= 0) {
      setFormError("Enter an amount greater than zero.");
      return;
    }
    if (!/^0x[a-fA-F0-9]{64}$/.test(formTxHash.trim())) {
      setFormError(
        "Enter a valid transaction hash (starts with 0x, 66 characters).",
      );
      return;
    }

    setSubmitting(true);
    try {
      const idToken = await auth.currentUser?.getIdToken();
      const res = await fetch("/api/deposit/requests", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${idToken ?? ""}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: formAmount.trim(),
          asset: token.symbol,
          network: networkName,
          txHash: formTxHash.trim(),
          note: formNote.trim(),
        }),
      });
      const payload = (await res.json()) as {
        error?: string;
      };
      if (!res.ok) {
        setFormError(payload.error ?? "Could not submit your deposit.");
        return;
      }
      setFormSuccess(
        "Deposit request submitted. An admin will verify and credit your account shortly.",
      );
      setFormAmount("");
      setFormTxHash("");
      setFormNote("");
    } catch {
      setFormError("Could not submit your deposit. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="qlx-wallet-app min-h-screen flex-1 overflow-x-hidden bg-white text-[#172334] dark:bg-black dark:text-[#e9eef0]">
      <WalletPageHeader active="Deposit" />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-7 pb-28 sm:px-6 sm:py-10 sm:pb-10">
        <div className="mx-auto max-w-2xl">
          <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#16875a]">
            Deposit funds
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Deposit</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-[#aebac0]">
            Send crypto to the address below, then submit your transaction hash
            for verification. Your account will be credited once an admin
            confirms the transfer.
          </p>

          {/* Available balance card */}
          <section className="mt-6 rounded-2xl border border-[#293238] bg-gradient-to-br from-[#0a3a5e] to-[#075b9d] p-5 text-white shadow-lg">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[11px] font-medium text-white/70">
                  Available balance
                </p>
                <p className="mt-1.5 text-3xl font-extrabold tracking-tight">
                  $
                  {balance.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </p>
                <p className="mt-1 text-xs font-medium text-white/70">
                  Updated after admin verification
                </p>
              </div>
              <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold">
                USD
              </span>
            </div>
          </section>

          {/* Step 1: Choose network & asset */}
          <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 dark:border-[#293238] dark:bg-[#11181d]">
            <div className="flex items-center gap-2">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-[#075b9d] text-xs font-bold text-white">
                1
              </span>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Choose network & asset
              </h2>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <label className="text-[11px] font-semibold text-slate-600 dark:text-[#aebac0]">
                Network
                <select
                  value={chainId}
                  onChange={(event) => {
                    const next = Number(event.target.value) as TradeChainId;
                    setChainId(next);
                    setAssetSymbol(getTradeTokens(next)[0]?.symbol ?? "ETH");
                  }}
                  className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none dark:border-[#3a474f] dark:bg-[#202930] dark:text-white"
                >
                  {networkOptions.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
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
          </section>

          {/* Step 2: Deposit address */}
          <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 dark:border-[#293238] dark:bg-[#11181d]">
            <div className="flex items-center gap-2">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-[#075b9d] text-xs font-bold text-white">
                2
              </span>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Send {token.symbol} to this address
              </h2>
            </div>

            <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row sm:items-start">
              <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-[#3a474f]">
                <Image
                  src={qrCodeUrl}
                  alt={`QR code for deposit address`}
                  width={184}
                  height={184}
                  unoptimized
                  className="h-[184px] w-[184px]"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold text-slate-600 dark:text-[#aebac0]">
                  {networkName} deposit address
                </p>
                <p className="mt-2 break-all rounded-xl bg-slate-100 px-3 py-3 font-mono text-xs leading-5 text-slate-800 dark:bg-[#202930] dark:text-white">
                  {DEPOSIT_ADDRESS}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void copyAddress()}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#075b9d] px-4 text-xs font-semibold text-white transition hover:bg-[#064c82] active:scale-95"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      className="h-3.5 w-3.5"
                    >
                      <rect
                        x="8"
                        y="8"
                        width="12"
                        height="12"
                        rx="2"
                        stroke="currentColor"
                        strokeWidth="1.7"
                      />
                      <path
                        d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"
                        stroke="currentColor"
                        strokeWidth="1.7"
                      />
                    </svg>
                    {copyStatus === "copied" ? "Copied!" : "Copy address"}
                  </button>
                </div>
                {copyStatus === "copied" ? (
                  <p className="mt-2 text-xs text-emerald-700 dark:text-[#a9dfbf]">
                    Address copied to clipboard.
                  </p>
                ) : null}
                {copyStatus === "failed" ? (
                  <p className="mt-2 text-xs text-rose-600 dark:text-[#f0a5a5]">
                    Copy failed. Select the address to copy it manually.
                  </p>
                ) : null}
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-3 text-[11px] leading-5 text-emerald-800 dark:border-[#2f4a3a] dark:bg-[#1d2a23] dark:text-[#bfe0cb]">
              <p className="font-semibold text-emerald-900 dark:text-[#d9f0df]">
                Send only {token.symbol} on the {networkName} network.
              </p>
              <p className="mt-1 text-emerald-800 dark:text-[#9ec6ab]">
                Sending other assets or using the wrong network may result in
                permanent loss. Always double-check the address and network
                before sending.
              </p>
            </div>
          </section>

          {/* Step 3: Proof of payment */}
          <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 dark:border-[#293238] dark:bg-[#11181d]">
            <div className="flex items-center gap-2">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-[#075b9d] text-xs font-bold text-white">
                3
              </span>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Submit proof of payment
              </h2>
            </div>
            <p className="mt-2 text-[11px] leading-5 text-slate-600 dark:text-[#8998a1]">
              After sending, paste the transaction hash so an admin can verify
              and credit your account.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <label className="text-[11px] font-semibold text-slate-600 dark:text-[#aebac0]">
                Amount ({token.symbol})
                <input
                  type="number"
                  inputMode="decimal"
                  value={formAmount}
                  onChange={(e) => setFormAmount(e.target.value)}
                  placeholder="0.00"
                  className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-blue-400 dark:border-[#3a474f] dark:bg-[#202930] dark:text-white dark:focus:border-[#71b8ea]"
                />
              </label>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-[#aebac0]">
                Network
                <div className="mt-1.5 flex h-11 items-center rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-700 dark:border-[#3a474f] dark:bg-[#202930] dark:text-white">
                  {networkName}
                </div>
              </label>
            </div>

            <label
              className="mt-3 block text-[11px] font-semibold text-slate-600 dark:text-[#aebac0]"
              htmlFor="txHash"
            >
              Transaction hash
              <input
                id="txHash"
                autoComplete="off"
                value={formTxHash}
                onChange={(e) => setFormTxHash(e.target.value)}
                placeholder="0x..."
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-xs text-slate-900 outline-none focus:border-blue-400 dark:border-[#3a474f] dark:bg-[#202930] dark:text-white dark:focus:border-[#71b8ea]"
              />
            </label>

            <label
              className="mt-3 block text-[11px] font-semibold text-slate-600 dark:text-[#aebac0]"
              htmlFor="note"
            >
              Note (optional)
              <input
                id="note"
                value={formNote}
                onChange={(e) => setFormNote(e.target.value)}
                placeholder="Anything we should know?"
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-blue-400 dark:border-[#3a474f] dark:bg-[#202930] dark:text-white dark:focus:border-[#71b8ea]"
              />
            </label>

            {formError ? (
              <p className="mt-3 text-xs leading-5 text-rose-600 dark:text-[#f0a5a5]">
                {formError}
              </p>
            ) : null}
            {formSuccess ? (
              <p className="mt-3 text-xs leading-5 text-emerald-700 dark:text-[#a9dfbf]">
                {formSuccess}
              </p>
            ) : null}

            <button
              type="button"
              disabled={submitting}
              onClick={() => void submitProof()}
              className="mt-4 h-12 w-full rounded-xl bg-[#075b9d] px-5 text-sm font-bold text-white transition hover:bg-[#064c82] active:scale-[.99] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? "Submitting…" : "Submit deposit for verification"}
            </button>
          </section>

          <p className="mt-4 text-[10px] leading-5 text-slate-500 dark:text-[#8998a1]">
            Deposits are credited after an admin verifies the on-chain transfer.
            QuiloxWallet never asks for your recovery phrase or private key.
          </p>
        </div>
      </main>
      <MobileWalletNav active="Deposit" />
    </div>
  );
}
