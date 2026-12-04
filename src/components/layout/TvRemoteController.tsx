"use client";

import React, { useEffect, useState } from "react";
import { useDeviceMode } from "@/hooks/useDeviceMode";
import { useIptv } from "@/context/IptvContext";

function isVisibleFocusable(el: HTMLElement): boolean {
  if (el.hasAttribute("disabled") || el.getAttribute("aria-hidden") === "true") {
    return false;
  }
  const style = window.getComputedStyle(el);
  if (style.visibility === "hidden" || style.display === "none" || style.pointerEvents === "none") {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function getFocusableScope(): ParentNode {
  // If a modal dialog is open, trap D-Pad navigation inside the topmost modal
  const dialogs = Array.from(
    document.querySelectorAll<HTMLElement>('[role="dialog"], [aria-modal="true"]')
  ).filter((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  });
  if (dialogs.length > 0) {
    return dialogs[dialogs.length - 1];
  }
  return document;
}

function findNextSpatialElement(
  current: HTMLElement,
  direction: "ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight"
): HTMLElement | null {
  const scope = getFocusableScope();
  const candidates = Array.from(
    scope.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [role="button"], input:not([type="hidden"]), a[href], select:not([disabled])'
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
  const { playNextChannel, playPrevChannel } = useIptv();
  const [showHint, setShowHint] = useState(true);

  useEffect(() => {
    if (!isFireTv) return;

    let hintTimer: ReturnType<typeof setTimeout> | null = setTimeout(() => {
      setShowHint(false);
    }, 6500);

    const bumpHint = () => {
      setShowHint(true);
      if (hintTimer) clearTimeout(hintTimer);
      hintTimer = setTimeout(() => setShowHint(false), 5500);
    };

    // Ensure an initial visible focus ring when entering Fire TV mode
    const focusInitial = setTimeout(() => {
      if (!document.activeElement || document.activeElement === document.body) {
        const scope = getFocusableScope();
        const first = scope.querySelector<HTMLElement>(
          'button:not([disabled]), [role="button"]'
        );
        first?.focus();
      }
    }, 250);

    const handleKeyDown = (e: KeyboardEvent) => {
      bumpHint();
      const target = e.target as HTMLElement | null;
      const isTextInput =
        (target instanceof HTMLInputElement &&
          target.type !== "range" &&
          target.type !== "button") ||
        target instanceof HTMLTextAreaElement;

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

      // Channel Down / Previous media key on Fire TV Remote
      if (
        e.key === "ChannelDown" ||
        e.key === "PageDown" ||
        e.key === "MediaTrackPrevious"
      ) {
        e.preventDefault();
        playPrevChannel();
        return;
      }

      // Fire TV Play/Pause media button
      if (
        e.key === "MediaPlayPause" ||
        e.key === "MediaPlay" ||
        e.key === "MediaPause"
      ) {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent("tvpato:toggle-play"));
        return;
      }

      // Fire TV Back / Escape key: exit fullscreen first or jump back to player
      if (e.key === "Escape" || e.key === "Backspace" || e.key === "BrowserBack") {
        if (isTextInput) return;
        if (document.fullscreenElement) {
          e.preventDefault();
          document.exitFullscreen().catch(() => {});
          return;
        }
        const hero = document.getElementById("hero-player");
        if (hero && window.scrollY > 240) {
          e.preventDefault();
          hero.scrollIntoView({ behavior: "smooth", block: "start" });
          return;
        }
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
        const scope = getFocusableScope();
        const active = document.activeElement as HTMLElement | null;
        if (
          !active ||
          active === document.body ||
          (scope instanceof HTMLElement && !scope.contains(active))
        ) {
          const first = scope.querySelector<HTMLElement>(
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
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      clearTimeout(focusInitial);
      if (hintTimer) clearTimeout(hintTimer);
    };
  }, [isFireTv, playNextChannel, playPrevChannel]);

  if (!isFireTv) return null;

  return (
    <div
      className={`pointer-events-none fixed bottom-4 left-1/2 z-40 hidden -translate-x-1/2 items-center gap-3 rounded-full border border-cyan-500/40 bg-[#070d1a]/95 px-5 py-2 text-xs font-semibold text-slate-200 shadow-[0_0_28px_rgba(0,216,255,0.28)] backdrop-blur-xl transition-opacity duration-500 sm:flex ${
        showHint ? "opacity-100" : "opacity-0"
      }`}
    >
      <span className="rounded-md bg-cyan-500/20 px-2 py-0.5 text-[11px] font-bold text-cyan-300">
        FIRE TV
      </span>
      <span>⬆⬇⬅➡ Navegar</span>
      <span>·</span>
      <span>OK Elegir</span>
      <span>·</span>
      <span>CH+/CH- Zapping</span>
      <span>·</span>
      <span>⏯ Pausa</span>
    </div>
  );
}
