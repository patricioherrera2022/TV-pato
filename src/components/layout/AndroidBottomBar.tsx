"use client";

import React from "react";
import { Heart, Home, ListPlus, Search, Tv } from "lucide-react";
import { useDeviceMode } from "@/hooks/useDeviceMode";
import { useIptv } from "@/context/IptvContext";

interface AndroidBottomBarProps {
  onOpenPlaylistModal: () => void;
}

export function AndroidBottomBar({ onOpenPlaylistModal }: AndroidBottomBarProps) {
  const { isAndroid } = useDeviceMode();
  const { selectedCategory, setSelectedCategory, favorites } = useIptv();

  if (!isAndroid) return null;

  return (
    <nav
      aria-label="Navegación rápida Android"
      className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-slate-800/90 bg-[#060911]/95 px-2 py-2 backdrop-blur-xl"
    >
      <button
        type="button"
        onClick={() => {
          setSelectedCategory("Todos");
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        className={`flex flex-col items-center gap-0.5 rounded-xl px-3 py-1 text-[10px] font-semibold ${
          selectedCategory === "Todos" ? "text-cyan-400" : "text-slate-400"
        }`}
      >
        <Home className="h-5 w-5" />
        <span>Inicio</span>
      </button>

      <button
        type="button"
        onClick={() => {
          document
            .getElementById("hero-player")
            ?.scrollIntoView({ behavior: "smooth", block: "start" });
        }}
        className="flex flex-col items-center gap-0.5 rounded-xl px-3 py-1 text-[10px] font-semibold text-slate-400 hover:text-cyan-400"
      >
        <Tv className="h-5 w-5" />
        <span>En Vivo</span>
      </button>

      <button
        type="button"
        onClick={() => setSelectedCategory("Favoritos")}
        className={`relative flex flex-col items-center gap-0.5 rounded-xl px-3 py-1 text-[10px] font-semibold ${
          selectedCategory === "Favoritos" ? "text-cyan-400" : "text-slate-400"
        }`}
      >
        <Heart
          className={`h-5 w-5 ${
            selectedCategory === "Favoritos" ? "fill-cyan-400 text-cyan-400" : ""
          }`}
        />
        <span>Favoritos</span>
        {favorites.length > 0 && (
          <span className="absolute right-1.5 top-0.5 rounded-full bg-cyan-500 px-1 text-[9px] font-bold text-slate-950">
            {favorites.length}
          </span>
        )}
      </button>

      <button
        type="button"
        onClick={() => {
          const searchEl = document.querySelector<HTMLInputElement>(
            'input[aria-label="Buscar canal"]'
          );
          searchEl?.focus();
          searchEl?.scrollIntoView({ behavior: "smooth", block: "center" });
        }}
        className="flex flex-col items-center gap-0.5 rounded-xl px-3 py-1 text-[10px] font-semibold text-slate-400 hover:text-cyan-400"
      >
        <Search className="h-5 w-5" />
        <span>Buscar</span>
      </button>

      <button
        type="button"
        onClick={onOpenPlaylistModal}
        className="flex flex-col items-center gap-0.5 rounded-xl px-3 py-1 text-[10px] font-semibold text-slate-400 hover:text-cyan-400"
      >
        <ListPlus className="h-5 w-5" />
        <span>M3U</span>
      </button>
    </nav>
  );
}
