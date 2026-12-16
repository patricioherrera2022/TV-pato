"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Film,
  Globe,
  Heart,
  ListPlus,
  LogOut,
  MapPin,
  Monitor,
  Search,
  Smartphone,
  Sparkles,
  Tv,
  Tv2,
  User,
  X,
} from "lucide-react";
import { useIptv } from "@/context/IptvContext";
import { useAuth } from "@/context/AuthContext";
import { useDeviceMode, type DevicePreference } from "@/hooks/useDeviceMode";
import type { RegionKey } from "@/types/iptv";

interface HeaderProps {
  activeView: "live" | "movies";
  onChangeView: (view: "live" | "movies") => void;
  onOpenPlaylistModal: () => void;
}

const REGION_TABS: { key: Exclude<RegionKey, "custom">; label: string; shortLabel: string; icon: React.ReactNode }[] = [
  {
    key: "featured",
    label: "Destacados AR & Latam",
    shortLabel: "Destacados",
    icon: <Sparkles className="h-3.5 w-3.5" />,
  },
  {
    key: "ar",
    label: "Argentina",
    shortLabel: "Argentina",
    icon: <MapPin className="h-3.5 w-3.5" />,
  },
  {
    key: "latam",
    label: "Latinoamérica",
    shortLabel: "Latam",
    icon: <Tv className="h-3.5 w-3.5" />,
  },
  {
    key: "world",
    label: "Todo el Mundo",
    shortLabel: "Mundo",
    icon: <Globe className="h-3.5 w-3.5" />,
  },
  {
    key: "freetv",
    label: "Free-TV Global",
    shortLabel: "Free-TV",
    icon: <Tv className="h-3.5 w-3.5" />,
  },
];

