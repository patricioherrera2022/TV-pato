"use client";

import React, { useState } from "react";
import { Heart, Play } from "lucide-react";
import type { Channel, ChannelEpg } from "@/types/iptv";

interface ChannelCardProps {
  channel: Channel;
  isFavorite: boolean;
  isActive?: boolean;
  epg?: ChannelEpg;
  onToggleFavorite: (channel: Channel) => void;
  onPlay: (channel: Channel) => void;
}

const PLACEHOLDER_GRADIENTS = [
  "from-cyan-500/30 via-blue-600/20 to-slate-900",
  "from-sky-500/30 via-indigo-600/20 to-slate-900",
  "from-emerald-500/25 via-teal-600/20 to-slate-900",
  "from-violet-500/25 via-blue-600/20 to-slate-900",
  "from-amber-500/25 via-orange-600/20 to-slate-900",
];

function getInitials(name: string): string {
  const words = name
    .replace(/[^a-zA-Z0-9\sáéíóúñÁÉÍÓÚÑ]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "TV";
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

function getGradientForName(name: string): string {
  let sum = 0;
  for (let i = 0; i < name.length; i++) sum += name.charCodeAt(i);
  return PLACEHOLDER_GRADIENTS[sum % PLACEHOLDER_GRADIENTS.length];
}

export function ChannelCard({
  channel,
  isFavorite,
  isActive = false,
  epg,
  onToggleFavorite,
  onPlay,
}: ChannelCardProps) {
  const [imgError, setImgError] = useState(false);
  const showLogo = Boolean(channel.logo) && !imgError;
  const currentProg = epg?.current;
  const progPercent =
    currentProg && currentProg.stop > currentProg.start
      ? Math.min(
          100,
          Math.max(
            0,
            Math.round(
              ((Date.now() - currentProg.start) /
                (currentProg.stop - currentProg.start)) *
                100
            )
          )
        )
      : 0;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onPlay(channel)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onPlay(channel);
        }
      }}
      className={`group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border bg-[#0d1321] transition-all duration-300 hover:-translate-y-1 hover:border-cyan-400/50 hover:bg-[#11192c] hover:shadow-[0_12px_32px_-8px_rgba(0,216,255,0.22)] focus:outline-none focus:ring-2 focus:ring-cyan-400/60 ${
        isActive
          ? "border-cyan-400 ring-1 ring-cyan-400/50 shadow-[0_0_24px_rgba(0,216,255,0.25)]"
          : "border-slate-800/90"
      }`}
    >
      {/* Top Visual Area */}
      <div className="relative flex aspect-[16/10] w-full items-center justify-center overflow-hidden bg-[#070b14] p-4">
        {/* Subtle radial glow on hover */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,216,255,0.12),transparent_70%)] opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

        {showLogo ? (
          <img
            src={channel.logo}
            alt={channel.name}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="relative z-10 max-h-16 max-w-[78%] object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.6)] transition-transform duration-300 group-hover:scale-110"
          />
        ) : (
          <div
            className={`relative z-10 flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-700/60 bg-gradient-to-br ${getGradientForName(
              channel.name
            )} text-lg font-extrabold tracking-wide text-cyan-200 shadow-inner transition-transform duration-300 group-hover:scale-110`}
          >
            {getInitials(channel.name)}
          </div>
        )}

        {/* EN VIVO badge */}
        <div className="absolute left-2.5 top-2.5 z-20 flex items-center gap-1.5 rounded-full border border-red-500/30 bg-slate-950/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-400 backdrop-blur-md">
          <span className="relative flex h-1.5 w-1.5">
            <span className="animate-live-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-red-500" />
          </span>
          EN VIVO
        </div>

        {/* Favorite button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(channel);
          }}
          aria-label={
            isFavorite
              ? `Quitar ${channel.name} de favoritos`
              : `Agregar ${channel.name} a favoritos`
          }
          className={`absolute right-2.5 top-2.5 z-20 flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md transition-all ${
            isFavorite
              ? "border-cyan-400/50 bg-cyan-500/20 text-cyan-300"
              : "border-slate-700/70 bg-slate-950/70 text-slate-400 hover:border-cyan-400/50 hover:text-cyan-300"
          }`}
        >
          <Heart className={`h-4 w-4 ${isFavorite ? "fill-cyan-400 text-cyan-400" : ""}`} />
        </button>

        {/* Hover Play Overlay */}
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-slate-950/35 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <div className="flex h-11 w-11 scale-90 items-center justify-center rounded-full bg-cyan-400 text-slate-950 shadow-[0_0_24px_rgba(0,216,255,0.6)] transition-transform duration-200 group-hover:scale-100">
            <Play className="ml-0.5 h-5 w-5 fill-slate-950" />
          </div>
        </div>
      </div>

      {/* Bottom Info */}
      <div className="flex flex-1 flex-col justify-between gap-1.5 p-3">
        <div>
          <h3 className="line-clamp-1 text-sm font-bold text-slate-100 transition-colors group-hover:text-cyan-300">
            {channel.name}
          </h3>
          {currentProg && (
            <div className="mt-1">
              <p className="line-clamp-1 text-[11px] text-cyan-300/90">
                {currentProg.title}
              </p>
              <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-cyan-400"
                  style={{ width: `${progPercent}%` }}
                />
              </div>
            </div>
          )}
        </div>
        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
          <span className="truncate rounded-md bg-slate-800/80 px-2 py-0.5 font-medium text-slate-300">
            {channel.group}
          </span>
          <div className="flex shrink-0 items-center gap-1">
            {channel.verified && (
              <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                OK
              </span>
            )}
            {channel.quality && (
              <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-bold text-cyan-300">
                {channel.quality}
              </span>
            )}
            {channel.country && (
              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-slate-400">
                {channel.country}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
