"use client";

import React, { useEffect } from "react";
import { useDeviceMode } from "@/hooks/useDeviceMode";
import { useIptv } from "@/context/IptvContext";

function isVisibleFocusable(el: HTMLElement): boolean {
  if (el.hasAttribute("disabled") || el.getAttribute("aria-hidden") === "true") {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function findNextSpatialElement(
  current: HTMLElement,
  direction: "ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight"
): HTMLElement | null {
  const candidates = Array.from(
    document.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [role="button"], input:not([type="hidden"]), a[href]'
    )
  ).filter((el) => el !== current && isVisibleFocusable(el));

  const curRect = current.getBoundingClientRect();
  const curX = curRect.left + curRect.width / 2;
  const curY = curRect.top + curRect.height / 2;

  let best: HTMLElement | null = null;
  let bestScore = Infinity;

  for (const el of candidates) {
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const dx = x - curX;
    const dy = y - curY;

    if (direction === "ArrowRight" && dx <= 8) continue;
    if (direction === "ArrowLeft" && dx >= -8) continue;
    if (direction === "ArrowDown" && dy <= 8) continue;
    if (direction === "ArrowUp" && dy >= -8) continue;

    // Weight primary axis vs perpendicular axis for natural TV grid navigation
    const primary =
      direction === "ArrowLeft" || direction === "ArrowRight"
        ? Math.abs(dx)
        : Math.abs(dy);
    const secondary =
      direction === "ArrowLeft" || direction === "ArrowRight"
        ? Math.abs(dy)
        : Math.abs(dx);

    const score = primary + secondary * 2.4;
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }

  return best;
}

export function TvRemoteController() {
  const { isFireTv } = useDeviceMode();
  const { playNextChannel } = useIptv();

  useEffect(() => {
    if (!isFireTv) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTextInput =
        target instanceof HTMLInputElement &&
        target.type !== "range" &&
        target.type !== "button";

      // Channel Up / Next media key on Fire TV Remote
      if (
        e.key === "ChannelUp" ||
        e.key === "PageUp" ||
        e.key === "MediaTrackNext"
      ) {
        e.preventDefault();
        playNextChannel();
        return;
      }

      // Spatial D-Pad navigation
      if (
        (e.key === "ArrowUp" ||
          e.key === "ArrowDown" ||
          e.key === "ArrowLeft" ||
          e.key === "ArrowRight") &&
        !isTextInput &&
        !(target instanceof HTMLInputElement && target.type === "range")
      ) {
        e.preventDefault();
        const active = document.activeElement as HTMLElement | null;
        if (!active || active === document.body) {
          const first = document.querySelector<HTMLElement>(
            'button:not([disabled]), [role="button"]'
          );
          first?.focus();
          first?.scrollIntoView({ behavior: "smooth", block: "center" });
          return;
        }

        const next = findNextSpatialElement(active, e.key);
        if (next) {
          next.focus();
          next.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isFireTv, playNextChannel]);

  if (!isFireTv) return null;

  return (
    <div className="fixed bottom-3 left-1/2 z-40 hidden -translate-x-1/2 items-center gap-4 rounded-full border border-cyan-500/40 bg-[#070d1a]/95 px-5 py-2 text-xs font-semibold text-slate-200 shadow-[0_0_28px_rgba(0,216,255,0.28)] backdrop-blur-xl sm:flex">
      <span className="rounded-md bg-cyan-500/20 px-2 py-0.5 text-[11px] font-bold text-cyan-300">
        MODO FIRE TV
      </span>
      <span>⬆⬇⬅➡ Navegar</span>
      <span>·</span>
      <span>OK Sintonizar</span>
      <span>·</span>
      <span>CH+ / RePág Siguiente canal</span>
    </div>
  );
}
