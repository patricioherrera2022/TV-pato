"use client";

import React, { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, RefreshCw, SearchX, Tv } from "lucide-react";
import { useIptv } from "@/context/IptvContext";
import { ChannelCard } from "@/components/channels/ChannelCard";

const PAGE_SIZE = 60;

const REGION_TITLES: Record<string, string> = {
  featured: "Destacados — Argentina & Latinoamérica",
  ar: "Televisión en Vivo — Argentina",
  latam: "Televisión en Vivo — Latinoamérica",
  world: "Televisión en Vivo — Todo el Mundo",
  freetv: "Free-TV Global (playlist.m3u8 completa)",
  custom: "Lista Personalizada",
};

export function ChannelGrid() {
  const {
    region,
    filteredChannels,
    selectedCategory,
    searchQuery,
    setSearchQuery,
    setSelectedCategory,
    onlyVerified,
    setOnlyVerified,
    isFavorite,
    toggleFavorite,
    getChannelEpg,
    activeChannel,
    playChannel,
    loading,
    error,
    sourceLabel,
    refreshCatalog,
  } = useIptv();

  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [region, selectedCategory, searchQuery]);

  const visibleChannels = filteredChannels.slice(0, visibleCount);
  const hasMore = filteredChannels.length > visibleCount;

  return (
    <section className="flex-1">
      {/* Section Header */}
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">
              {selectedCategory === "Todos"
                ? REGION_TITLES[region] ?? "Canales en Vivo"
                : selectedCategory}
            </h1>
            {!loading && (
              <span className="rounded-full border border-slate-800 bg-[#0d1321] px-2.5 py-0.5 text-xs font-semibold text-cyan-400">
                {filteredChannels.length} canales
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Fuente activa: <span className="text-slate-300">{sourceLabel}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          {region !== "custom" && (
            <button
              type="button"
              onClick={() => setOnlyVerified(!onlyVerified)}
              title="Mostrar solo canales comprobados online"
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all ${
                onlyVerified
                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                  : "border-slate-800 bg-[#0d1321] text-slate-400 hover:text-white"
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{onlyVerified ? "Solo verificados" : "Todos (incl. sin probar)"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={refreshCatalog}
            disabled={loading}
            className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-[#0d1321] px-3 py-2 text-xs font-semibold text-slate-300 transition-all hover:border-cyan-500/40 hover:text-white disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin text-cyan-400" : ""}`} />
            <span>Actualizar</span>
          </button>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-5 w-5 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={refreshCatalog}
            className="rounded-lg bg-red-500/20 px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500/30"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* Loading Skeletons */}
      {loading ? (
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
          {Array.from({ length: 15 }).map((_, i) => (
            <div
              key={i}
              className="overflow-hidden rounded-2xl border border-slate-800/70 bg-[#0d1321]"
            >
              <div className="aspect-[16/10] animate-pulse bg-slate-800/50" />
              <div className="space-y-2 p-3">
                <div className="h-4 w-3/4 animate-pulse rounded bg-slate-800/70" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-slate-800/50" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredChannels.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-800 bg-[#0b101d] px-6 py-16 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-800/80 text-cyan-400">
            {selectedCategory === "Favoritos" ? (
              <Tv className="h-7 w-7" />
            ) : (
              <SearchX className="h-7 w-7" />
            )}
          </div>
          <h2 className="text-base font-bold text-white">
            {selectedCategory === "Favoritos"
              ? "Todavía no tenés canales favoritos"
              : "No se encontraron canales"}
          </h2>
          <p className="mt-1.5 max-w-md text-xs text-slate-400">
            {selectedCategory === "Favoritos"
              ? "Tocá el ícono de corazón en cualquier canal para guardarlo acá y acceder rápido."
              : "Probá con otro término de búsqueda o cambiá de categoría o región."}
          </p>
          {(searchQuery || selectedCategory !== "Todos") && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("Todos");
              }}
              className="mt-5 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-cyan-400"
            >
              Ver todos los canales
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
            {visibleChannels.map((channel) => (
              <ChannelCard
                key={channel.id}
                channel={channel}
                isFavorite={isFavorite(channel.id)}
                isActive={activeChannel?.id === channel.id}
                epg={getChannelEpg(channel.tvgId)}
                onToggleFavorite={toggleFavorite}
                onPlay={(ch) => {
                  playChannel(ch);
                  document
                    .getElementById("hero-player")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
              />
            ))}
          </div>

          {hasMore && (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                className="rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-6 py-2.5 text-sm font-bold text-cyan-300 transition-all hover:bg-cyan-500/20 hover:shadow-[0_0_20px_rgba(0,216,255,0.2)]"
              >
                Cargar más canales ({filteredChannels.length - visibleCount} restantes)
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
