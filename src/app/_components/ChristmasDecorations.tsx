"use client";

import type { CSSProperties } from "react";

/* -------------------------------------------------------------------------- */
/*  Festive light garland (top of the dashboard header)                        */
/* -------------------------------------------------------------------------- */

const LIGHT_COLORS = [
  "#e63946",
  "#f4a623",
  "#f9d423",
  "#2ecc71",
  "#2f80ed",
  "#a55eea",
];
const LIGHT_STEP = 30; // px between bulbs
const LIGHT_TILE = LIGHT_STEP * LIGHT_COLORS.length;

const lightsStyle: CSSProperties = {
  backgroundImage: LIGHT_COLORS.map(
    (color) =>
      `radial-gradient(circle at 50% 62%, ${color} 0 2.1px, ${color}66 3.4px, transparent 5.6px)`,
  ).join(", "),
  backgroundSize: `${LIGHT_TILE}px 16px`,
  backgroundPosition: LIGHT_COLORS.map(
    (_, index) => `${index * LIGHT_STEP}px 0px`,
  ).join(", "),
  backgroundRepeat: "repeat-x",
};

/** A string of multicoloured bulbs that spans the top edge of the header. */
export function FestiveLights() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative h-4 w-full overflow-hidden"
    >
      <span className="absolute inset-x-0 top-[5px] h-px bg-gradient-to-r from-transparent via-[#ccd3da] to-transparent dark:via-[#242424]" />
      <span className="absolute inset-0" style={lightsStyle} />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Ambient snowfall (fixed background layer)                                  */
/* -------------------------------------------------------------------------- */

const FLAKES = Array.from({ length: 46 }, (_, index) => ({
  left: (index * 61.8) % 100,
  size: 2 + (index % 3),
  opacity: 0.3 + (index % 4) * 0.14,
  drift: ((index % 5) - 2) * 24,
  delay: (index % 12) * 0.9,
  duration: 12 + (index % 6) * 2.5,
}));

/**
 * Gentle falling snow behind the dashboard content. Sits on a low layer so it
 * only shows through the page background, never over cards or text.
 */
export function FestiveSnow() {
  return (
    <div
      aria-hidden="true"
      className="qlx-snow-layer pointer-events-none fixed inset-0 z-[5] overflow-hidden"
    >
      {FLAKES.map((flake, index) => (
        <span
          key={index}
          className="qlx-snow absolute top-0 rounded-full bg-[#c7d2df]"
          style={
            {
              left: `${flake.left}%`,
              width: flake.size,
              height: flake.size,
              opacity: flake.opacity,
              animationDelay: `${flake.delay}s`,
              animationDuration: `${flake.duration}s`,
              "--drift": `${flake.drift}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
