"use client";

import { useEffect, useRef } from "react";
import { auth } from "@/lib/firebase";

/** Broadcast by the shell when an administrator presses the refresh control. */
export const ADMIN_REFRESH_EVENT = "qlx-admin-refresh";

/** Lets a page reload its own data when the shell refresh control is pressed. */
export function useAdminRefresh(handler: () => void) {
  const handlerRef = useRef(handler);

  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    const listener = () => handlerRef.current();
    window.addEventListener(ADMIN_REFRESH_EVENT, listener);
    return () => window.removeEventListener(ADMIN_REFRESH_EVENT, listener);
  }, []);
}

export class AdminRequestError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "AdminRequestError";
    this.status = status;
  }
}

/**
 * Calls an admin API route with the signed-in administrator's ID token.
 * Throws an AdminRequestError carrying the HTTP status for friendly handling.
 */
export async function adminRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const user = auth.currentUser;
  if (!user) {
    throw new AdminRequestError(
      "Your session has ended. Please sign in again.",
      401,
    );
  }

  const token = await user.getIdToken();
  const response = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...init.headers,
    },
    cache: "no-store",
  });

  const result = (await response.json().catch(() => ({}))) as {
    error?: string;
  };
  if (!response.ok) {
    throw new AdminRequestError(
      result.error ?? "The request could not be completed.",
      response.status,
    );
  }
  return result as T;
}

export function toErrorMessage(
  caught: unknown,
  fallback = "Something went wrong. Please try again.",
) {
  return caught instanceof Error && caught.message ? caught.message : fallback;
}

export function formatDate(value: string | number | null | undefined) {
  const date = toDate(value);
  if (!date) return "—";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatDateTime(value: string | number | null | undefined) {
  const date = toDate(value);
  if (!date) return "—";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function timeAgo(value: string | number | null | undefined) {
  const date = toDate(value);
  if (!date) return "—";
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(value);
}

function toDate(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatNumber(value: number | null | undefined) {
  if (value === null || value === undefined || Number.isNaN(value)) return "0";
  return value.toLocaleString("en-US");
}

export function formatAmount(
  value: string | number | null | undefined,
  max = 6,
) {
  const numeric = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numeric)) return typeof value === "string" ? value : "—";
  return numeric.toLocaleString("en-US", { maximumFractionDigits: max });
}

export function initials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "?"
  );
}

export function shortId(value: string, size = 8) {
  if (value.length <= size) return value;
  return `${value.slice(0, size)}…`;
}

export function shortAddress(value: string) {
  if (value.length <= 14) return value;
  return `${value.slice(0, 6)}…${value.slice(-4)}`;
}

export async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    return false;
  }
}
