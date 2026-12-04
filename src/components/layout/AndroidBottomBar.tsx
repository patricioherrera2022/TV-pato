"use client";

import React from "react";
import { Film, Heart, ListPlus, Search, Tv } from "lucide-react";
import { useDeviceMode } from "@/hooks/useDeviceMode";
import { useIptv } from "@/context/IptvContext";

interface AndroidBottomBarProps {
  activeView: "live" | "movies";
  onChangeView: (view: "live" | "movies") => void;
  onOpenPlaylistModal: () => void;
}

export function AndroidBottomBar({
  activeView,
  onChangeView,
  onOpenPlaylistModal,
}: AndroidBottomBarProps) {
  const { isAndroid } = useDeviceMode();
  const { selectedCategory, setSelectedCategory, favorites } = useIptv();

  if (!isAndroid) return null;

  return (
    <nav
      aria-label="Navegación rápida Android"
      className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-slate-800/90 bg-[#060911]/95 px-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] backdrop-blur-xl"
    >
      <button
        type="button"
        onClick={() => {
          onChangeView("live");
          if (selectedCategory === "Favoritos") {
            setSelectedCategory("Todos");
          }
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        className={`flex min-w-[56px] flex-col items-center gap-0.5 rounded-xl px-2.5 py-1 text-[10px] font-semibold transition-colors ${
          activeView === "live" && selectedCategory !== "Favoritos"
            ? "text-cyan-400"
            : "text-slate-400"
        }`}
      >
        <Tv className="h-5 w-5" />
        <span>En Vivo</span>
      </button>

      <button
        type="button"
        onClick={() => {
          onChangeView("movies");
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        className={`flex min-w-[56px] flex-col items-center gap-0.5 rounded-xl px-2.5 py-1 text-[10px] font-semibold transition-colors ${
          activeView === "movies" ? "text-cyan-400" : "text-slate-400"
        }`}
      >
        <Film className="h-5 w-5" />
        <span>Películas</span>
      </button>

      <button
        type="button"
        onClick={() => {
          onChangeView("live");
          setSelectedCategory("Favoritos");
        }}
        className={`relative flex min-w-[56px] flex-col items-center gap-0.5 rounded-xl px-2.5 py-1 text-[10px] font-semibold transition-colors ${
          activeView === "live" && selectedCategory === "Favoritos"
            ? "text-cyan-400"
            : "text-slate-400"
        }`}
      >
        <Heart
          className={`h-5 w-5 ${
            activeView === "live" && selectedCategory === "Favoritos"
              ? "fill-cyan-400 text-cyan-400"
              : ""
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
          if (activeView === "movies") {
            const movieSearch = document.querySelector<HTMLInputElement>(
              'input[placeholder*="Buscar película"]'
            );
            movieSearch?.focus();
            movieSearch?.scrollIntoView({ behavior: "smooth", block: "center" });
            return;
          }
          window.dispatchEvent(new CustomEvent("tvpato:open-search"));
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        className="flex min-w-[56px] flex-col items-center gap-0.5 rounded-xl px-2.5 py-1 text-[10px] font-semibold text-slate-400 transition-colors active:text-cyan-400"
      >
        <Search className="h-5 w-5" />
        <span>Buscar</span>
      </button>

      <button
        type="button"
        onClick={onOpenPlaylistModal}
        className="flex min-w-[56px] flex-col items-center gap-0.5 rounded-xl px-2.5 py-1 text-[10px] font-semibold text-slate-400 transition-colors active:text-cyan-400"
      >
        <ListPlus className="h-5 w-5" />
        <span>M3U</span>
      </button>
    </nav>
  );
}
