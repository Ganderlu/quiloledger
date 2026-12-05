"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import WalletCoinbase from "@web3icons/react/icons/wallets/WalletCoinbase";
import WalletEnkrypt from "@web3icons/react/icons/wallets/WalletEnkrypt";
import WalletExodus from "@web3icons/react/icons/wallets/WalletExodus";
import WalletImtoken from "@web3icons/react/icons/wallets/WalletImtoken";
import WalletMetamask from "@web3icons/react/icons/wallets/WalletMetamask";
import WalletPhantom from "@web3icons/react/icons/wallets/WalletPhantom";
import WalletRabby from "@web3icons/react/icons/wallets/WalletRabby";
import WalletRainbow from "@web3icons/react/icons/wallets/WalletRainbow";
import WalletTrust from "@web3icons/react/icons/wallets/WalletTrust";
import WalletZerion from "@web3icons/react/icons/wallets/WalletZerion";
import { auth } from "@/lib/firebase";

export type WalletConnection = {
  address: string;
  chainId: string;
  chainName: string;
  nativeSymbol: string;
  nativeBalance: string;
  walletName: string;
  /** True when the address was entered manually and has no signing provider. */
  manual?: boolean;
};

type WalletProviderInfo = {
  uuid: string;
  name: string;
  icon: string;
  rdns?: string;
};

export type BrowserWalletProvider = {
  request<T = unknown>(args: {
    method: string;
    params?: unknown[];
  }): Promise<T>;
  on?: (event: string, listener: (value: unknown) => void) => void;
  removeListener?: (event: string, listener: (value: unknown) => void) => void;
  isMetaMask?: boolean;
  isTrust?: boolean;
  isCoinbaseWallet?: boolean;
  providers?: BrowserWalletProvider[];
};

type DiscoveredWallet = {
  provider: BrowserWalletProvider;
  info: WalletProviderInfo;
};

declare global {
  interface Window {
    ethereum?: BrowserWalletProvider;
  }
}

const chainDetails: Record<
  string,
  {
    name: string;
    symbol: string;
    chainName: string;
    rpcUrls: string[];
    blockExplorerUrls: string[];
  }
> = {
  "0x1": {
    name: "Ethereum",
    symbol: "ETH",
    chainName: "Ethereum Mainnet",
    rpcUrls: ["https://cloudflare-eth.com"],
    blockExplorerUrls: ["https://etherscan.io"],
  },
  "0x89": {
    name: "Polygon",
    symbol: "POL",
    chainName: "Polygon",
    rpcUrls: ["https://polygon-rpc.com"],
    blockExplorerUrls: ["https://polygonscan.com"],
  },
  "0x2105": {
    name: "Base",
    symbol: "ETH",
    chainName: "Base",
    rpcUrls: ["https://mainnet.base.org"],
    blockExplorerUrls: ["https://basescan.org"],
  },
  "0x38": {
    name: "BNB Smart Chain",
    symbol: "BNB",
    chainName: "BNB Smart Chain",
    rpcUrls: ["https://bsc-dataseed.binance.org"],
    blockExplorerUrls: ["https://bscscan.com"],
  },
  "0xa4b1": {
    name: "Arbitrum One",
    symbol: "ETH",
    chainName: "Arbitrum One",
    rpcUrls: ["https://arb1.arbitrum.io/rpc"],
    blockExplorerUrls: ["https://arbiscan.io"],
  },
};