export function Header({
  activeView,
  onChangeView,
  onOpenPlaylistModal,
}: HeaderProps) {
  const {
    region,
    setRegion,
    searchQuery,
    setSearchQuery,
    favorites,
    selectedCategory,
    setSelectedCategory,
  } = useIptv();
  const { mode, preference, setPreference, isAndroid } = useDeviceMode();
  const { user, logout } = useAuth();
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onOpenSearch = () => {
      setMobileSearchOpen(true);
      setTimeout(() => searchInputRef.current?.focus(), 60);
    };
    window.addEventListener("tvpato:open-search", onOpenSearch);
    return () => window.removeEventListener("tvpato:open-search", onOpenSearch);
  }, []);

  const showSearchBox = !isAndroid || mobileSearchOpen || Boolean(searchQuery);

  const cycleDeviceMode = () => {
    const order: DevicePreference[] = ["auto", "desktop", "android", "firetv"];
    const next = order[(order.indexOf(preference) + 1) % order.length];
    setPreference(next);
  };

  const deviceLabel =
    mode === "firetv" ? "Fire TV" : mode === "android" ? "Android" : "PC";
  const DeviceIcon =
    mode === "firetv" ? Tv2 : mode === "android" ? Smartphone : Monitor;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#060911]/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1680px] flex-wrap items-center gap-3 px-4 py-3 lg:flex-nowrap lg:px-6">
        {/* Brand */}
        <button
          type="button"
          onClick={() => {
            onChangeView("live");
            setRegion("featured");
            setSelectedCategory("Todos");
          }}
          className="group flex items-center gap-2.5 text-left focus:outline-none"
        >
          <div className="relative h-10 w-10 overflow-hidden rounded-xl border border-cyan-400/40 bg-[#060911] shadow-[0_0_20px_rgba(0,216,255,0.35)] transition-transform group-hover:scale-105">
            <img
              src="/icons/logo.png"
              alt="TV Pato"
              className="h-full w-full object-cover"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-extrabold tracking-tight text-white">
                TV <span className="text-cyan-400">Pato</span>
              </span>
              <span className="hidden rounded-full border border-cyan-500/30 bg-cyan-500/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cyan-300 sm:inline-block">
                LIVE
              </span>
            </div>
            <p className="hidden text-[11px] text-slate-400 sm:block">
              Argentina · Latam · Mundo
            </p>
          </div>
        </button>

        {/* Region Tabs (Desktop inline) */}
        <nav
          aria-label="Regiones"
          className="hidden items-center gap-1 rounded-xl border border-slate-800/90 bg-[#0d1321] p-1 xl:flex"
        >
          {REGION_TABS.map((tab) => {
            const active = activeView === "live" && region === tab.key;
            return (
              <React.Fragment key={tab.key}>
                <button
                  type="button"
                  onClick={() => {
                    onChangeView("live");
                    setRegion(tab.key);
                  }}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    active
                      ? "bg-gradient-to-r from-cyan-500 to-sky-500 text-slate-950 shadow-[0_0_14px_rgba(0,216,255,0.35)]"
                      : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
                {tab.key === "ar" && (
                  <button
                    type="button"
                    onClick={() => onChangeView("movies")}
                    className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                      activeView === "movies"
                        ? "bg-gradient-to-r from-cyan-500 to-sky-500 text-slate-950 shadow-[0_0_14px_rgba(0,216,255,0.35)]"
                        : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
                    }`}
                  >
                    <Film className="h-3.5 w-3.5" />
                    <span>Películas 2K</span>
                  </button>
                )}
              </React.Fragment>
            );
          })}
        </nav>

        {/* Search Input */}
        {showSearchBox && (
          <div className="relative order-3 w-full flex-1 lg:order-none lg:max-w-md lg:ml-auto">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar canal, categoría o país (ej. TN, Cine, AR)..."
              aria-label="Buscar canal"
              className="w-full rounded-xl border border-slate-800 bg-[#0d1321] py-2.5 pl-10 pr-9 text-sm text-slate-100 placeholder-slate-500 transition-all focus:border-cyan-400/70 focus:bg-[#11192b] focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
            />
            {(searchQuery || (isAndroid && mobileSearchOpen)) && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setMobileSearchOpen(false);
                }}
                aria-label="Limpiar búsqueda"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          <button
            type="button"
            onClick={cycleDeviceMode}
            title={`Entorno: ${deviceLabel} (${preference === "auto" ? "Automático" : "Manual"}) — clic para cambiar entre Auto / PC / Android / Fire TV`}
            className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition-all ${
              mode === "firetv"
                ? "border-amber-400/60 bg-amber-500/15 text-amber-300 shadow-[0_0_14px_rgba(251,191,36,0.2)]"
                : mode === "android"
                ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-300"
                : "border-slate-800 bg-[#0d1321] text-slate-300 hover:border-slate-700 hover:text-white"
            }`}
          >
            <DeviceIcon className="h-4 w-4" />
            <span className="hidden sm:inline">{deviceLabel}</span>
          </button>

          {!isAndroid && (
            <button
              type="button"
              onClick={() =>
                setSelectedCategory(selectedCategory === "Favoritos" ? "Todos" : "Favoritos")
              }
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all ${
                selectedCategory === "Favoritos"
                  ? "border-cyan-400/60 bg-cyan-500/15 text-cyan-300 shadow-[0_0_16px_rgba(0,216,255,0.2)]"
                  : "border-slate-800 bg-[#0d1321] text-slate-300 hover:border-slate-700 hover:text-white"
              }`}
            >
              <Heart
                className={`h-4 w-4 ${
                  selectedCategory === "Favoritos" ? "fill-cyan-400 text-cyan-400" : ""
                }`}
              />
              <span className="hidden sm:inline">Favoritos</span>
              {favorites.length > 0 && (
                <span className="rounded-full bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-bold text-cyan-300">
                  {favorites.length}
                </span>
              )}
            </button>
          )}

          {!isAndroid && (
            <button
              type="button"
              onClick={onOpenPlaylistModal}
              title="Gestionar o agregar listas M3U"
              className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-[#0d1321] px-3 py-2 text-xs font-semibold text-slate-300 transition-all hover:border-cyan-500/50 hover:bg-[#131c31] hover:text-white"
            >
              <ListPlus className="h-4 w-4 text-cyan-400" />
              <span className="hidden md:inline">Listas M3U</span>
            </button>
          )}

          {user && (
            <div className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-[#0d1321] pl-2.5 pr-1 py-1">
              <User className="h-3.5 w-3.5 text-cyan-400" />
              <span className="hidden max-w-[90px] truncate text-xs font-semibold text-slate-200 sm:inline">
                {user.displayName}
              </span>
              <button
                type="button"
                onClick={logout}
                title="Cerrar sesión"
                aria-label="Cerrar sesión"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-red-500/15 hover:text-red-400"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Region Tabs (Mobile / Tablet bar) */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-t border-slate-800/60 px-4 py-2 no-scrollbar xl:hidden">
        {REGION_TABS.map((tab) => {
          const active = activeView === "live" && region === tab.key;
          return (
            <React.Fragment key={tab.key}>
              <button
                type="button"
                onClick={() => {
                  onChangeView("live");
                  setRegion(tab.key);
                }}
                className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? "bg-gradient-to-r from-cyan-500 to-sky-500 text-slate-950 shadow-[0_0_12px_rgba(0,216,255,0.3)]"
                    : "border border-slate-800/80 bg-[#0d1321] text-slate-300 hover:text-white"
                }`}
              >
                {tab.icon}
                <span>{tab.shortLabel}</span>
              </button>
              {tab.key === "ar" && (
                <button
                  type="button"
                  onClick={() => onChangeView("movies")}
                  className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    activeView === "movies"
                      ? "bg-gradient-to-r from-cyan-500 to-sky-500 text-slate-950 shadow-[0_0_12px_rgba(0,216,255,0.3)]"
                      : "border border-slate-800/80 bg-[#0d1321] text-slate-300 hover:text-white"
                  }`}
                >
                  <Film className="h-3.5 w-3.5" />
                  <span>Películas 2K</span>
                </button>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </header>
  );
}
