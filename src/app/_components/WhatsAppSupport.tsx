"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";

// Floating WhatsApp support launcher. Mirrors the Tawk.to launcher behaviour:
// draggable, snaps to the nearest corner and remembers its position.
const SUPPORT_WHATSAPP_URL = "https://wa.me/13825957475";
const WHATSAPP_POSITION_KEY = "quiloxwallet-whatsapp-position";
const TAWK_POSITION_KEY = "quiloxwallet-tawk-position";
const LAUNCHER_SIZE = 56;
const EDGE_GAP = 12;
const STACK_GAP = 12;

type LauncherPosition = { x: number; y: number };
type DragState = LauncherPosition & {
  pointerId: number;
  startX: number;
  startY: number;
  moved: boolean;
};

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

function readTawkPosition(): LauncherPosition {
  try {
    const saved = localStorage.getItem(TAWK_POSITION_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as Partial<LauncherPosition>;
      if (typeof parsed.x === "number" && typeof parsed.y === "number") {
        return parsed as LauncherPosition;
      }
    }
  } catch {
    // Fall through to the Tawk.to default corner.
  }
  return {
    x: window.innerWidth - LAUNCHER_SIZE - EDGE_GAP,
    y: window.innerHeight - LAUNCHER_SIZE - bottomGap(),
  };
}

// Keep the WhatsApp button from sitting on top of the Tawk.to launcher by
// stacking it one slot above (or below) when they land on the same corner.
function avoidOverlap(position: LauncherPosition): LauncherPosition {
  const tawk = readTawkPosition();
  const overlapping =
    Math.abs(position.x - tawk.x) < LAUNCHER_SIZE &&
    Math.abs(position.y - tawk.y) < LAUNCHER_SIZE;
  if (!overlapping) return position;

  const above = tawk.y - (LAUNCHER_SIZE + STACK_GAP);
  const below = tawk.y + (LAUNCHER_SIZE + STACK_GAP);
  const y = above >= EDGE_GAP ? above : below;
  return clampPosition({ x: position.x, y });
}

function getDefaultPosition(): LauncherPosition {
  const tawk = readTawkPosition();
  return avoidOverlap(
    clampPosition({
      x: window.innerWidth - LAUNCHER_SIZE - EDGE_GAP,
      y: tawk.y - (LAUNCHER_SIZE + STACK_GAP),
    }),
  );
}

function getSavedPosition(): LauncherPosition {
  try {
    const saved = localStorage.getItem(WHATSAPP_POSITION_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as Partial<LauncherPosition>;
      if (typeof parsed.x === "number" && typeof parsed.y === "number") {
        return avoidOverlap(clampPosition(parsed as LauncherPosition));
      }
    }
  } catch {
    // Ignore unavailable storage or invalid saved positions.
  }
  return getDefaultPosition();
}

/**
 * Floating, draggable WhatsApp support launcher, styled to pair with the
 * Tawk.to live chat launcher.
 */
export default function WhatsAppSupport() {
  const [position, setPosition] = useState<LauncherPosition | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const suppressClickRef = useRef(false);

  useEffect(() => {
    // Read the saved position after mount only, so the server render (and the
    // first client render) stay identical and hydration never mismatches.
    const frame = window.requestAnimationFrame(() =>
      setPosition(getSavedPosition()),
    );
    const handleResize = () => {
      setPosition((current) => (current ? clampPosition(current) : current));
    };
    window.addEventListener("resize", handleResize);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", handleResize);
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
    const safePosition = avoidOverlap(clampPosition(snapped));
    setPosition(safePosition);
    suppressClickRef.current = true;
    try {
      localStorage.setItem(WHATSAPP_POSITION_KEY, JSON.stringify(safePosition));
    } catch {
      // The launcher remains draggable when storage is unavailable.
    }
  }

  if (!position) return null;

  return (
    <button
      type="button"
      aria-label="Chat with QuiloxWallet support on WhatsApp. Drag to move this button to another corner."
      title="Chat on WhatsApp (drag to move)"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onClick={() => {
        if (suppressClickRef.current) {
          suppressClickRef.current = false;
          return;
        }
        window.open(SUPPORT_WHATSAPP_URL, "_blank", "noopener,noreferrer");
      }}
      className="fixed z-[2000000001] grid h-14 w-14 touch-none cursor-grab place-items-center rounded-full bg-[#25d366] text-white shadow-[0_8px_24px_rgba(0,0,0,0.3)] transition-transform hover:scale-105 active:cursor-grabbing active:scale-95"
      style={{ left: position.x, top: position.y }}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="currentColor"
        className="h-7 w-7"
      >
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
      </svg>
    </button>
  );
}
