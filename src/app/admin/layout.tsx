"use client";

import Image from "next/image";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import { auth } from "@/lib/firebase";
import AdminIcon, { type AdminIconName } from "./_components/AdminIcon";
import { FestiveLights } from "../_components/ChristmasDecorations";
import { ADMIN_REFRESH_EVENT, initials } from "./_lib/admin-client";

type NavItem = {
  href: string;
  label: string;
  description: string;
  icon: AdminIconName;
  exact?: boolean;
};

const navigation: NavItem[] = [
  {
    href: "/admin",
    label: "Overview",
    description: "Live platform metrics and the latest activity",
    icon: "grid",
    exact: true,
  },
  {
    href: "/admin/users",
    label: "Users",
    description: "Member accounts, balances and access controls",
    icon: "users",
  },
  {
    href: "/admin/deposits",
    label: "Deposits",
    description: "Review and approve crypto deposit requests",
    icon: "download",
  },
  {
    href: "/admin/transactions",
    label: "Transactions",
    description: "Buys, sends and receives across member wallets",
    icon: "activity",
  },
  {
    href: "/admin/trades",
    label: "Trades",
    description: "Swaps and sells executed across networks",
    icon: "swap",
  },
  {
    href: "/admin/cards",
    label: "Virtual cards",
    description: "Issue, freeze and manage member cards",
    icon: "card",
  },
  {
    href: "/admin/inbox",
    label: "Contact inbox",
    description: "Messages submitted through the public contact form",
    icon: "inbox",
  },
  {
    href: "/admin/settings",
    label: "System",
    description: "Service readiness and operational settings",
    icon: "settings",
  },
];

function matchForPath(pathname: string) {
  return [...navigation]
    .sort((a, b) => b.href.length - a.href.length)
    .find((item) =>
      item.exact ? pathname === item.href : pathname.startsWith(item.href),
    );
}

function titleForPath(pathname: string) {
  const match = matchForPath(pathname);
  if (!match) return "Admin console";
  if (match.href === "/admin/users" && pathname !== "/admin/users") {
    return "User profile";
  }
  return match.label;
}

