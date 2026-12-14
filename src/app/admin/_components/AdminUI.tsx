"use client";

import type { ReactNode } from "react";
import AdminIcon, { type AdminIconName } from "./AdminIcon";

export type Tone = "blue" | "emerald" | "amber" | "rose" | "slate";

const toneStyles: Record<
  Tone,
  { bg: string; text: string; border: string; dot: string }
> = {
  blue: {
    bg: "bg-blue-50",
    text: "text-blue-700",
    border: "border-blue-200",
    dot: "bg-blue-500",
  },
  emerald: {
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
    dot: "bg-emerald-500",
  },
  amber: {
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
    dot: "bg-amber-500",
  },
  rose: {
    bg: "bg-rose-50",
    text: "text-rose-600",
    border: "border-rose-200",
    dot: "bg-rose-500",
  },
  slate: {
    bg: "bg-slate-100",
    text: "text-slate-600",
    border: "border-slate-200",
    dot: "bg-slate-400",
  },
};

export function Panel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,.04),0_14px_40px_-24px_rgba(16,24,40,.28)] ring-1 ring-slate-900/[.02] ${className}`}
    >
      {children}
    </section>
  );
}

export function PanelHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
      <div className="min-w-0">
        <h2 className="text-sm font-bold tracking-tight text-slate-900">
          {title}
        </h2>
        {description ? (
          <p className="mt-1 text-[11px] text-slate-500">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "blue",
}: {
  label: string;
  value: string;
  hint?: string;
  icon: AdminIconName;
  tone?: Tone;
}) {
  const styles = toneStyles[tone];
  return (
    <article className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,.04),0_14px_40px_-24px_rgba(16,24,40,.28)] ring-1 ring-slate-900/[.02] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_1px_2px_rgba(16,24,40,.05),0_22px_50px_-24px_rgba(16,24,40,.34)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            {label}
          </p>
          <p className="mt-3 truncate text-[28px] font-bold leading-none tracking-tight text-slate-900">
            {value}
          </p>
        </div>
        <span
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ring-1 ring-inset ring-black/[.04] transition group-hover:scale-[1.04] ${styles.bg} ${styles.text}`}
        >
          <AdminIcon name={icon} className="h-5 w-5" />
        </span>
      </div>
      {hint ? <p className="mt-3 text-[11px] text-slate-400">{hint}</p> : null}
    </article>
  );
}

export function StatusPill({
  label,
  tone = "slate",
  withDot = true,
}: {
  label: string;
  tone?: Tone;
  withDot?: boolean;
}) {
  const styles = toneStyles[tone];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold capitalize ring-1 ring-inset ring-black/[.04] ${styles.bg} ${styles.text}`}
    >
      {withDot ? (
        <span className={`h-1.5 w-1.5 rounded-full ${styles.dot}`} />
      ) : null}
      {label}
    </span>
  );
}

export function Notice({
  tone,
  title,
  children,
  onClose,
}: {
  tone: "error" | "success" | "warning";
  title?: string;
  children: ReactNode;
  onClose?: () => void;
}) {
  const styles =
    tone === "error"
      ? "border-rose-200 bg-rose-50 text-rose-800"
      : tone === "warning"
        ? "border-amber-200 bg-amber-50 text-amber-900"
        : "border-emerald-200 bg-emerald-50 text-emerald-800";
  const icon: AdminIconName =
    tone === "error" ? "alert" : tone === "warning" ? "alert" : "check";

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex items-start justify-between gap-4 rounded-2xl border p-4 text-xs leading-5 ${styles}`}
    >
      <div className="flex items-start gap-2.5">
        <AdminIcon name={icon} className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          {title ? <p className="text-sm font-semibold">{title}</p> : null}
          <div className={title ? "mt-1 opacity-90" : "font-medium"}>
            {children}
          </div>
        </div>
      </div>
      {onClose ? (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss"
          className="grid h-7 w-7 shrink-0 place-items-center rounded-full transition hover:bg-black/5"
        >
          <AdminIcon name="close" className="h-4 w-4" />
        </button>
      ) : null}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
}: {
  icon: AdminIconName;
  title: string;
  description?: string;
}) {
  return (
    <div className="px-6 py-14 text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-500">
        <AdminIcon name={icon} />
      </span>
      <h3 className="mt-4 text-sm font-bold text-slate-800">{title}</h3>
      {description ? (
        <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500">
          {description}
        </p>
      ) : null}
    </div>
  );
}

export function LoadingState({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-center gap-3 px-6 py-14 text-sm text-slate-500">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-[#075b9d]" />
      {label}
    </div>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder,
  className = "",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  className?: string;
}) {
  return (
    <label className={`relative block w-full ${className}`}>
      <AdminIcon
        name="search"
        className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
      />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-300 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
      />
    </label>
  );
}

export function FilterTabs<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={`rounded-lg px-3 py-2 text-[11px] font-semibold transition ${
            value === option.value
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function LoadMore({
  onClick,
  loading,
  label = "Load more",
}: {
  onClick: () => void;
  loading: boolean;
  label?: string;
}) {
  return (
    <div className="border-t border-slate-100 px-5 py-4 text-center">
      <button
        type="button"
        disabled={loading}
        onClick={onClick}
        className="h-10 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
      >
        {loading ? "Loading…" : label}
      </button>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "blue",
  busy = false,
  onConfirm,
  onCancel,
  children,
}: {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "blue" | "rose";
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  children?: ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/40 px-4 py-6 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_24px_80px_rgba(15,23,42,.28)]"
      >
        <div className="px-6 pt-6">
          <h2 className="text-base font-bold text-slate-900">{title}</h2>
          {description ? (
            <p className="mt-2 text-xs leading-5 text-slate-500">
              {description}
            </p>
          ) : null}
          {children ? <div className="mt-4">{children}</div> : null}
        </div>
        <div className="mt-5 flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/70 px-6 py-4">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="h-10 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`h-10 rounded-xl px-4 text-xs font-semibold text-white transition active:scale-[.98] disabled:opacity-60 ${
              tone === "rose"
                ? "bg-rose-600 hover:bg-rose-500"
                : "bg-[#075b9d] hover:bg-[#064c82]"
            }`}
          >
            {busy ? "Working…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function statusTone(status: string): Tone {
  switch (status) {
    case "confirmed":
    case "active":
    case "resolved":
    case "completed":
      return "emerald";
    case "pending":
    case "processing":
    case "reported":
      return "amber";
    case "rejected":
    case "failed":
    case "disabled":
      return "rose";
    default:
      return "blue";
  }
}
