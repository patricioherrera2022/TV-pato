"use client";

import React, { useMemo, useState } from "react";
import { Heart, Radio, Search, X } from "lucide-react";
import { useIptv } from "@/context/IptvContext";
import type { Channel } from "@/types/iptv";

interface MiniChannelListProps {
  currentChannel: Channel;
  onSelectChannel: (channel: Channel) => void;
  onClose: () => void;
}

export function MiniChannelList({
  currentChannel,
  onSelectChannel,
  onClose,
}: MiniChannelListProps) {
  const { channels, filteredChannels, favorites, isFavorite } = useIptv();
  const [tab, setTab] = useState<"current" | "favorites" | "all">("current");
  const [query, setQuery] = useState("");

  const list = useMemo(() => {
    const source =
      tab === "favorites"
        ? favorites
        : tab === "all"
        ? channels
        : filteredChannels.length > 0
        ? filteredChannels
        : channels;

    const q = query.trim().toLowerCase();
    const matched = q
      ? source.filter(
          (ch) =>
            ch.name.toLowerCase().includes(q) ||
            ch.group.toLowerCase().includes(q)
        )
      : source;

    return matched.slice(0, 120);
  }, [tab, favorites, channels, filteredChannels, query]);

  return (
    <aside className="flex h-full w-full flex-col border-l border-slate-800/90 bg-[#080d18]/98 backdrop-blur-xl sm:w-80 lg:w-84">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800/80 px-4 py-3">
        <div className="flex items-center gap-2">
          <Radio className="h-4 w-4 text-cyan-400" />
          <h3 className="text-sm font-bold text-white">Zapping Rápido</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar lista de canales"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Tabs & Search */}
      <div className="space-y-2.5 border-b border-slate-800/80 p-3">
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#0d1321] p-1">
          {(
            [
              { id: "current", label: "Actual" },
              { id: "favorites", label: `Fav (${favorites.length})` },
              { id: "all", label: "Todos" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-lg py-1.5 text-xs font-semibold transition-all ${
                tab === item.id
                  ? "bg-cyan-500 text-slate-950"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrar canal..."
            className="w-full rounded-lg border border-slate-800 bg-[#0d1321] py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder-slate-500 focus:border-cyan-400/60 focus:outline-none"
          />
        </div>
      </div>

      {/* Channel List */}
      <div className="flex-1 overflow-y-auto p-2">
        {list.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500">
            No hay canales en esta vista.
          </div>
        ) : (
          <div className="space-y-1">
            {list.map((ch) => {
              const active = ch.id === currentChannel.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => onSelectChannel(ch)}
                  className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-all ${
                    active
                      ? "border border-cyan-400/50 bg-cyan-500/15 text-white shadow-[0_0_16px_rgba(0,216,255,0.12)]"
                      : "border border-transparent text-slate-300 hover:bg-slate-800/70 hover:text-white"
                  }`}
                >
                  <div className="flex h-9 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#050811] p-1">
                    {ch.logo ? (
                      <img
                        src={ch.logo}
                        alt={ch.name}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="max-h-full max-w-full object-contain"
                      />
                    ) : (
                      <span className="text-[10px] font-bold text-cyan-400">
                        {ch.name.slice(0, 3).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-xs font-semibold">
                        {ch.name}
                      </span>
                      {isFavorite(ch.id) && (
                        <Heart className="h-3 w-3 shrink-0 fill-cyan-400 text-cyan-400" />
                      )}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-500">
                      <span className="truncate">{ch.group}</span>
                      {ch.country && <span>· {ch.country}</span>}
                    </div>
                  </div>
                  {active && (
                    <span className="h-2 w-2 shrink-0 rounded-full bg-cyan-400 shadow-[0_0_8px_#00d8ff]" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
