"use client";

import { useEffect } from "react";

// Tawk.to widget identifier (property/widget).
const TAWK_WIDGET_ID = "6b141a7760929a3cfe631004/1k938epat";

declare global {
  interface Window {
    Tawk_API?: Record<string, unknown>;
    Tawk_LoadStart?: Date;
  }
}

/**
 * Loads the Tawk.to chat widget on every page.
 * The script is injected only on the client and only once
 * (guarded by an element id to avoid duplicate injection on re-mounts).
 */
export default function TawkToChat() {
  useEffect(() => {
    // Avoid injecting the widget twice (e.g. HMR / re-mounts).
    if (document.getElementById("tawk-widget-script")) return;

    window.Tawk_API = window.Tawk_API ?? {};
    window.Tawk_LoadStart = new Date();

    const s1 = document.createElement("script");
    const s0 = document.getElementsByTagName("script")[0];

    s1.id = "tawk-widget-script";
    s1.async = true;
    s1.src = `https://embed.tawk.to/${TAWK_WIDGET_ID}`;
    s1.charset = "UTF-8";
    s1.setAttribute("crossorigin", "*");

    s0.parentNode?.insertBefore(s1, s0);
  }, []);

  return null;
}
