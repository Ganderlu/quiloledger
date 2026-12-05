"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { usePathname } from "next/navigation";

// Tawk.to widget identifier (property/widget).
const TAWK_WIDGET_ID = "6b141a7760929a3cfe631004/1k938epat";
const TAWK_POSITION_KEY = "quiloxwallet-tawk-position";
const LAUNCHER_SIZE = 56;
const EDGE_GAP = 12;

type LauncherPosition = { x: number; y: number };
type DragState = LauncherPosition & {
  pointerId: number;
  startX: number;
  startY: number;
  moved: boolean;
};

type TawkApi = {
  onLoad?: () => void;
  onChatMaximized?: () => void;
  onChatMinimized?: () => void;
  isChatMaximized?: () => boolean;
  maximize?: () => void;
};

declare global {
  interface Window {
    Tawk_API?: TawkApi;
    Tawk_LoadStart?: Date;
  }
}

function bottomGap() {
  return window.matchMedia("(max-width: 639px)").matches ? 88 : 24;
}

function clampPosition(position: LauncherPosition): LauncherPosition {
  return {
    x: Math.min(
      Math.max(EDGE_GAP, position.x),
      Math.max(EDGE_GAP, window.innerWidth - LAUNCHER_SIZE - EDGE_GAP),
    ),
    y: Math.min(
      Math.max(EDGE_GAP, position.y),
      Math.max(EDGE_GAP, window.innerHeight - LAUNCHER_SIZE - EDGE_GAP),
    ),
  };
}

function getDefaultPosition(): LauncherPosition {
  return clampPosition({
    x: window.innerWidth - LAUNCHER_SIZE - EDGE_GAP,
    y: window.innerHeight - LAUNCHER_SIZE - bottomGap(),
  });
}

function getSavedPosition(): LauncherPosition {
  try {
    const saved = localStorage.getItem(TAWK_POSITION_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as Partial<LauncherPosition>;
      if (typeof parsed.x === "number" && typeof parsed.y === "number") {
        return clampPosition(parsed as LauncherPosition);
      }
    }
  } catch {
    // Ignore unavailable storage or invalid saved positions.
  }
  return getDefaultPosition();
}

/**
 * Loads Tawk.to site-wide and provides a draggable launcher for its chat.
 */