const walletCatalog = [
  {
    name: "MetaMask",
    href: "https://metamask.io/download/",
    icon: "metamask",
    color: "#f6851b",
    aliases: ["metamask"],
    description: "A popular self-custody wallet for Ethereum and EVM networks.",
  },
  {
    name: "Trust Wallet",
    href: "https://trustwallet.com/download",
    icon: "trust",
    color: "#3375bb",
    aliases: ["trust", "trust wallet"],
    description: "A multichain wallet with support for EVM networks.",
  },
  {
    name: "Coinbase Wallet",
    href: "https://www.coinbase.com/wallet/downloads",
    icon: "coinbase",
    color: "#1652f0",
    aliases: ["coinbase"],
    description:
      "A self-custody wallet for Ethereum and supported EVM networks.",
  },
  {
    name: "Rabby Wallet",
    href: "https://rabby.io/",
    icon: "rabby",
    color: "#7c5cff",
    aliases: ["rabby"],
    description: "An EVM wallet that previews transactions before you sign.",
  },
  {
    name: "Phantom",
    href: "https://phantom.com/download",
    icon: "phantom",
    color: "#7659ff",
    aliases: ["phantom"],
    description: "A multichain wallet with Ethereum and EVM account support.",
  },
  {
    name: "Exodus",
    href: "https://www.exodus.com/download/",
    icon: "exodus",
    color: "#141c2c",
    aliases: ["exodus"],
    description: "A multichain wallet with Ethereum account support.",
  },
  {
    name: "Rainbow",
    href: "https://rainbow.me/",
    icon: "rainbow",
    color: "#ff6b83",
    aliases: ["rainbow"],
    description: "A wallet designed for Ethereum and EVM networks.",
  },
  {
    name: "Zerion",
    href: "https://zerion.io/",
    icon: "zerion",
    color: "#6c5ce7",
    aliases: ["zerion"],
    description: "A self-custody wallet for managing EVM assets.",
  },
  {
    name: "imToken",
    href: "https://token.im/download",
    icon: "imtoken",
    color: "#2f80ed",
    aliases: ["imtoken"],
    description: "A multichain wallet with Ethereum network support.",
  },
  {
    name: "Enkrypt",
    href: "https://www.enkrypt.com/",
    icon: "enkrypt",
    color: "#4055e8",
    aliases: ["enkrypt"],
    description: "A multichain browser wallet with EVM account support.",
  },
];

const walletLogoComponents = {
  metamask: WalletMetamask,
  trust: WalletTrust,
  coinbase: WalletCoinbase,
  rabby: WalletRabby,
  phantom: WalletPhantom,
  exodus: WalletExodus,
  rainbow: WalletRainbow,
  zerion: WalletZerion,
  imtoken: WalletImtoken,
  enkrypt: WalletEnkrypt,
};

function WalletCatalogLogo({
  wallet,
  size,
  fallbackIcon,
}: {
  wallet: (typeof walletCatalog)[number];
  size: "row" | "detail";
  fallbackIcon?: string;
}) {
  const Logo = wallet.icon
    ? walletLogoComponents[wallet.icon as keyof typeof walletLogoComponents]
    : null;
  const dimensions = size === "detail" ? 42 : 30;

  return (
    <span
      className={`grid shrink-0 place-items-center overflow-hidden rounded-xl border border-[#e8ecee] bg-white shadow-sm dark:border-[#2c3338] dark:bg-[#171b1e] ${size === "detail" ? "h-12 w-12 rounded-2xl" : "h-[30px] w-[30px] rounded-lg"}`}
      aria-hidden="true"
    >
      {Logo ? (
        <Logo size={dimensions} />
      ) : fallbackIcon ? (
        <Image
          src={fallbackIcon}
          alt=""
          width={dimensions}
          height={dimensions}
          unoptimized
          className="h-full w-full object-cover"
        />
      ) : (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className={`${size === "detail" ? "h-6 w-6" : "h-4 w-4"}`}
          style={{ color: wallet.color }}
        >
          <rect
            x="3.25"
            y="5.25"
            width="17.5"
            height="13.5"
            rx="3.25"
            stroke="currentColor"
            strokeWidth="1.7"
          />
          <path
            d="M3.75 9h16.5M7.5 14h3"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      )}
    </span>
  );
}

const storageKey = "qlx-wallet-connection";

const evmAddressPattern = /^0x[a-fA-F0-9]{40}$/;

/** Read a native balance straight from a public RPC endpoint (no provider). */
async function fetchNativeBalance(rpcUrl: string, address: string) {
  try {
    const response = await fetch(rpcUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "eth_getBalance",
        params: [address, "latest"],
      }),
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as { result?: unknown };
    return typeof payload.result === "string" ? payload.result : null;
  } catch {
    return null;
  }
}

function identifyWallet(provider: BrowserWalletProvider) {
  if (provider.isTrust) return "Trust Wallet";
  if (provider.isCoinbaseWallet) return "Coinbase Wallet";
  if (provider.isMetaMask) return "MetaMask";
  return "Browser wallet";
}

function findInstalledWallet(aliases: string[], wallets: DiscoveredWallet[]) {
  const normalize = (value: string) =>
    value.toLowerCase().replace(/[^a-z0-9]/g, "");
  return wallets.find(({ info }) => {
    const identity = normalize(`${info.name} ${info.rdns ?? ""}`);
    return aliases.some((alias) => identity.includes(normalize(alias)));
  });
}

