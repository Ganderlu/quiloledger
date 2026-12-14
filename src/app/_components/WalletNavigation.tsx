"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import Link from "next/link";
import { onAuthStateChanged, type User } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useAdminStatus } from "@/lib/use-admin-status";
import { FestiveLights } from "./ChristmasDecorations";
import {
  getWalletNotifications,
  saveWalletNotifications,
  walletNotificationsChangedEvent,
  type WalletNotification,
} from "@/lib/wallet-notifications";

export const desktopNavLinks = [
  { label: "Buy crypto", href: "/dashboard", icon: "card" },
  { label: "Markets", href: "/markets", icon: "markets" },
  { label: "Trade", href: "/trade", icon: "trade" },
  { label: "Swap", href: "/swap", icon: "swap" },
  { label: "All Coins", href: "/coins", icon: "coins" },
  { label: "Card", href: "/card", icon: "card" },
] as const;

function HeaderIcon({
  name,
  className = "h-[19px] w-[19px]",
}: {
  name: "search" | "flame" | "bell" | "check";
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
    case "search":
      return (
        <svg {...props}>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-4-4" />
        </svg>
      );
    case "flame":
      return (
        <svg {...props}>
          <path d="M12 22c4.5 0 7-3 7-7 0-3.3-2-5.7-4-8-.2 2-1 3-2 3.5C13 6.4 11 3.8 8 2c.6 4-3 6.5-3 12 0 4.5 2.5 8 7 8Z" />
          <path d="M12 22c-2 0-3-1.4-3-3.2 0-1.5 1-2.6 2.4-4 .3 1.2.9 1.7 1.6 2.1 1.4 1.4 1.3 5.1-1 5.1Z" />
        </svg>
      );
    case "bell":
      return (
        <svg {...props}>
          <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
          <path d="M10 21h4" />
        </svg>
      );
    case "check":
      return (
        <svg {...props}>
          <path d="M20 6 9 17l-5-5" />
        </svg>
      );
  }
}

function notificationDot(tone: WalletNotification["tone"]) {
  if (tone === "success") return "bg-[#27c84a]";
  if (tone === "warning") return "bg-[#f5a623]";
  return "bg-[#075b9d]";
}

const links = [
  { label: "Home", href: "/dashboard", icon: "home" },
  { label: "All Coins", href: "/coins", icon: "coins" },
  { label: "Markets", href: "/markets", icon: "markets" },
  { label: "Swap", href: "/trade", icon: "swap" },
  { label: "Card", href: "/card", icon: "card" },
] as const;

