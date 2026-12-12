"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

/** Company shown in the greeting copy. */
const COMPANY_NAME = "QuiloxWallet";

/** Detects the client after hydration without calling setState in an effect. */
const subscribeToNothing = () => () => {};

/** Snow sparkles scattered across the card (position, size, animation delay). */
const SPARKLES: { left: string; top: string; size: number; delay: string }[] = [
  { left: "10%", top: "22%", size: 3, delay: "0s" },
  { left: "22%", top: "42%", size: 2, delay: ".8s" },
  { left: "16%", top: "66%", size: 4, delay: "1.6s" },
  { left: "34%", top: "16%", size: 2, delay: ".4s" },
  { left: "50%", top: "30%", size: 3, delay: "1.2s" },
  { left: "68%", top: "20%", size: 2, delay: ".2s" },
  { left: "82%", top: "36%", size: 4, delay: "1s" },
  { left: "88%", top: "60%", size: 3, delay: "1.9s" },
  { left: "72%", top: "74%", size: 2, delay: ".6s" },
  { left: "26%", top: "82%", size: 3, delay: "2.2s" },
];

function capitalize(value: string): string {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/**
 * Festive season greeting shown to a user right after they sign in.
 * Rendered through a portal so it is never affected by the dashboard's
 * dark-mode surface overrides.
 */
export function FestiveGreetingModal({
  open,
  onClose,
  name,
}: {
  open: boolean;
  onClose: () => void;
  name?: string | null;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const mounted = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!mounted || !open) return null;

  const displayName = capitalize((name ?? "").trim()) || "there";
  const initial = displayName.charAt(0).toUpperCase();

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="festive-greeting-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/70 px-4 py-8 backdrop-blur-md"
    >
      <div className="qlx-greeting-pop relative w-full max-w-[368px] overflow-hidden rounded-[26px] bg-[linear-gradient(180deg,#c8261d_0%,#b71f1a_44%,#8c1b16_60%,#123a2b_100%)] shadow-[0_30px_80px_rgba(0,0,0,.55)]">
        {/* Lace/scalloped top edge */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[13px]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 12px 0, #ffffff 12px, transparent 12.4px)",
            backgroundSize: "24px 13px",
            backgroundRepeat: "repeat-x",
          }}
        />

        {/* Snow sparkles */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
        >
          {SPARKLES.map((sparkle, index) => (
            <span
              key={index}
              className="qlx-twinkle absolute rounded-full bg-white"
              style={{
                left: sparkle.left,
                top: sparkle.top,
                width: sparkle.size,
                height: sparkle.size,
                animationDelay: sparkle.delay,
              }}
            />
          ))}
        </div>

        {/* Close button */}
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close greeting"
          className="absolute right-3 top-3 z-20 grid h-8 w-8 place-items-center rounded-full bg-black/25 text-white/90 backdrop-blur-sm transition hover:bg-black/40 active:scale-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>

        {/* Content */}
        <div className="relative px-7 pb-8 pt-[62px] text-center">
          {/* Monogram with Santa hat */}
          <div className="relative mx-auto mb-5 h-24 w-24">
            <div className="pointer-events-none absolute -top-[52px] left-1/2 w-[80px] -translate-x-[38%] drop-shadow-[0_6px_10px_rgba(0,0,0,.28)]">
              <svg
                aria-hidden="true"
                viewBox="0 0 120 104"
                className="h-[70px] w-[80px]"
                fill="none"
              >
                <path
                  d="M22 80 C38 50 64 22 94 18 C90 36 84 56 90 80 Z"
                  fill="#d4231c"
                />
                <circle cx="97" cy="20" r="15" fill="#ffffff" />
                <circle cx="92" cy="18" r="6" fill="#eef1f4" />
                <path
                  d="M16 74 h74 a13 13 0 0 1 0 26 H16 a13 13 0 0 1 0-26 Z"
                  fill="#ffffff"
                />
                <path
                  d="M16 88 h74 a13 13 0 0 0 0-2 H16 a13 13 0 0 0 0 2 Z"
                  fill="#e9edf1"
                />
              </svg>
            </div>

            <div className="relative grid h-24 w-24 place-items-center rounded-full bg-white shadow-[0_12px_30px_rgba(0,0,0,.28)] ring-1 ring-white/50">
              <span className="font-serif text-[44px] font-bold leading-none text-[#c8261d]">
                {initial}
              </span>
            </div>
          </div>

          <p className="text-[11px] font-semibold uppercase tracking-[0.34em] text-white/85">
            Season&apos;s Greetings
          </p>

          <h2
            id="festive-greeting-title"
            className="mt-3 font-serif text-[27px] font-bold leading-[1.15] text-white"
          >
            Happy Festive Season,
            <br />
            {displayName}!
          </h2>

          <p className="mx-auto mt-4 max-w-[300px] text-[13.5px] leading-6 text-white/85">
            The most wonderful time of the year is here! From all of us at{" "}
            {COMPANY_NAME}, thank you for being part of our family. Wishing you
            joy, peace and a prosperous season ahead.
          </p>

          <p className="mt-4 font-serif text-[14px] italic text-white/80">
            With love, the {COMPANY_NAME} Team
          </p>

          <button
            type="button"
            onClick={onClose}
            className="mt-6 inline-flex h-[56px] w-full max-w-[240px] items-center justify-center rounded-full bg-white text-[16px] font-bold text-[#c8261d] shadow-[0_12px_26px_rgba(0,0,0,.22)] transition hover:bg-[#fdf6f5] active:scale-[.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
          >
            Thank you! 🎁
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
