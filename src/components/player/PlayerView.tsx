"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Heart,
  Loader2,
  Maximize,
  Minimize,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  PictureInPicture2,
  Play,
  RefreshCw,
  Settings,
  Shield,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useIptv } from "@/context/IptvContext";
import { useHlsPlayer } from "@/hooks/useHlsPlayer";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { MiniChannelList } from "@/components/player/MiniChannelList";

export function PlayerView() {
  const { activeChannel, playChannel, closePlayer, isFavorite, toggleFavorite } = useIptv();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hideControlsTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [volume, setVolume] = useLocalStorage<number>("tvpato_volume_v1", 0.85);
  const [muted, setMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [showQualityMenu, setShowQualityMenu] = useState(false);
  const [showMiniList, setShowMiniList] = useState(true);
  const [pipSupported, setPipSupported] = useState(false);

  const streamUrl = activeChannel?.url ?? "";

  const {
    status,
    errorMessage,
    levels,
    currentLevel,
    activeHeight,
    useProxy,
    setQuality,
    retry,
    toggleProxy,
  } = useHlsPlayer({ streamUrl, videoRef });

  // Sync volume & PiP availability
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = muted ? 0 : volume;
      videoRef.current.muted = muted;
    }
  }, [volume, muted, activeChannel]);

  useEffect(() => {
    setPipSupported(
      typeof document !== "undefined" && Boolean(document.pictureInPictureEnabled)
    );
    // Hide mini-list by default on small screens so video gets full width
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setShowMiniList(false);
    }
  }, []);

  // Fullscreen listener
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const revealControls = useCallback(() => {
    setShowControls(true);
    if (hideControlsTimerRef.current) {
      clearTimeout(hideControlsTimerRef.current);
    }
    hideControlsTimerRef.current = setTimeout(() => {
      setShowControls(false);
      setShowQualityMenu(false);
    }, 3500);
  }, []);

  useEffect(() => {
    revealControls();
    return () => {
      if (hideControlsTimerRef.current) {
        clearTimeout(hideControlsTimerRef.current);
      }
    };
  }, [activeChannel, revealControls]);

  const togglePlayPause = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
    revealControls();
  }, [revealControls]);

  const toggleFullscreen = useCallback(async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen API errors
    }
  }, []);

  const togglePiP = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !document.pictureInPictureEnabled) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch {
      // Ignore PiP errors
    }
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    if (!activeChannel) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === "Escape" && !document.fullscreenElement) {
        closePlayer();
      } else if (e.key === " ") {
        e.preventDefault();
        togglePlayPause();
      } else if (e.key.toLowerCase() === "m") {
        setMuted((prev) => !prev);
      } else if (e.key.toLowerCase() === "f") {
        toggleFullscreen();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeChannel, closePlayer, togglePlayPause, toggleFullscreen]);

  if (!activeChannel) return null;

  const fav = isFavorite(activeChannel.id);
  const currentQualityLabel =
    currentLevel === -1
      ? activeHeight
        ? `Auto (${activeHeight}p)`
        : "Auto"
      : levels.find((l) => l.index === currentLevel)?.label ?? "Auto";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Reproduciendo ${activeChannel.name}`}
      className="fixed inset-0 z-50 flex bg-[#04070e]"
    >
      {/* Video Container */}
      <div
        ref={containerRef}
        onMouseMove={revealControls}
        onClick={() => {
          revealControls();
          setShowQualityMenu(false);
        }}
        className="relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-black"
      >
        <video
          ref={videoRef}
          playsInline
          autoPlay
          onDoubleClick={toggleFullscreen}
          className="h-full w-full object-contain"
        />

        {/* Loading / Buffering Overlay */}
        {(status === "loading" || status === "buffering") && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-black/50 backdrop-blur-[2px]">
            <Loader2 className="h-11 w-11 animate-spin text-cyan-400" />
            <p className="mt-3 text-xs font-semibold uppercase tracking-widest text-cyan-200">
              {status === "loading"
                ? useProxy
                  ? "Conectando vía Proxy CORS..."
                  : "Conectando señal en vivo..."
                : "Cargando buffer..."}
            </p>
          </div>
        )}

        {/* Error Overlay */}
        {status === "error" && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#060911]/95 px-6 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-400">
              <AlertTriangle className="h-7 w-7" />
            </div>
            <h3 className="text-lg font-bold text-white">
              Señal no disponible en este momento
            </h3>
            <p className="mt-1.5 max-w-md text-xs text-slate-400">
              {errorMessage}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  retry();
                }}
                className="flex items-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-cyan-400"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Reintentar
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleProxy();
                }}
                className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-400/50 hover:text-white"
              >
                <Shield className="h-3.5 w-3.5 text-cyan-400" />
                {useProxy ? "Probar conexión directa" : "Probar con Proxy CORS"}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowMiniList(true);
                }}
                className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white"
              >
                Elegir otro canal
              </button>
            </div>
          </div>
        )}

        {/* Top Bar Overlay */}
        <div
          className={`absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-3 bg-gradient-to-b from-black/90 via-black/50 to-transparent px-4 py-3.5 transition-opacity duration-300 ${
            showControls || status === "paused" || status === "error"
              ? "opacity-100"
              : "pointer-events-none opacity-0"
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={closePlayer}
              aria-label="Volver al catálogo"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/80 text-slate-200 backdrop-blur-md transition-colors hover:border-cyan-400/50 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-sm font-bold text-white sm:text-base">
                  {activeChannel.name}
                </h2>
                <span className="hidden items-center gap-1 rounded-full bg-red-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-400 sm:inline-flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                  EN VIVO
                </span>
              </div>
              <p className="truncate text-[11px] text-slate-400">
                {activeChannel.group}
                {activeChannel.country ? ` · ${activeChannel.country}` : ""}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={toggleProxy}
              title={
                useProxy
                  ? "Proxy CORS activado (clic para conexión directa)"
                  : "Conexión directa (clic para activar Proxy CORS)"
              }
              className={`hidden items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold backdrop-blur-md transition-colors sm:flex ${
                useProxy
                  ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-300"
                  : "border-slate-700/70 bg-slate-900/70 text-slate-300 hover:text-white"
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              <span>{useProxy ? "Proxy ON" : "Directo"}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleFavorite(activeChannel)}
              aria-label={fav ? "Quitar de favoritos" : "Agregar a favoritos"}
              className={`flex h-9 w-9 items-center justify-center rounded-xl border backdrop-blur-md transition-colors ${
                fav
                  ? "border-cyan-400/50 bg-cyan-500/20 text-cyan-300"
                  : "border-slate-700/80 bg-slate-900/80 text-slate-300 hover:text-white"
              }`}
            >
              <Heart className={`h-4 w-4 ${fav ? "fill-cyan-400 text-cyan-400" : ""}`} />
            </button>

            <button
              type="button"
              onClick={() => setShowMiniList((prev) => !prev)}
              aria-label="Mostrar u ocultar mini-lista de canales"
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold backdrop-blur-md transition-colors ${
                showMiniList
                  ? "border-cyan-400/50 bg-cyan-500/20 text-cyan-300"
                  : "border-slate-700/80 bg-slate-900/80 text-slate-200 hover:text-white"
              }`}
            >
              {showMiniList ? (
                <PanelRightClose className="h-4 w-4" />
              ) : (
                <PanelRightOpen className="h-4 w-4" />
              )}
              <span className="hidden md:inline">Canales</span>
            </button>
          </div>
        </div>

        {/* Bottom Custom Controls Bar */}
        <div
          className={`absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-black/95 via-black/70 to-transparent px-4 pb-4 pt-10 transition-opacity duration-300 ${
            showControls || status === "paused"
              ? "opacity-100"
              : "pointer-events-none opacity-0"
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-3">
            {/* Left controls: Play/Pause + Volume + Live indicator */}
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={togglePlayPause}
                aria-label={status === "playing" ? "Pausar" : "Reproducir"}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500 text-slate-950 shadow-[0_0_16px_rgba(0,216,255,0.4)] transition-transform hover:scale-105 hover:bg-cyan-400"
              >
                {status === "playing" ? (
                  <Pause className="h-5 w-5 fill-slate-950" />
                ) : (
                  <Play className="ml-0.5 h-5 w-5 fill-slate-950" />
                )}
              </button>

              {/* Volume */}
              <div className="flex items-center gap-2 rounded-xl border border-slate-800/80 bg-slate-950/70 px-2.5 py-1.5 backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => setMuted((prev) => !prev)}
                  aria-label={muted ? "Activar sonido" : "Silenciar"}
                  className="text-slate-200 hover:text-cyan-400"
                >
                  {muted || volume === 0 ? (
                    <VolumeX className="h-4 w-4" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={muted ? 0 : volume}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setVolume(val);
                    if (val > 0 && muted) setMuted(false);
                  }}
                  aria-label="Control de volumen"
                  className="h-1.5 w-16 cursor-pointer accent-cyan-400 sm:w-24"
                />
              </div>

              <div className="hidden items-center gap-1.5 text-xs font-semibold text-slate-300 sm:flex">
                <span className="h-2 w-2 rounded-full bg-red-500" />
                <span>EN VIVO</span>
              </div>
            </div>

            {/* Right controls: Quality + PiP + Fullscreen */}
            <div className="flex items-center gap-2">
              {/* Quality Selector */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowQualityMenu((prev) => !prev)}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/80 px-3 py-2 text-xs font-semibold text-slate-200 backdrop-blur-md transition-colors hover:border-cyan-400/50 hover:text-white"
                >
                  <Settings className="h-3.5 w-3.5 text-cyan-400" />
                  <span>{currentQualityLabel}</span>
                </button>

                {showQualityMenu && (
                  <div className="absolute bottom-12 right-0 z-40 w-44 overflow-hidden rounded-xl border border-slate-700/80 bg-[#0b1120]/95 p-1.5 shadow-2xl backdrop-blur-xl">
                    <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Calidad de video
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setQuality(-1);
                        setShowQualityMenu(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                        currentLevel === -1
                          ? "bg-cyan-500/20 text-cyan-300"
                          : "text-slate-300 hover:bg-slate-800"
                      }`}
                    >
                      <span>Automática</span>
                      {activeHeight && currentLevel === -1 && (
                        <span className="text-[10px] text-cyan-400">
                          {activeHeight}p
                        </span>
                      )}
                    </button>
                    {levels.map((lvl) => (
                      <button
                        key={lvl.index}
                        type="button"
                        onClick={() => {
                          setQuality(lvl.index);
                          setShowQualityMenu(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                          currentLevel === lvl.index
                            ? "bg-cyan-500/20 text-cyan-300"
                            : "text-slate-300 hover:bg-slate-800"
                        }`}
                      >
                        <span>{lvl.label}</span>
                        <span className="text-[10px] text-slate-500">
                          {Math.round(lvl.bitrate / 1000)}k
                        </span>
                      </button>
                    ))}
                    {levels.length === 0 && (
                      <div className="px-2.5 py-1.5 text-[11px] text-slate-500">
                        Calidad única
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Picture-in-Picture */}
              {pipSupported && (
                <button
                  type="button"
                  onClick={togglePiP}
                  aria-label="Picture in Picture"
                  title="Picture-in-Picture"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/80 text-slate-200 backdrop-blur-md transition-colors hover:border-cyan-400/50 hover:text-white"
                >
                  <PictureInPicture2 className="h-4 w-4" />
                </button>
              )}

              {/* Fullscreen */}
              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? "Salir de pantalla completa" : "Pantalla completa"}
                title={isFullscreen ? "Salir de pantalla completa" : "Pantalla completa"}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/80 text-slate-200 backdrop-blur-md transition-colors hover:border-cyan-400/50 hover:text-white"
              >
                {isFullscreen ? (
                  <Minimize className="h-4 w-4" />
                ) : (
                  <Maximize className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Collapsible Mini Channel List */}
      {showMiniList && (
        <div className="fixed inset-y-0 right-0 z-40 w-full max-w-xs lg:static lg:max-w-none">
          <MiniChannelList
            currentChannel={activeChannel}
            onSelectChannel={(ch) => playChannel(ch)}
            onClose={() => setShowMiniList(false)}
          />
        </div>
      )}
    </div>
  );
}