function friendlyWalletError(error: unknown) {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? error.code
      : undefined;
  if (code === 4001) return "Connection request was declined in your wallet.";
  if (code === -32002) {
    return "There is already a wallet request waiting for your approval.";
  }
  if (error instanceof Error && error.message) return error.message;
  return "We could not connect to that wallet. Please try again.";
}

function saveConnection(connection: WalletConnection | null) {
  try {
    if (connection) {
      localStorage.setItem(storageKey, JSON.stringify(connection));
    } else {
      localStorage.removeItem(storageKey);
    }
  } catch {}
}

export function WalletConnectModal({
  open,
  onClose,
  connection,
  onConnectionChange,
  onProviderChange,
}: {
  open: boolean;
  onClose: () => void;
  connection: WalletConnection | null;
  onConnectionChange: (connection: WalletConnection | null) => void;
  onProviderChange?: (provider: BrowserWalletProvider | null) => void;
}) {
  const [wallets, setWallets] = useState<DiscoveredWallet[]>([]);
  const [connecting, setConnecting] = useState("");
  const [loadingBalance, setLoadingBalance] = useState(false);
  const [error, setError] = useState("");
  const [view, setView] = useState<"list" | "install">("list");
  const [selectedWallet, setSelectedWallet] = useState<
    (typeof walletCatalog)[number] | null
  >(null);
  const [walletSearch, setWalletSearch] = useState("");
  const [manualAddress, setManualAddress] = useState("");
  const [manualChainId, setManualChainId] = useState("0x1");
  const [connectingManual, setConnectingManual] = useState(false);
  const activeProvider = useRef<BrowserWalletProvider | null>(null);
  const activeWalletName = useRef("");
  const connectedAddress = useRef("");
  const manualChainIdRef = useRef("0x1");
  const restoredManualRef = useRef("");
  const refreshConnectionRef = useRef<() => Promise<void>>(async () => {});
  const eventListeners = useRef<
    { event: string; listener: (value: unknown) => void }[]
  >([]);

  const publishConnection = useCallback(
    (next: WalletConnection | null) => {
      saveConnection(next);
      onConnectionChange(next);
      void (async () => {
        const user = auth.currentUser;
        if (!user) return;
        try {
          const token = await user.getIdToken();
          await fetch("/api/wallet/connections", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ connection: next }),
          });
        } catch {}
      })();
    },
    [onConnectionChange],
  );

  const refreshConnection = useCallback(async () => {
    const provider = activeProvider.current;
    const address = connectedAddress.current;
    if (!address) return;

    setLoadingBalance(true);
    try {
      const chainId = provider
        ? await provider.request<string>({ method: "eth_chainId" })
        : manualChainIdRef.current || "0x1";
      const chain = chainDetails[chainId.toLowerCase()];
      let nativeBalance = "Unavailable";
      if (chain) {
        try {
          const balanceHex = provider
            ? await provider.request<string>({
                method: "eth_getBalance",
                params: [address, "latest"],
              })
            : await fetchNativeBalance(chain.rpcUrls[0], address);
          if (balanceHex) {
            const amount = Number(BigInt(balanceHex)) / 1e18;
            nativeBalance = Number.isFinite(amount)
              ? amount.toFixed(6)
              : "Unavailable";
          }
        } catch {}
      }

      publishConnection({
        address,
        chainId,
        chainName: chain?.name ?? `Unsupported network (${chainId})`,
        nativeSymbol: chain?.symbol ?? "Native token",
        nativeBalance,
        walletName: activeWalletName.current || "Browser wallet",
        manual: !provider,
      });
    } catch (refreshError) {
      setError(friendlyWalletError(refreshError));
    } finally {
      setLoadingBalance(false);
    }
  }, [publishConnection]);

  useEffect(() => {
    refreshConnectionRef.current = refreshConnection;
  }, [refreshConnection]);

  useEffect(() => {
    if (!open) return;
    const discovered = new Map<string, DiscoveredWallet>();
    const addWallet = (
      provider: BrowserWalletProvider,
      info?: Partial<WalletProviderInfo>,
    ) => {
      const name = info?.name || identifyWallet(provider);
      const key = info?.uuid || info?.rdns || name;
      discovered.set(key, {
        provider,
        info: {
          uuid: key,
          name,
          icon: info?.icon || "",
          rdns: info?.rdns,
        },
      });
      setWallets(Array.from(discovered.values()));
    };

    const onAnnounce = (event: Event) => {
      const detail = (
        event as CustomEvent<{
          info?: Partial<WalletProviderInfo>;
          provider?: BrowserWalletProvider;
        }>
      ).detail;
      if (detail?.provider) addWallet(detail.provider, detail.info);
    };

    window.addEventListener(
      "eip6963:announceProvider",
      onAnnounce as EventListener,
    );
    window.dispatchEvent(new Event("eip6963:requestProvider"));

    const injected = window.ethereum;
    const legacyProviders = injected?.providers?.length
      ? injected.providers
      : injected
        ? [injected]
        : [];
    legacyProviders.forEach((provider) => addWallet(provider));

    const discoveryTimer = window.setTimeout(
      () => setWallets(Array.from(discovered.values())),
      500,
    );
    return () => {
      window.clearTimeout(discoveryTimer);
      window.removeEventListener(
        "eip6963:announceProvider",
        onAnnounce as EventListener,
      );
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setView("list");
    setSelectedWallet(null);
    setManualAddress("");
    setWalletSearch("");
    setError("");
  }, [open]);

  useEffect(() => {
    if (!open || activeProvider.current) return;
    let saved: WalletConnection | null = connection;
    if (!saved) {
      try {
        saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
      } catch {}
    }
    if (!saved) return;

    if (saved.manual) {
      if (typeof saved.address !== "string") return;
      if (restoredManualRef.current === saved.address) return;
      restoredManualRef.current = saved.address;
      activeProvider.current = null;
      activeWalletName.current = saved.walletName || "Watch-only wallet";
      connectedAddress.current = saved.address;
      manualChainIdRef.current = saved.chainId || "0x1";
      setManualChainId(saved.chainId || "0x1");
      onProviderChange?.(null);
      void refreshConnectionRef.current();
      return;
    }

    if (!wallets.length) return;
    const wallet = wallets.find((item) => item.info.name === saved?.walletName);
    if (!wallet) {
      publishConnection(null);
      return;
    }

    void wallet.provider
      .request<string[]>({ method: "eth_accounts" })
      .then((accounts) => {
        if (accounts[0]?.toLowerCase() !== saved?.address.toLowerCase()) {
          publishConnection(null);
          return;
        }
        activeProvider.current = wallet.provider;
        activeWalletName.current = wallet.info.name;
        connectedAddress.current = accounts[0];
        onProviderChange?.(wallet.provider);
        void refreshConnectionRef.current();
      })
      .catch(() => publishConnection(null));
  }, [connection, onProviderChange, open, publishConnection, wallets]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, open]);

  useEffect(() => {
    const provider = activeProvider.current;
    if (!provider?.on) return;

    const handleAccounts = (value: unknown) => {
      const accounts = Array.isArray(value) ? value : [];
      if (typeof accounts[0] !== "string") {
        connectedAddress.current = "";
        onProviderChange?.(null);
        publishConnection(null);
        return;
      }
      connectedAddress.current = accounts[0];
      void refreshConnectionRef.current();
    };
    const handleChain = () => void refreshConnectionRef.current();
    const handleDisconnect = () => {
      connectedAddress.current = "";
      activeProvider.current = null;
      onProviderChange?.(null);
      publishConnection(null);
    };
    const listeners = [
      { event: "accountsChanged", listener: handleAccounts },
      { event: "chainChanged", listener: handleChain },
      { event: "disconnect", listener: handleDisconnect },
    ];
    listeners.forEach(({ event, listener }) => provider.on?.(event, listener));
    eventListeners.current = listeners;

    return () => {
      listeners.forEach(({ event, listener }) =>
        provider.removeListener?.(event, listener),
      );
    };
  }, [
    connection?.address,
    connection?.chainId,
    onProviderChange,
    publishConnection,
  ]);

  async function connectWallet(wallet: DiscoveredWallet) {
    setError("");
    setConnecting(wallet.info.uuid);
    try {
      const accounts = await wallet.provider.request<string[]>({
        method: "eth_requestAccounts",
      });
      const address = accounts[0];
      if (!address) throw new Error("Your wallet did not return an account.");

      activeProvider.current = wallet.provider;
      activeWalletName.current = wallet.info.name;
      connectedAddress.current = address;
      onProviderChange?.(wallet.provider);
      await refreshConnectionRef.current();
      setError("");
    } catch (connectError) {
      setError(friendlyWalletError(connectError));
    } finally {
      setConnecting("");
    }
  }

  async function connectManualAddress() {
    const address = manualAddress.trim();
    if (!evmAddressPattern.test(address)) {
      setError(
        "Enter a valid wallet address: 0x followed by 40 hexadecimal characters.",
      );
      return;
    }
    if (!chainDetails[manualChainId]) {
      setError("Choose a supported network for this address.");
      return;
    }

    setError("");
    setConnectingManual(true);
    try {
      activeProvider.current = null;
      activeWalletName.current = selectedWallet?.name
        ? `${selectedWallet.name} · watch-only`
        : "Watch-only wallet";
      connectedAddress.current = address;
      manualChainIdRef.current = manualChainId;
      restoredManualRef.current = address;
      onProviderChange?.(null);
      await refreshConnectionRef.current();
      setManualAddress("");
      setView("list");
    } catch (connectError) {
      setError(friendlyWalletError(connectError));
    } finally {
      setConnectingManual(false);
    }
  }

  async function switchNetwork(chainId: string) {
    const provider = activeProvider.current;
    const chain = chainDetails[chainId];
    if (!provider || !chain) return;
    setError("");

    try {
      await provider.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId }],
      });
      await refreshConnectionRef.current();
    } catch (switchError) {
      const code =
        typeof switchError === "object" &&
        switchError !== null &&
        "code" in switchError
          ? switchError.code
          : undefined;
      if (code === 4902) {
        try {
          await provider.request({
            method: "wallet_addEthereumChain",
            params: [
              {
                chainId,
                chainName: chain.chainName,
                nativeCurrency: {
                  name: chain.symbol,
                  symbol: chain.symbol,
                  decimals: 18,
                },
                rpcUrls: chain.rpcUrls,
                blockExplorerUrls: chain.blockExplorerUrls,
              },
            ],
          });
          await refreshConnectionRef.current();
          return;
        } catch (addError) {
          setError(friendlyWalletError(addError));
          return;
        }
      }
      setError(friendlyWalletError(switchError));
    }
  }

  async function copyAddress() {
    if (!connection) return;
    try {
      await navigator.clipboard.writeText(connection.address);
      setError("");
    } catch {
      setError(
        "Could not copy the address. You can select it to copy manually.",
      );
    }
  }

  function disconnectWallet() {
    const provider = activeProvider.current;
    eventListeners.current.forEach(({ event, listener }) =>
      provider?.removeListener?.(event, listener),
    );
    eventListeners.current = [];
    activeProvider.current = null;
    activeWalletName.current = "";
    connectedAddress.current = "";
    manualChainIdRef.current = "0x1";
    restoredManualRef.current = "";
    onProviderChange?.(null);
    setError("");
    publishConnection(null);
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-[#07131a]/65 p-0 backdrop-blur-md sm:items-center sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="wallet-modal-title"
        className="flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[26px] border border-white/70 bg-white shadow-[0_28px_100px_rgba(0,0,0,.35)] sm:rounded-[26px] dark:border-[#262626] dark:bg-[#090b0d]"
      >
        <div className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-[#dfe4e7] sm:hidden" />
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[#edf0f2] px-5 pb-4 pt-4 dark:border-[#20262b] sm:px-6 sm:pt-6">
          <div className="min-w-0">
            <h2
              id="wallet-modal-title"
              className="text-lg font-bold tracking-tight text-[#273139] dark:text-white"
            >
              {connection
                ? "Your connected wallet"
                : view === "install"
                  ? selectedWallet?.name
                  : "Connect a wallet"}
            </h2>
            <p className="mt-1 text-xs leading-5 text-[#77828a] dark:text-[#aebac0]">
              {connection
                ? "Manage your wallet connection and network."
                : view === "install"
                  ? selectedWallet?.description
                  : "Choose a wallet to securely connect to QuiloxWallet."}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close wallet connection"
            onClick={onClose}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#f1f4f5] text-lg text-[#68737b] transition hover:bg-[#e7ecee] active:scale-95 dark:bg-[#1a1a1a] dark:text-[#d0d8dc]"
          >
            ×
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5 pt-4 sm:px-6 sm:pb-6">
          {connection ? (
            <div className="rounded-2xl border border-[#e5ebed] bg-[#f8fafb] p-4 dark:border-[#262626] dark:bg-[#0a0a0a]">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#e5f4ec] text-sm font-bold text-[#16875a]">
                    {connection.walletName.slice(0, 1)}
                  </span>
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-sm font-semibold text-[#303a41] dark:text-[#e9eef0]">
                      <span className="truncate">{connection.walletName}</span>
                      {connection.manual ? (
                        <span className="shrink-0 rounded-full bg-[#eef2f5] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-[#7f8a91] dark:bg-[#1f2a30] dark:text-[#9fb0ba]">
                          Read-only
                        </span>
                      ) : null}
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[11px] text-[#7f8a91]">
                      {connection.address}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={copyAddress}
                  className="shrink-0 rounded-lg border border-[#dfe6e9] bg-white px-3 py-2 text-[10px] font-semibold text-[#52616a] transition hover:bg-[#f3f6f7] active:scale-95 dark:border-[#3a474f] dark:bg-[#141414] dark:text-[#d4dde1]"
                >
                  Copy
                </button>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <div className="rounded-xl bg-white p-3 dark:bg-[#141414]">
                  <p className="text-[10px] text-[#8b969d]">Network</p>
                  <p className="mt-1 truncate text-xs font-semibold text-[#39454c] dark:text-[#e0e6e9]">
                    {connection.chainName}
                  </p>
                </div>
                <div className="rounded-xl bg-white p-3 dark:bg-[#141414]">
                  <p className="text-[10px] text-[#8b969d]">Native balance</p>
                  <p className="mt-1 truncate text-xs font-semibold tabular-nums text-[#39454c] dark:text-[#e0e6e9]">
                    {loadingBalance
                      ? "Refreshing…"
                      : `${connection.nativeBalance} ${connection.nativeSymbol}`}
                  </p>
                </div>
              </div>

              <label className="mt-3 block text-[10px] font-semibold text-[#758189]">
                {connection.manual ? "Network" : "Switch network"}
                <select
                  value={
                    chainDetails[connection.chainId.toLowerCase()]
                      ? connection.chainId.toLowerCase()
                      : ""
                  }
                  onChange={(event) => {
                    if (connection.manual) {
                      const nextChain = event.target.value;
                      manualChainIdRef.current = nextChain;
                      setManualChainId(nextChain);
                      void refreshConnection();
                      return;
                    }
                    void switchNetwork(event.target.value);
                  }}
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#e1e7e9] bg-white px-3 text-xs font-semibold text-[#3e4a51] outline-none transition focus:border-[#7fb3ce] dark:border-[#3a474f] dark:bg-[#141414] dark:text-[#e0e6e9]"
                >
                  {!chainDetails[connection.chainId.toLowerCase()] ? (
                    <option value="">Unsupported network</option>
                  ) : null}
                  {Object.entries(chainDetails).map(([chainId, chain]) => (
                    <option key={chainId} value={chainId}>
                      {chain.name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => void refreshConnection()}
                  className="text-[11px] font-semibold text-[#075b9d] hover:underline"
                >
                  Refresh balance
                </button>
                <button
                  type="button"
                  onClick={disconnectWallet}
                  className="rounded-lg px-3 py-2 text-[11px] font-semibold text-[#b4494f] transition hover:bg-[#fff0f0] active:scale-95 dark:hover:bg-[#3a2528]"
                >
                  Disconnect this app
                </button>
              </div>
            </div>
          ) : view === "install" && selectedWallet ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setView("list");
                  setSelectedWallet(null);
                  setError("");
                }}
                className="mb-4 inline-flex items-center gap-2 text-xs font-semibold text-[#075b9d] transition hover:text-[#064c82] dark:text-[#83c8f2] dark:hover:text-white"
              >
                <span aria-hidden="true">←</span> All wallets
              </button>

              {(() => {
                const installedWallet = findInstalledWallet(
                  selectedWallet.aliases,
                  wallets,
                );
                return (
                  <>
                    <div className="rounded-2xl border border-[#e7ecee] bg-[#f8fafb] p-4 dark:border-[#262626] dark:bg-[#101315]">
                      <div className="flex items-center gap-3">
                        <WalletCatalogLogo
                          wallet={selectedWallet}
                          size="detail"
                          fallbackIcon={installedWallet?.info.icon}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-[#344149] dark:text-[#edf1f3]">
                            {selectedWallet.name}
                          </p>
                          <p className="mt-1 flex items-center gap-1.5 text-[11px] text-[#74818a] dark:text-[#99a5ac]">
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${installedWallet ? "bg-[#19ae7a]" : "bg-[#aab3b9]"}`}
                            />
                            {installedWallet
                              ? "Available in this browser"
                              : "Not detected in this browser"}
                          </p>
                        </div>
                      </div>
                      <p className="mt-3 text-xs leading-5 text-[#74818a] dark:text-[#aebac0]">
                        {installedWallet
                          ? "Connect securely using the wallet extension installed in this browser."
                          : "Install this wallet or add a public address in read-only mode. QuiloxWallet will never ask for your recovery phrase."}
                      </p>
                    </div>

                    {installedWallet ? (
                      <button
                        type="button"
                        disabled={Boolean(connecting)}
                        onClick={() => void connectWallet(installedWallet)}
                        className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#075b9d] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#064c82] active:scale-[.99] disabled:cursor-wait disabled:opacity-60"
                      >
                        {connecting === installedWallet.info.uuid
                          ? "Waiting for wallet…"
                          : `Connect ${selectedWallet.name}`}
                      </button>
                    ) : null}
                    <a
                      href={selectedWallet.href}
                      target="_blank"
                      rel="noreferrer"
                      className={`mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition active:scale-[.99] ${installedWallet ? "border-[#dce4e8] bg-white text-[#40515b] hover:bg-[#f6f8f9] dark:border-[#354149] dark:bg-[#15191c] dark:text-[#e3e9ec] dark:hover:bg-[#202529]" : "bg-[#075b9d] text-white shadow-sm hover:bg-[#064c82]"}`}
                    >
                      {installedWallet
                        ? `Get ${selectedWallet.name}`
                        : `Download ${selectedWallet.name}`}
                    </a>

                    <div className="my-4 flex items-center gap-3">
                      <span className="h-px flex-1 bg-[#e7ecee] dark:bg-[#262626]" />
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-[#98a1a7]">
                        or
                      </span>
                      <span className="h-px flex-1 bg-[#e7ecee] dark:bg-[#262626]" />
                    </div>

                    <label className="block text-[11px] font-semibold text-[#53616a] dark:text-[#b2bec4]">
                      Wallet address
                      <input
                        value={manualAddress}
                        onChange={(event) =>
                          setManualAddress(event.target.value)
                        }
                        onKeyDown={(event) => {
                          if (event.key === "Enter")
                            void connectManualAddress();
                        }}
                        placeholder="0x…"
                        spellCheck={false}
                        autoComplete="off"
                        autoCapitalize="off"
                        className="mt-1.5 h-12 w-full rounded-xl border border-[#dce3e6] bg-white px-3 font-mono text-xs text-[#303a41] outline-none transition placeholder:text-[#a8b1b6] focus:border-[#58a4cf] focus:ring-4 focus:ring-[#58a4cf]/10 dark:border-[#343c42] dark:bg-[#101315] dark:text-[#edf1f3] dark:placeholder:text-[#66737b]"
                      />
                    </label>

                    <label className="mt-3 block text-[11px] font-semibold text-[#53616a] dark:text-[#b2bec4]">
                      Network
                      <select
                        value={manualChainId}
                        onChange={(event) => {
                          setManualChainId(event.target.value);
                          manualChainIdRef.current = event.target.value;
                        }}
                        className="mt-1.5 h-11 w-full rounded-xl border border-[#dce3e6] bg-white px-3 text-xs font-semibold text-[#3e4a51] outline-none transition focus:border-[#58a4cf] focus:ring-4 focus:ring-[#58a4cf]/10 dark:border-[#343c42] dark:bg-[#101315] dark:text-[#e0e6e9]"
                      >
                        {Object.entries(chainDetails).map(
                          ([chainId, chain]) => (
                            <option key={chainId} value={chainId}>
                              {chain.name}
                            </option>
                          ),
                        )}
                      </select>
                    </label>

                    <button
                      type="button"
                      disabled={connectingManual}
                      onClick={() => void connectManualAddress()}
                      className="mt-3 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#cfe0ea] bg-white px-4 text-sm font-semibold text-[#075b9d] transition hover:bg-[#f2f8fb] active:scale-[.99] disabled:cursor-wait disabled:opacity-60 dark:border-[#2f4450] dark:bg-[#0f1a20] dark:text-[#9fd0ef]"
                    >
                      {connectingManual
                        ? "Connecting…"
                        : "Connect this address"}
                    </button>

                    <p className="mt-2 text-center text-[10px] leading-5 text-[#89949b] dark:text-[#849198]">
                      Read-only: you can view this address, but sending and
                      swapping still require a wallet app.
                    </p>
                  </>
                );
              })()}
            </>
          ) : (
            <>
              <label className="relative block">
                <span className="sr-only">Search wallets</span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86939a]"
                >
                  <circle
                    cx="10.8"
                    cy="10.8"
                    r="6.4"
                    stroke="currentColor"
                    strokeWidth="1.7"
                  />
                  <path
                    d="m15.5 15.5 4 4"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                </svg>
                <input
                  value={walletSearch}
                  onChange={(event) => setWalletSearch(event.target.value)}
                  placeholder="Search wallets"
                  className="h-11 w-full rounded-xl border border-[#e0e6e9] bg-[#f8fafb] pl-10 pr-3 text-sm text-[#303a41] outline-none transition placeholder:text-[#96a1a7] focus:border-[#79b8d8] focus:bg-white focus:ring-4 focus:ring-[#58a4cf]/10 dark:border-[#2c3338] dark:bg-[#111416] dark:text-[#edf1f3] dark:focus:border-[#4c819b] dark:focus:bg-[#14181b]"
                />
              </label>

              <div className="mb-2 mt-4 flex items-center justify-between">
                <p className="text-[10px] font-bold uppercase tracking-[.12em] text-[#89949b]">
                  Wallets
                </p>
                <p className="text-[10px] tabular-nums text-[#a0a9ae]">
                  {
                    walletCatalog.filter((wallet) =>
                      wallet.name
                        .toLowerCase()
                        .includes(walletSearch.trim().toLowerCase()),
                    ).length
                  }{" "}
                  available
                </p>
              </div>
              <div className="space-y-1.5">
                {walletCatalog
                  .filter((wallet) =>
                    wallet.name
                      .toLowerCase()
                      .includes(walletSearch.trim().toLowerCase()),
                  )
                  .map((walletOption) => {
                    const installedWallet = findInstalledWallet(
                      walletOption.aliases,
                      wallets,
                    );
                    return (
                      <button
                        key={walletOption.name}
                        type="button"
                        onClick={() => {
                          setSelectedWallet(walletOption);
                          setManualAddress("");
                          setError("");
                          setView("install");
                        }}
                        className="group flex min-h-12 w-full items-center gap-3 rounded-xl border border-[#e5e9eb] bg-white px-3 text-left transition duration-150 hover:border-[#b6d3e2] hover:bg-[#f8fbfc] active:scale-[.995] dark:border-[#252c30] dark:bg-[#0e1113] dark:hover:border-[#405561] dark:hover:bg-[#151a1d]"
                      >
                        <span
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${installedWallet ? "bg-[#19ae7a]" : "bg-[#c4ccd0]"}`}
                          aria-label={
                            installedWallet ? "Installed" : "Not detected"
                          }
                          title={
                            installedWallet
                              ? "Installed in this browser"
                              : "Not detected"
                          }
                        />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-2">
                            <span className="block truncate text-xs font-medium text-[#344149] dark:text-[#e4e9ec]">
                              {walletOption.name}
                            </span>
                            {installedWallet ? (
                              <span className="shrink-0 text-[9px] font-semibold text-[#17845d] dark:text-[#55c99a]">
                                Detected
                              </span>
                            ) : null}
                          </span>
                        </span>
                        <WalletCatalogLogo
                          wallet={walletOption}
                          size="row"
                          fallbackIcon={installedWallet?.info.icon}
                        />
                        <span
                          className="text-xs text-[#a1abb0] transition group-hover:translate-x-0.5 group-hover:text-[#46728a]"
                          aria-hidden="true"
                        >
                          ›
                        </span>
                      </button>
                    );
                  })}
              </div>

              {walletCatalog.filter((wallet) =>
                wallet.name
                  .toLowerCase()
                  .includes(walletSearch.trim().toLowerCase()),
              ).length === 0 ? (
                <div className="mt-5 rounded-2xl border border-dashed border-[#dce4e7] bg-[#f8fafb] px-4 py-5 text-center dark:border-[#262626] dark:bg-[#0a0a0a]">
                  <p className="text-sm font-semibold text-[#48555d] dark:text-[#e0e6e9]">
                    No wallets match that search
                  </p>
                  <p className="mt-1.5 text-xs leading-5 text-[#829098]">
                    Try another wallet name or clear your search.
                  </p>
                </div>
              ) : null}
            </>
          )}

          {error ? (
            <p
              role="alert"
              className="mt-3 rounded-xl border border-[#f0d8cf] bg-[#fff8f5] px-3 py-2.5 text-xs leading-5 text-[#955340]"
            >
              {error}
            </p>
          ) : null}

          <p className="mt-4 text-center text-[10px] leading-5 text-[#98a1a7]">
            QuiloxWallet never asks for your recovery phrase or private key.
            Disconnecting here does not revoke access in your wallet settings.
          </p>
        </div>
      </section>
    </div>
  );
}
