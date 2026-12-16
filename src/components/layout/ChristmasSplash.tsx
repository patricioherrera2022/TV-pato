"use client";

import React, { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";

const SNOWFLAKES = [
  { left: "6%", size: 4, delay: "0s", duration: "6.5s", opacity: 0.65 },
  { left: "14%", size: 6, delay: "1.2s", duration: "8s", opacity: 0.5 },
  { left: "23%", size: 3, delay: "0.4s", duration: "5.8s", opacity: 0.75 },
  { left: "34%", size: 5, delay: "2.1s", duration: "7.2s", opacity: 0.55 },
  { left: "46%", size: 4, delay: "0.8s", duration: "6.1s", opacity: 0.7 },
  { left: "58%", size: 6, delay: "1.6s", duration: "7.8s", opacity: 0.45 },
  { left: "69%", size: 3, delay: "0.2s", duration: "5.5s", opacity: 0.8 },
  { left: "78%", size: 5, delay: "2.4s", duration: "6.9s", opacity: 0.6 },
  { left: "87%", size: 4, delay: "1.0s", duration: "7.4s", opacity: 0.55 },
  { left: "94%", size: 5, delay: "0.6s", duration: "6.3s", opacity: 0.7 },
];

export function ChristmasSplash() {
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem("tvpato_xmas_splash_v1") === "1") {
        setVisible(false);
        return;
      }
      sessionStorage.setItem("tvpato_xmas_splash_v1", "1");
    } catch {
      // Ignore storage errors in restricted WebViews
    }

    let audio: HTMLAudioElement | null = null;
    try {
      audio = new Audio("/audio/tv-pato-intro.wav");
      audio.volume = 0.85;
      audio.play().catch(() => {
        // Browsers may block unmuted audio before first gesture; native APK plays freely
      });
    } catch {
      // Ignore audio errors
    }

    const fadeTimer = setTimeout(() => setFading(true), 4200);
    const hideTimer = setTimeout(() => setVisible(false), 4750);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " " || e.key === "Escape") {
        setFading(true);
        setTimeout(() => setVisible(false), 300);
      }
    };
    window.addEventListener("keydown", onKey);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
      window.removeEventListener("keydown", onKey);
      if (audio) {
        audio.pause();
        audio.currentTime = 0;
      }
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-label="Cargando TV Pato Edición Navidad"
      onClick={() => {
        setFading(true);
        setTimeout(() => setVisible(false), 300);
      }}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#060911] transition-opacity duration-500 ${
        fading ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      {/* Background cinematic artwork */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <img
          src="/images/christmas-splash.jpg"
          alt="TV Pato Edición Navidad"
          className="animate-splash-zoom h-full w-full object-cover opacity-90 sm:object-contain"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#060911] via-[#060911]/35 to-[#060911]/70" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_30%,#060911_92%)]" />
      </div>

      {/* Lightweight animated snow */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {SNOWFLAKES.map((flake, idx) => (
          <span
            key={idx}
            className="animate-snow-fall absolute -top-4 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]"
            style={{
              left: flake.left,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              opacity: flake.opacity,
              animationDelay: flake.delay,
              animationDuration: flake.duration,
            }}
          />
        ))}
      </div>

      {/* Bottom Premium Overlay: Title, Christmas Badge & Animated Progress Bar */}
      <div className="relative z-10 mt-auto mb-10 flex w-full max-w-md flex-col items-center px-6 text-center sm:mb-14">
        <div className="mb-2.5 inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-gradient-to-r from-red-600/30 via-amber-500/20 to-cyan-500/25 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-amber-200 shadow-[0_0_24px_rgba(251,191,36,0.25)] backdrop-blur-md">
          <Sparkles className="h-3.5 w-3.5 text-amber-300" />
          <span>Edición Navidad</span>
        </div>

        <h1 className="text-3xl font-black tracking-tight text-white drop-shadow-[0_4px_24px_rgba(0,216,255,0.45)] sm:text-4xl">
          TV <span className="text-cyan-400">PATO</span>
        </h1>

        <p className="mt-1 text-xs font-medium tracking-wide text-slate-300/90">
          Sintonizando televisión en vivo y cine en 2K/4K...
        </p>

        {/* Glowing progress bar */}
        <div className="mt-5 h-1.5 w-60 overflow-hidden rounded-full border border-slate-800 bg-slate-900/90 shadow-inner sm:w-72">
          <div className="animate-splash-progress h-full rounded-full bg-gradient-to-r from-red-500 via-amber-400 to-cyan-400 shadow-[0_0_16px_rgba(0,216,255,0.8)]" />
        </div>
      </div>
    </div>
  );
}