export default function TawkToChat() {
  const pathname = usePathname();
  const [position, setPosition] = useState<LauncherPosition | null>(null);
  const [widgetLoaded, setWidgetLoaded] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const dragRef = useRef<DragState | null>(null);
  const suppressClickRef = useRef(false);

  useEffect(() => {
    if (!widgetLoaded) return;
    const frame = window.requestAnimationFrame(() => {
      setChatOpen(Boolean(window.Tawk_API?.isChatMaximized?.()));
    });
    return () => window.cancelAnimationFrame(frame);
  }, [pathname, widgetLoaded]);

  useEffect(() => {
    if (!widgetLoaded) return;
    const interval = window.setInterval(() => {
      const isOpen = Boolean(window.Tawk_API?.isChatMaximized?.());
      setChatOpen((current) => (current === isOpen ? current : isOpen));
    }, 750);
    return () => window.clearInterval(interval);
  }, [widgetLoaded]);

  useEffect(() => {
    let launcherStyleObserver: MutationObserver | null = null;
    let observedLauncher: HTMLIFrameElement | null = null;

    const hideNativeLauncher = () => {
      const nativeLauncher =
        document.querySelector<HTMLIFrameElement>("#min-widget iframe");
      if (!nativeLauncher) return;
      if (nativeLauncher !== observedLauncher) {
        launcherStyleObserver?.disconnect();
        observedLauncher = nativeLauncher;
        launcherStyleObserver = new MutationObserver(hideNativeLauncher);
        launcherStyleObserver.observe(nativeLauncher, {
          attributes: true,
          attributeFilter: ["style"],
        });
      }
      if (
        nativeLauncher.style.getPropertyValue("opacity") !== "0" ||
        nativeLauncher.style.getPropertyPriority("opacity") !== "important"
      ) {
        nativeLauncher.style.setProperty("opacity", "0", "important");
      }
      if (
        nativeLauncher.style.getPropertyValue("pointer-events") !== "none" ||
        nativeLauncher.style.getPropertyPriority("pointer-events") !==
          "important"
      ) {
        nativeLauncher.style.setProperty("pointer-events", "none", "important");
      }
    };

    const styleId = "quilox-tawk-launcher-style";
    if (!document.getElementById(styleId)) {
      const style = document.createElement("style");
      style.id = styleId;
      style.textContent =
        "#min-widget iframe{opacity:0!important;pointer-events:none!important}#chat-bubble{display:none!important}";
      document.head.appendChild(style);
    }

    const api = (window.Tawk_API = window.Tawk_API ?? {});
    const onLoad = () => {
      hideNativeLauncher();
      setPosition(getSavedPosition());
      setWidgetLoaded(true);
    };
    api.onLoad = onLoad;
    api.onChatMaximized = () => setChatOpen(true);
    api.onChatMinimized = () => {
      hideNativeLauncher();
      setChatOpen(false);
    };

    const widgetObserver = new MutationObserver(hideNativeLauncher);
    widgetObserver.observe(document.body, {
      childList: true,
      subtree: true,
    });
    hideNativeLauncher();

    if (typeof api.maximize === "function") {
      onLoad();
    } else if (!document.getElementById("tawk-widget-script")) {
      window.Tawk_LoadStart = new Date();

      const script = document.createElement("script");
      const firstScript = document.getElementsByTagName("script")[0];

      script.id = "tawk-widget-script";
      script.async = true;
      script.src = `https://embed.tawk.to/${TAWK_WIDGET_ID}`;
      script.charset = "UTF-8";
      script.setAttribute("crossorigin", "*");

      firstScript.parentNode?.insertBefore(script, firstScript);
    }

    const handleResize = () => {
      setPosition((current) => (current ? clampPosition(current) : current));
    };
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      widgetObserver.disconnect();
      launcherStyleObserver?.disconnect();
    };
  }, []);

  function handlePointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 || !position) return;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      x: position.x,
      y: position.y,
      moved: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: PointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;

    drag.moved = true;
    setPosition(clampPosition({ x: drag.x + dx, y: drag.y + dy }));
  }

  function handlePointerUp(event: PointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;

    if (!drag.moved) return;

    const current = clampPosition({
      x: drag.x + event.clientX - drag.startX,
      y: drag.y + event.clientY - drag.startY,
    });
    const snapped = {
      x:
        current.x + LAUNCHER_SIZE / 2 < window.innerWidth / 2
          ? EDGE_GAP
          : window.innerWidth - LAUNCHER_SIZE - EDGE_GAP,
      y:
        current.y + LAUNCHER_SIZE / 2 < window.innerHeight / 2
          ? EDGE_GAP
          : window.innerHeight - LAUNCHER_SIZE - bottomGap(),
    };
    const safePosition = clampPosition(snapped);
    setPosition(safePosition);
    suppressClickRef.current = true;
    try {
      localStorage.setItem(TAWK_POSITION_KEY, JSON.stringify(safePosition));
    } catch {
      // The launcher remains draggable when storage is unavailable.
    }
  }

  if (!widgetLoaded || !position || chatOpen) return null;

  return (
    <button
      type="button"
      aria-label="Open live support chat. Drag to move this button to another corner."
      title="Drag to move support"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onClick={() => {
        if (suppressClickRef.current) {
          suppressClickRef.current = false;
          return;
        }
        const maximize = window.Tawk_API?.maximize;
        if (maximize) {
          setChatOpen(true);
          maximize();
        }
      }}
      className="fixed z-[2000000001] grid h-14 w-14 touch-none cursor-grab place-items-center rounded-full bg-[#050607] text-white shadow-[0_8px_24px_rgba(0,0,0,0.3)] transition-transform hover:scale-105 active:cursor-grabbing active:scale-95"
      style={{ left: position.x, top: position.y }}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        className="h-7 w-7"
      >
        <path
          d="M20 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 20l.9-4.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="8.5" cy="11.5" r="1" fill="currentColor" />
        <circle cx="12" cy="11.5" r="1" fill="currentColor" />
        <circle cx="15.5" cy="11.5" r="1" fill="currentColor" />
      </svg>
    </button>
  );
}