function descriptionForPath(pathname: string) {
  const match = matchForPath(pathname);
  if (!match) return "Manage the QuiloxWallet platform.";
  if (match.href === "/admin/users" && pathname !== "/admin/users") {
    return "Full member record, balances and recent activity";
  }
  return match.description;
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [accessState, setAccessState] = useState<
    "checking" | "allowed" | "denied"
  >("checking");
  const [accessMessage, setAccessMessage] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!currentUser) {
      setAccessState("checking");
      setAccessMessage("");
      return;
    }

    let active = true;
    setAccessState("checking");
    void (async () => {
      try {
        const token = await currentUser.getIdToken();
        const response = await fetch("/api/admin/config", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        const result = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        if (!response.ok) {
          if (active) {
            setAccessMessage(
              result.error ??
                "This account is not authorized to access the admin console.",
            );
            setAccessState("denied");
          }
          return;
        }
        if (active) setAccessState("allowed");
      } catch {
        if (active) {
          setAccessMessage(
            "We couldn’t verify admin access. Check your connection and try again.",
          );
          setAccessState("denied");
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [currentUser]);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [pathname]);

  async function handleSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSigningIn(true);
    setLoginError("");
    try {
      await signInWithEmailAndPassword(auth, loginEmail.trim(), loginPassword);
      setLoginPassword("");
    } catch {
      setLoginError(
        "That email address and password combination is not correct. Please try again.",
      );
    } finally {
      setSigningIn(false);
    }
  }

  async function handleSignOut() {
    await signOut(auth);
    setMobileNavOpen(false);
  }

  const activeHref = useMemo(() => {
    const match = [...navigation]
      .sort((a, b) => b.href.length - a.href.length)
      .find((item) =>
        item.exact ? pathname === item.href : pathname.startsWith(item.href),
      );
    return match?.href ?? null;
  }, [pathname]);

  if (authLoading) {
    return (
      <div className="qlx-admin grid min-h-screen place-items-center bg-[#f4f7fb] px-4 text-sm text-slate-500">
        <div className="flex items-center gap-3">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-[#075b9d]" />
          Verifying admin session…
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="qlx-admin grid min-h-screen place-items-center bg-[#f4f7fb] px-4 py-10">
        <div className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_20px_70px_rgba(20,38,61,.08)]">
          <div className="border-b border-slate-100 px-7 pb-6 pt-8 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#eaf3f8] text-[#075b9d]">
              <AdminIcon name="shield" className="h-7 w-7" />
            </div>
            <h1 className="mt-5 text-xl font-bold text-slate-900">
              Admin sign-in
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Use your QuiloxWallet administrator credentials to open the admin
              console.
            </p>
          </div>

          <form onSubmit={handleSignIn} className="space-y-4 px-7 py-6">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-600">
                Email address
              </span>
              <input
                type="email"
                name="email"
                value={loginEmail}
                onChange={(event) => setLoginEmail(event.target.value)}
                autoComplete="email"
                required
                placeholder="admin@example.com"
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#075b9d] focus:bg-white focus:ring-2 focus:ring-[#075b9d]/15"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-600">
                Password
              </span>
              <input
                type="password"
                name="password"
                value={loginPassword}
                onChange={(event) => setLoginPassword(event.target.value)}
                autoComplete="current-password"
                required
                placeholder="••••••••"
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#075b9d] focus:bg-white focus:ring-2 focus:ring-[#075b9d]/15"
              />
            </label>

            {loginError ? (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium leading-5 text-rose-700"
              >
                <AdminIcon
                  name="close"
                  className="mt-0.5 h-3.5 w-3.5 shrink-0"
                />
                {loginError}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={signingIn}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#075b9d] px-5 text-sm font-semibold text-white transition hover:bg-[#064c82] active:scale-[.98] disabled:opacity-60"
            >
              <AdminIcon name="lock" className="h-4 w-4" />
              {signingIn ? "Signing in…" : "Sign in to console"}
            </button>

            <p className="pt-1 text-center text-[11px] leading-5 text-slate-400">
              Access is restricted to authorized administrator accounts.
            </p>
          </form>
        </div>
      </div>
    );
  }

  if (accessState === "checking") {
    return (
      <div className="qlx-admin grid min-h-screen place-items-center bg-[#f4f7fb] px-4 text-sm text-slate-500">
        <div className="flex items-center gap-3">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-[#075b9d]" />
          Verifying administrator access…
        </div>
      </div>
    );
  }

  if (accessState === "denied") {
    return (
      <div className="qlx-admin grid min-h-screen place-items-center bg-[#f4f7fb] px-4 py-10">
        <section className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_20px_70px_rgba(20,38,61,.08)]">
          <div className="px-7 pb-6 pt-8 text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-amber-50 text-amber-600">
              <AdminIcon name="shield" className="h-7 w-7" />
            </span>
            <h1 className="mt-5 text-xl font-bold text-slate-900">
              Admin access unavailable
            </h1>
            <p className="mt-2 break-words text-sm leading-6 text-slate-500">
              {accessMessage}
            </p>
            <p className="mt-3 break-all text-xs font-semibold text-slate-700">
              {currentUser.email}
            </p>
          </div>
          <div className="border-t border-slate-100 bg-slate-50/70 px-7 py-5">
            <p className="text-center text-[11px] leading-5 text-slate-500">
              Admin access requires a verified account that the owner has
              authorized for the console.
            </p>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-[.98]"
            >
              <AdminIcon name="logout" className="h-4 w-4" />
              Sign out and switch account
            </button>
          </div>
        </section>
      </div>
    );
  }

  const adminLabel = currentUser.displayName || "Administrator";

  return (
    <div className="qlx-admin min-h-screen bg-[#f4f7fb] text-[#172334]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[252px] flex-col bg-[#111f2d] text-white md:flex">
        <div className="flex h-[76px] items-center gap-3 border-b border-white/10 px-6">
          <Image
            src="/quilox.png"
            alt=""
            width={40}
            height={40}
            className="h-10 w-10 rounded-xl object-cover"
          />
          <div>
            <p className="text-sm font-bold tracking-wide">QuiloxWallet</p>
            <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[.17em] text-slate-400">
              Admin console
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-6">
          <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[.16em] text-slate-500">
            Workspace
          </p>
          {navigation.map((item) => {
            const active = item.href === activeHref;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`group relative flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition ${
                  active
                    ? "bg-[#1d394f] text-white shadow-sm"
                    : "text-slate-400 hover:bg-white/[.06] hover:text-white"
                }`}
              >
                <span
                  className={`absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-full bg-[#4aa3e0] transition-opacity ${
                    active ? "opacity-100" : "opacity-0"
                  }`}
                />
                <AdminIcon name={item.icon} className="h-[18px] w-[18px]" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="mb-3 flex items-center gap-3 px-2">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-[#27445b] text-xs font-bold text-white">
              {initials(adminLabel || currentUser.email || "A")}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-white">
                {adminLabel}
              </p>
              <p className="truncate text-[10px] text-slate-400">
                {currentUser.email}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex h-10 w-full items-center gap-3 rounded-xl px-3 text-xs font-semibold text-slate-400 transition hover:bg-white/[.06] hover:text-white"
          >
            <AdminIcon name="logout" className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </aside>

      <div className="md:ml-[252px]">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
          <FestiveLights />
          <div className="mx-auto flex min-h-[76px] max-w-[1440px] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-9">
            <div className="min-w-0">
              <div className="flex items-center gap-2 md:hidden">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#eaf3f8] text-[#075b9d]">
                  <AdminIcon name="shield" className="h-4 w-4" />
                </span>
                <span className="text-xs font-bold text-slate-900">
                  QuiloxWallet Admin
                </span>
              </div>
              <p className="hidden text-[10px] font-bold uppercase tracking-[.15em] text-[#075b9d] md:block">
                Admin console
              </p>
              <h1 className="mt-1 truncate text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                {titleForPath(pathname)}
              </h1>
              <p className="mt-0.5 hidden truncate text-xs text-slate-500 lg:block">
                {descriptionForPath(pathname)}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() =>
                  window.dispatchEvent(new Event(ADMIN_REFRESH_EVENT))
                }
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 sm:px-4"
              >
                <AdminIcon name="refresh" className="h-4 w-4" />
                <span className="hidden sm:inline">Refresh</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileNavOpen((open) => !open)}
                aria-expanded={mobileNavOpen}
                aria-controls="admin-mobile-nav"
                aria-label={
                  mobileNavOpen
                    ? "Close admin navigation"
                    : "Open admin navigation"
                }
                className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 active:scale-95 md:hidden"
              >
                <AdminIcon
                  name={mobileNavOpen ? "close" : "menu"}
                  className="h-5 w-5"
                />
              </button>
              <span className="hidden h-10 w-10 place-items-center rounded-full bg-[#eaf3f8] text-xs font-bold text-[#075b9d] ring-1 ring-inset ring-[#075b9d]/10 sm:grid">
                {initials(adminLabel || currentUser.email || "A")}
              </span>
            </div>
          </div>

          {mobileNavOpen ? (
            <nav
              id="admin-mobile-nav"
              className="border-t border-slate-100 bg-white px-3 pb-3 pt-2 md:hidden"
            >
              <div className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-3">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-[#eaf3f8] text-xs font-bold text-[#075b9d] ring-1 ring-inset ring-[#075b9d]/10">
                  {initials(adminLabel || currentUser.email || "A")}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-800">
                    {adminLabel}
                  </p>
                  <p className="truncate text-[11px] text-slate-500">
                    {currentUser.email}
                  </p>
                </div>
              </div>
              <div className="mt-2 space-y-1">
                {navigation.map((item) => {
                  const active = item.href === activeHref;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition active:scale-[.99] ${
                        active
                          ? "bg-[#eaf3f8] text-[#075b9d]"
                          : "text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      <AdminIcon
                        name={item.icon}
                        className="h-[18px] w-[18px]"
                      />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="mt-2 flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"
              >
                <AdminIcon name="logout" className="h-[18px] w-[18px]" />
                Sign out
              </button>
            </nav>
          ) : null}
        </header>

        <main className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-9">
          {children}
        </main>
      </div>
    </div>
  );
}
