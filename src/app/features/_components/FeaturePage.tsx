import Link from "next/link";
import type { ReactNode } from "react";

export type FeatureIconName =
  | "trending"
  | "bell"
  | "star"
  | "globe"
  | "shield"
  | "lock"
  | "key"
  | "check"
  | "swap"
  | "bolt"
  | "gauge"
  | "layers"
  | "stack"
  | "clock";

export function FeatureIcon({
  name,
  className = "h-5 w-5",
}: {
  name: FeatureIconName;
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
    case "trending":
      return (
        <svg {...props}>
          <path d="m3 17 5-5 4 4 8-8" />
          <path d="M15 8h5v5" />
        </svg>
      );
    case "bell":
      return (
        <svg {...props}>
          <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
          <path d="M10 21h4" />
        </svg>
      );
    case "star":
      return (
        <svg {...props}>
          <path d="m12 3.6 2.6 5.3 5.8.9-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.6 9.8l5.8-.9L12 3.6Z" />
        </svg>
      );
    case "globe":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
        </svg>
      );
    case "shield":
      return (
        <svg {...props}>
          <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case "lock":
      return (
        <svg {...props}>
          <rect x="4" y="10" width="16" height="11" rx="2" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3" />
        </svg>
      );
    case "key":
      return (
        <svg {...props}>
          <circle cx="8" cy="12" r="3.5" />
          <path d="M11.5 12H20m-3 0v3.2m-2.8-3.2v2.2" />
        </svg>
      );
    case "check":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="m8.5 12 2.4 2.4L15.6 9.7" />
        </svg>
      );
    case "swap":
      return (
        <svg {...props}>
          <path d="M4 7h14m0 0-3-3m3 3-3 3M20 17H6m0 0 3-3m-3 3 3 3" />
        </svg>
      );
    case "bolt":
      return (
        <svg {...props}>
          <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" />
        </svg>
      );
    case "gauge":
      return (
        <svg {...props}>
          <path d="M4 18a9 9 0 1 1 16 0" />
          <path d="m12 14 3.6-3.6" />
          <circle cx="12" cy="15" r="1.4" />
        </svg>
      );
    case "layers":
      return (
        <svg {...props}>
          <path d="m12 3 9 5-9 5-9-5 9-5Z" />
          <path d="m3 13 9 5 9-5" />
        </svg>
      );
    case "stack":
      return (
        <svg {...props}>
          <ellipse cx="12" cy="6" rx="7" ry="3" />
          <path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6" />
          <path d="M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" />
        </svg>
      );
    case "clock":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3.2 2" />
        </svg>
      );
    default:
      return null;
  }
}

export type FeatureCtaLink = { label: string; href: string };

export function FeatureHero({
  eyebrow,
  title,
  description,
  primary,
  secondary,
  aside,
}: {
  eyebrow: string;
  title: string;
  description: string;
  primary: FeatureCtaLink;
  secondary: FeatureCtaLink;
  aside?: ReactNode;
}) {
  return (
    <div className="relative overflow-hidden rounded-[2rem] border border-zinc-200 bg-white px-6 py-12 shadow-sm dark:border-zinc-800 dark:bg-zinc-950 sm:px-10 lg:px-12">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 -top-40 h-96 w-96 rounded-full bg-blue-500/10 blur-3xl dark:bg-blue-500/15" />
        <div className="absolute -bottom-48 -right-48 h-[28rem] w-[28rem] rounded-full bg-emerald-500/10 blur-3xl dark:bg-emerald-500/15" />
      </div>

      <div
        className={
          aside
            ? "relative grid items-center gap-10 lg:grid-cols-[1.15fr_1fr]"
            : "relative"
        }
      >
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-300">
            <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            {eyebrow}
          </span>
          <h1 className="mt-4 text-balance text-4xl font-semibold tracking-tight text-zinc-950 dark:text-white sm:text-5xl">
            {title}
          </h1>
          <p className="mt-4 max-w-xl text-pretty text-base leading-7 text-zinc-600 dark:text-zinc-300 sm:text-lg">
            {description}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href={primary.href}
              className="inline-flex h-12 items-center justify-center rounded-full bg-blue-700 px-8 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
            >
              {primary.label}
            </Link>
            <Link
              href={secondary.href}
              className="inline-flex h-12 items-center justify-center rounded-full border border-zinc-300 px-8 text-sm font-semibold text-zinc-950 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:text-white dark:hover:bg-white/10"
            >
              {secondary.label}
            </Link>
          </div>
        </div>

        {aside ? (
          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            {aside}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="mx-auto max-w-3xl text-center">
      <span className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-700 dark:text-blue-300">
        {eyebrow}
      </span>
      <h2 className="mt-3 text-balance text-3xl font-semibold tracking-tight text-zinc-950 dark:text-white sm:text-4xl">
        {title}
      </h2>
      {description ? (
        <p className="mt-4 text-pretty text-sm leading-6 text-zinc-600 dark:text-zinc-300 sm:text-base sm:leading-7">
          {description}
        </p>
      ) : null}
    </div>
  );
}

export function HighlightCard({
  icon,
  title,
  body,
}: {
  icon: FeatureIconName;
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm transition-colors hover:border-blue-200 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-blue-500/40">
      <span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
        <FeatureIcon name={icon} />
      </span>
      <h3 className="mt-4 text-base font-semibold text-zinc-950 dark:text-white">
        {title}
      </h3>
      <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-300">
        {body}
      </p>
    </div>
  );
}

export function StepList({
  steps,
}: {
  steps: { title: string; body: string }[];
}) {
  return (
    <ol className="grid gap-4 sm:grid-cols-3">
      {steps.map((step, index) => (
        <li
          key={step.title}
          className="relative rounded-2xl border border-zinc-200 bg-zinc-50 p-5 dark:border-zinc-800 dark:bg-black"
        >
          <span className="grid h-9 w-9 place-items-center rounded-full bg-blue-700 text-sm font-semibold text-white">
            {index + 1}
          </span>
          <h3 className="mt-4 text-base font-semibold text-zinc-950 dark:text-white">
            {step.title}
          </h3>
          <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-300">
            {step.body}
          </p>
        </li>
      ))}
    </ol>
  );
}

export function FeatureCta({
  title,
  description,
  primary,
  secondary,
}: {
  title: string;
  description: string;
  primary: FeatureCtaLink;
  secondary: FeatureCtaLink;
}) {
  return (
    <section className="mt-16">
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-blue-700 via-indigo-700 to-emerald-600 px-6 py-12 text-center sm:px-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-white/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -right-20 h-80 w-80 rounded-full bg-emerald-300/20 blur-3xl"
        />
        <div className="relative">
          <h2 className="text-balance text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            {title}
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-pretty text-sm leading-6 text-white/85 sm:text-base sm:leading-7">
            {description}
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href={primary.href}
              className="inline-flex h-12 items-center justify-center rounded-full bg-white px-8 text-sm font-semibold text-blue-800 transition-colors hover:bg-white/90"
            >
              {primary.label}
            </Link>
            <Link
              href={secondary.href}
              className="inline-flex h-12 items-center justify-center rounded-full border border-white/40 px-8 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              {secondary.label}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export function FeatureMain({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-12 sm:py-16">
      {children}
    </main>
  );
}
