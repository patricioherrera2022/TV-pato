"use client";

import React from "react";
import {
  Baby,
  Clapperboard,
  Compass,
  Cpu,
  Film,
  Flame,
  Heart,
  History,
  Laugh,
  LayoutGrid,
  Lock,
  Music,
  Newspaper,
  Radio,
  Sparkles,
  Trophy,
  Tv,
  Unlock,
} from "lucide-react";
import { useIptv } from "@/context/IptvContext";
import { isAdultCategory } from "@/lib/parentalControl";

export function getCategoryIcon(name: string) {
  const key = name.toLowerCase();
  if (key === "todos") return <LayoutGrid className="h-4 w-4" />;
  if (key === "favoritos") return <Heart className="h-4 w-4" />;
  if (key.includes("noticia")) return <Newspaper className="h-4 w-4" />;
  if (key.includes("deporte") || key.includes("motor")) return <Trophy className="h-4 w-4" />;
  if (key.includes("cine") || key.includes("clásico")) return <Film className="h-4 w-4" />;
  if (key.includes("serie")) return <Clapperboard className="h-4 w-4" />;
  if (key.includes("infantil") || key.includes("familia")) return <Baby className="h-4 w-4" />;
  if (key.includes("música") || key.includes("musica")) return <Music className="h-4 w-4" />;
  if (key.includes("documental") || key.includes("viaje") || key.includes("aire")) {
    return <Compass className="h-4 w-4" />;
  }
  if (key.includes("entretenimiento")) return <Sparkles className="h-4 w-4" />;
  if (key.includes("comedia")) return <Laugh className="h-4 w-4" />;
  if (key.includes("tecnolog") || key.includes("ciencia")) return <Cpu className="h-4 w-4" />;
  if (key.includes("cultura") || key.includes("educa")) return <Flame className="h-4 w-4" />;
  if (key.includes("general")) return <Tv className="h-4 w-4" />;
  return <Radio className="h-4 w-4" />;
}

export function CategorySidebar() {
  const {
    channels,
    categories,
    favorites,
    selectedCategory,
    setSelectedCategory,
    recentChannels,
    playChannel,
    adultUnlocked,
    lockAdult,
  } = useIptv();

  return (
    <aside className="hidden w-64 shrink-0 border-r border-slate-800/80 bg-[#080c16] lg:flex lg:flex-col">
      <div className="sticky top-[65px] flex max-h-[calc(100vh-65px)] flex-col overflow-y-auto px-3 py-4">
        <div className="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Explorar
        </div>

        <nav className="space-y-1" aria-label="Categorías de canales">
          {/* Todos */}
          <button
            type="button"
            onClick={() => setSelectedCategory("Todos")}
            className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
              selectedCategory === "Todos"
                ? "bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-400/40 shadow-[0_0_16px_rgba(0,216,255,0.12)]"
                : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
            }`}
          >
            <span className="flex items-center gap-2.5">
              {getCategoryIcon("Todos")}
              <span>Todos los canales</span>
            </span>
            <span className="rounded-md bg-slate-800/90 px-2 py-0.5 text-xs font-semibold text-slate-400">
              {channels.length}
            </span>
          </button>

          {/* Favoritos */}
          <button
            type="button"
            onClick={() => setSelectedCategory("Favoritos")}
            className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
              selectedCategory === "Favoritos"
                ? "bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-400/40 shadow-[0_0_16px_rgba(0,216,255,0.12)]"
                : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Heart
                className={`h-4 w-4 ${
                  selectedCategory === "Favoritos" ? "fill-cyan-400 text-cyan-400" : ""
                }`}
              />
              <span>Favoritos</span>
            </span>
            <span className="rounded-md bg-slate-800/90 px-2 py-0.5 text-xs font-semibold text-slate-400">
              {favorites.length}
            </span>
          </button>
        </nav>

        {/* Dynamic Categories */}
        <div className="mb-2 mt-6 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Categorías ({categories.length})
        </div>

        <nav className="space-y-1">
          {categories.map((cat) => {
            const active = selectedCategory === cat.name;
            const isAdult = isAdultCategory(cat.name);
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => setSelectedCategory(cat.name)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition-all ${
                  active
                    ? "bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-400/40"
                    : isAdult
                    ? "text-rose-300/80 hover:bg-rose-500/10 hover:text-rose-200"
                    : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-100"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={
                      active
                        ? "text-cyan-400"
                        : isAdult
                        ? "text-rose-400"
                        : "text-slate-500"
                    }
                  >
                    {isAdult ? (
                      adultUnlocked ? (
                        <Unlock className="h-4 w-4" />
                      ) : (
                        <Lock className="h-4 w-4" />
                      )
                    ) : (
                      getCategoryIcon(cat.name)
                    )}
                  </span>
                  <span className="truncate">
                    {isAdult ? `${cat.name} (+18)` : cat.name}
                  </span>
                </span>
                <span
                  className={`ml-2 shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${
                    active
                      ? "bg-cyan-500/20 text-cyan-300"
                      : isAdult && !adultUnlocked
                      ? "bg-rose-500/15 text-rose-300"
                      : "bg-slate-800/80 text-slate-500"
                  }`}
                >
                  {isAdult && !adultUnlocked ? "PIN" : cat.count}
                </span>
              </button>
            );
          })}
        </nav>

        {adultUnlocked && (
          <button
            type="button"
            onClick={lockAdult}
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-300 transition-colors hover:bg-rose-500/20"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>Bloquear canales +18</span>
          </button>
        )}

        {/* Recently watched */}
        {recentChannels.length > 0 && (
          <div className="mt-6 border-t border-slate-800/80 pt-4">
            <div className="mb-2 flex items-center gap-1.5 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <History className="h-3.5 w-3.5" />
              <span>Recientes</span>
            </div>
            <div className="space-y-1">
              {recentChannels.slice(0, 5).map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => playChannel(ch)}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-xs text-slate-400 transition-colors hover:bg-slate-800/60 hover:text-cyan-300"
                >
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
                  <span className="truncate">{ch.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
