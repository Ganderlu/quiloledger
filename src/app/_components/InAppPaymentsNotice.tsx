"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

/** Company shown in the notice signature. */
const COMPANY_NAME = "QuiloxWallet";

/** Detects the client after hydration without calling setState in an effect. */
const subscribeToNothing = () => () => {};

/**
 * Formal in-app payments notice shown right after the festive greeting is
 * dismissed. Rendered through a portal so the dashboard's dark-mode surface
 * overrides never repaint its light document styling.
 */
export function InAppPaymentsNotice({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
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

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="in-app-notice-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[110] flex items-center justify-center overflow-y-auto bg-black/60 px-4 py-8 backdrop-blur-md"
    >
      <div
        className="qlx-greeting-pop relative w-full max-w-[644px] overflow-hidden rounded-[10px] shadow-[0_30px_80px_rgba(0,0,0,.45)]"
        style={{ backgroundColor: "#f3f3f0" }}
      >
        {/* Left accent bar */}
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-[10px] bg-[#00a651]"
        />

        <div className="px-6 py-7 sm:px-10 sm:py-9">
          <h2
            id="in-app-notice-title"
            className="text-[15.5px] font-bold uppercase leading-snug tracking-[0.03em] text-[#1c1c1c] sm:text-[19px]"
          >
            Important Notice: In-App Payments Only
          </h2>

          <div className="mt-5 space-y-1 text-[14.5px] leading-[1.6] text-[#2b2b2b] sm:text-[16px]">
            <p>Dear User,</p>
            <p>
              For your security and convenience, please be aware that{" "}
              <strong className="font-bold text-[#141414]">
                all payments must be completed within the wallet
              </strong>
              .
            </p>
            <p>
              Transactions processed outside of this wallet are not protected by
              our platform&apos;s safeguards and{" "}
              <strong className="font-bold text-[#141414]">
                will be at your own risk.
              </strong>
            </p>
            <p>
              We cannot assist with, verify or secure payments made through any
              third party channel.
            </p>
            <p className="pt-4">
              Thank you for your cooperation and understanding.
            </p>
            <p className="pt-4">
              Best regards,
              <br />
              The {COMPANY_NAME} Team
            </p>
          </div>

          <div className="mt-7 flex justify-end">
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              className="rounded-md px-3 py-2 text-[15px] font-bold uppercase tracking-[0.16em] text-[#00a651] transition hover:bg-[#00a651]/10 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00a651]"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