function NavIcon({ name }: { name: string }) {
  const props = {
    "aria-hidden": true as const,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className: "h-[17px] w-[17px]",
  };

  switch (name) {
    case "home":
      return (
        <svg {...props}>
          <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7h-6v7H4a1 1 0 0 1-1-1V10Z" />
        </svg>
      );
    case "coins":
      return (
        <svg {...props}>
          <circle cx="8" cy="8" r="5" />
          <circle cx="16" cy="16" r="5" />
          <path d="M8 5.5v5m1.5-3.5h-3M16 13.5v5m1.5-3.5h-3" />
        </svg>
      );
    case "markets":
      return (
        <svg {...props}>
          <path d="M4 19V10m6 9V5m6 14v-7m6 7V8M3 20h18" />
        </svg>
      );
    case "trade":
      return (
        <svg {...props}>
          <path d="M4 18 9 12l4 3 7-9" />
          <path d="M15 6h5v5" />
        </svg>
      );
    case "swap":
      return (
        <svg {...props}>
          <path d="M4 7h14m0 0-3-3m3 3-3 3M20 17H6m0 0 3-3m-3 3 3 3" />
        </svg>
      );
    case "card":
      return (
        <svg {...props}>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M3 10h18m-14 5h4" />
        </svg>
      );
    case "shield":
      return (
        <svg {...props}>
          <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    default:
      return null;
  }
}

export function DesktopWalletNav({ active }: { active: string }) {
  return (
    <nav
      aria-label="Wallet pages"
      className="hidden items-center gap-1 md:flex lg:hidden"
    >
      {links.map((item) => {
        const selected = active === item.label;
        return (
          <Link
            key={item.label}
            href={item.href}
            aria-current={selected ? "page" : undefined}
            className={`rounded-full px-3 py-2 text-[13px] font-semibold transition ${
              selected
                ? "bg-[#eaf6fb] text-cyan-600 dark:bg-[#0a0a0a] dark:text-cyan-400"
                : "text-[#4b5158] hover:bg-[#f4f6f8] hover:text-[#20252b] dark:text-[#d2dbe0] dark:hover:bg-[#0a0a0a] dark:hover:text-white"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function DesktopWalletSidebar({ active }: { active: string }) {
  const isAdmin = useAdminStatus();
  return (
    <aside className="fixed inset-y-[64px] left-0 z-20 hidden w-[248px] border-r border-[#e8ecef] bg-white px-4 py-6 lg:block dark:border-[#1a1a1a] dark:bg-black">
      <nav aria-label="Main navigation" className="space-y-1">
        {desktopNavLinks.map((item) => {
          const selected = active === item.label;

          return (
            <Link
              key={item.label}
              href={item.href}
              aria-current={selected ? "page" : undefined}
              className={`group flex min-h-12 items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition active:scale-[.99] ${
                selected
                  ? "bg-[#eaf6fb] text-cyan-600 shadow-[inset_3px_0_0_#06b6d4] dark:bg-[#0a0a0a] dark:text-cyan-400"
                  : "text-[#4b5158] hover:bg-[#f4f6f8] hover:text-[#20252b] dark:text-[#d2dbe0] dark:hover:bg-[#0a0a0a] dark:hover:text-white"
              }`}
            >
              <NavIcon name={item.icon} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {isAdmin ? (
        <div className="mt-6 border-t border-[#eef1f4] pt-5 dark:border-[#1a1a1a]">
          <p className="px-1 pb-2 text-[10px] font-bold uppercase tracking-[.16em] text-[#9aa1a9] dark:text-[#6b737a]">
            Management
          </p>
          <Link
            href="/admin"
            className="group flex items-center gap-3 rounded-2xl bg-[#0f1c28] px-3.5 py-3 text-white shadow-[0_10px_26px_rgba(15,28,40,0.20)] transition hover:bg-[#16283a] active:scale-[.99]"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/10 text-cyan-300">
              <NavIcon name="shield" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-semibold">
                Admin panel
              </span>
              <span className="mt-0.5 block text-[10px] text-white/55">
                Manage the platform
              </span>
            </span>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4 shrink-0 text-white/45 transition group-hover:translate-x-0.5"
            >
              <path d="m9 6 6 6-6 6" />
            </svg>
          </Link>
        </div>
      ) : null}
    </aside>
  );
}

export function WalletPageHeader({ active }: { active: string }) {
  const [user, setUser] = useState<User | null>(null);
  const [notifications, setNotifications] = useState<WalletNotification[]>([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const unreadCount = notifications.filter(
    (notification) => !notification.read,
  ).length;

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, setUser);
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const syncNotifications = () => setNotifications(getWalletNotifications());
    syncNotifications();
    window.addEventListener(walletNotificationsChangedEvent, syncNotifications);
    window.addEventListener("storage", syncNotifications);
    return () => {
      window.removeEventListener(
        walletNotificationsChangedEvent,
        syncNotifications,
      );
      window.removeEventListener("storage", syncNotifications);
    };
  }, []);

  function markAllRead() {
    const updated = notifications.map((notification) => ({
      ...notification,
      read: true,
    }));
    setNotifications(updated);
    saveWalletNotifications(updated);
  }

  function markNotificationRead(id: string) {
    const updated = notifications.map((notification) =>
      notification.id === id ? { ...notification, read: true } : notification,
    );
    setNotifications(updated);
    saveWalletNotifications(updated);
  }

  const notificationsDropdown = (
    <div className="absolute right-0 top-12 z-50 w-[340px] max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border border-[#e8eaee] bg-white shadow-2xl dark:border-[#1a1a1a] dark:bg-[#0a0a0a]">
      <div className="flex items-center justify-between border-b border-[#f0f1f3] px-4 py-3 dark:border-[#1a1a1a]">
        <p className="text-sm font-bold text-[#25282d] dark:text-white">
          Notifications
        </p>
        {unreadCount > 0 ? (
          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-500 transition hover:underline"
          >
            <HeaderIcon name="check" className="h-3.5 w-3.5" />
            Mark all read
          </button>
        ) : null}
      </div>
      {notifications.length === 0 ? (
        <div className="px-4 py-10 text-center">
          <p className="text-sm font-semibold text-[#555c64] dark:text-[#d6dbe0]">
            You&apos;re all caught up
          </p>
          <p className="mt-1 text-xs text-[#9298a0] dark:text-[#7a828a]">
            New notifications will appear here.
          </p>
        </div>
      ) : (
        <div className="max-h-[360px] overflow-y-auto">
          {notifications.map((notification) => (
            <button
              key={notification.id}
              type="button"
              onClick={() => markNotificationRead(notification.id)}
              className={`flex w-full gap-3 px-4 py-3 text-left transition hover:bg-[#f7f8fa] dark:hover:bg-white/5 ${
                !notification.read ? "bg-[#f5faff] dark:bg-[#0c1a24]" : ""
              }`}
            >
              <span
                className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                  notification.read
                    ? "bg-transparent"
                    : notificationDot(notification.tone)
                }`}
              />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-[13px] font-semibold text-[#25282d] dark:text-white">
                    {notification.title}
                  </span>
                  <span className="shrink-0 text-[10px] text-[#9298a0] dark:text-[#7a828a]">
                    {notification.time}
                  </span>
                </span>
                <span className="mt-0.5 block text-xs leading-4 text-[#6b7280] dark:text-[#aeb6bd]">
                  {notification.message}
                </span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <header className="sticky top-0 z-30 border-b border-[#eceef1] bg-white/95 backdrop-blur dark:border-[#1a1a1a] dark:bg-[#0a0a0a]/95">
      <FestiveLights />
      {/* Mobile brand strip */}
      <div className="flex items-center gap-3 px-4 pt-3 pb-2 md:hidden">
        <Link
          href="/dashboard"
          aria-label="QuiloxWallet home"
          className="flex shrink-0 items-center gap-3"
        >
          <Image
            src="/quilox.png"
            alt=""
            width={40}
            height={40}
            className="h-10 w-10 rounded-xl object-cover shadow-[0_4px_14px_rgba(34,211,238,0.35)]"
          />
          <span className="flex flex-col leading-tight">
            <span className="text-[17px] font-extrabold tracking-tight text-cyan-500">
              QuiloxWallet App
            </span>
            <span className="text-[12px] font-medium text-[#8a8f98]">
              Trade smarter
            </span>
          </span>
        </Link>
      </div>

      {/* Mobile header: compact toolbar (avatar + search + bell) */}
      <div className="flex h-[60px] items-center gap-2 px-3 sm:gap-3 sm:px-6 md:hidden lg:px-10">
        <Link
          href="/profile"
          aria-label="Your profile"
          className="relative grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#e8f4ed] to-[#d6ecdd] text-sm font-bold text-[#239451] ring-1 ring-[#27c84a]/30 transition active:scale-95"
        >
          {(user?.displayName || user?.email || "Q").slice(0, 1).toUpperCase()}
          <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-[#27c84a] dark:border-[#0a0a0a]" />
        </Link>

        <Link
          href="/coins"
          aria-label="Search assets and markets"
          className="flex min-w-0 flex-1 items-center gap-2 rounded-full bg-[#eef1f4] px-3.5 py-2.5 transition hover:bg-[#e4e8ec] active:scale-[0.99] dark:bg-[#0c2932] dark:hover:bg-[#123a45]"
        >
          <HeaderIcon
            name="search"
            className="h-[18px] w-[18px] shrink-0 text-[#8a929a] dark:text-white/70"
          />
          <HeaderIcon
            name="flame"
            className="h-[18px] w-[18px] shrink-0 text-[#ff8a3d]"
          />
          <span className="truncate text-sm font-medium text-[#6b7680] dark:text-white/60">
            Search assets, markets…
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1.5">
          <div className="relative">
            <button
              type="button"
              aria-label={
                unreadCount > 0
                  ? `Notifications, ${unreadCount} unread`
                  : "Notifications"
              }
              aria-expanded={notificationsOpen}
              onClick={() => setNotificationsOpen((open) => !open)}
              className="relative grid h-9 w-9 place-items-center rounded-full text-[#555c64] transition hover:bg-[#f3f5f7] active:scale-95 dark:text-[#aeb6bd] dark:hover:bg-white/5 sm:h-10 sm:w-10"
            >
              <HeaderIcon name="bell" />
              {unreadCount > 0 ? (
                <span className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#e74c3c] px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white dark:ring-[#0a0a0a]">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              ) : null}
            </button>
            {notificationsOpen ? notificationsDropdown : null}
          </div>
        </div>
      </div>

      {/* Desktop header: Bitget-style brand + nav + actions */}
      <div className="hidden h-[64px] items-center gap-6 px-6 md:flex lg:px-10">
        {/* Brand */}
        <Link
          href="/dashboard"
          className="flex shrink-0 items-center gap-2.5"
          aria-label="QuiloxWallet home"
        >
          <Image
            src="/quilox.png"
            alt=""
            width={32}
            height={32}
            className="h-8 w-8 rounded-lg object-cover"
          />
          <span className="text-[22px] font-extrabold tracking-tight text-cyan-500">
            QuiloxWallet
          </span>
        </Link>

        {/* Nav links */}
        <nav
          aria-label="Wallet pages"
          className="flex flex-1 items-center gap-1 overflow-x-auto lg:hidden"
        >
          {desktopNavLinks.map((item) => {
            const selected = active === item.label;
            return (
              <Link
                key={item.label}
                href={item.href}
                aria-current={selected ? "page" : undefined}
                className={`whitespace-nowrap rounded-lg px-3.5 py-2 text-[14px] font-semibold transition ${
                  selected
                    ? "text-cyan-600 dark:text-cyan-400"
                    : "text-[#4b5158] hover:text-[#20252b] dark:text-[#d2dbe0] dark:hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right actions */}
        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          <Link
            href="/coins"
            aria-label="Search assets and markets"
            className="grid h-9 w-9 place-items-center rounded-full text-[#5b6470] transition hover:bg-[#f3f5f7] hover:text-[#20252b] active:scale-95 dark:text-[#8a8f98] dark:hover:bg-white/5 dark:hover:text-white"
          >
            <HeaderIcon name="search" />
          </Link>

          <div className="relative">
            <button
              type="button"
              aria-label={
                unreadCount > 0
                  ? `Notifications, ${unreadCount} unread`
                  : "Notifications"
              }
              aria-expanded={notificationsOpen}
              onClick={() => setNotificationsOpen((open) => !open)}
              className="relative grid h-9 w-9 place-items-center rounded-full text-[#5b6470] transition hover:bg-[#f3f5f7] hover:text-[#20252b] active:scale-95 dark:text-[#8a8f98] dark:hover:bg-white/5 dark:hover:text-white"
            >
              <HeaderIcon name="bell" />
              {unreadCount > 0 ? (
                <span className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#e74c3c] px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white dark:ring-[#0a0a0a]">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              ) : null}
            </button>
            {notificationsOpen ? notificationsDropdown : null}
          </div>

          <Link
            href="/profile"
            aria-label="Your profile"
            className="relative grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-cyan-500/20 to-cyan-700/20 text-sm font-bold text-cyan-700 ring-1 ring-cyan-500/30 transition active:scale-95 hover:ring-cyan-400/50 dark:text-cyan-300"
          >
            {(user?.displayName || user?.email || "Q")
              .slice(0, 1)
              .toUpperCase()}
            <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-[#27c84a] dark:border-[#0a0a0a]" />
          </Link>
        </div>
      </div>
      <DesktopWalletSidebar active={active} />
    </header>
  );
}

export function MobileWalletNav({ active }: { active: string }) {
  return (
    <nav
      aria-label="Wallet navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#e8ecef] bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(15,23,42,0.08)] backdrop-blur sm:hidden dark:border-[#1a1a1a] dark:bg-black/95 dark:shadow-[0_-4px_20px_rgba(0,0,0,0.6)]"
    >
      <div className="mx-auto grid h-[59px] max-w-lg grid-cols-5">
        {[links[1], links[2], links[0], links[3], links[4]].map((item) => {
          const selected = active === item.label;
          return (
            <Link
              key={item.label}
              href={item.href}
              aria-current={selected ? "page" : undefined}
              className={`flex flex-col items-center justify-center gap-1 text-[9px] font-medium transition active:scale-95 ${
                selected
                  ? "text-cyan-600 dark:text-cyan-400"
                  : "text-[#7b858e] dark:text-[#aeb6bd]"
              }`}
            >
              <span
                className={`grid h-7 w-7 place-items-center rounded-full ${
                  selected
                    ? "bg-cyan-50 text-cyan-600 dark:bg-[#0a0a0a] dark:text-cyan-400"
                    : ""
                }`}
              >
                <NavIcon name={item.icon} />
              </span>
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
