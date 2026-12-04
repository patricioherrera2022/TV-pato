"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Heart,
  Loader2,
  Maximize,
  Minimize,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  PictureInPicture2,
  Play,
  Radio,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Settings,
  Shield,
  SkipBack,
  SkipForward,
  Tv,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useIptv } from "@/context/IptvContext";
import { useDeviceMode } from "@/hooks/useDeviceMode";
import { useHlsPlayer } from "@/hooks/useHlsPlayer";
import { useYouTubePlayer } from "@/hooks/useYouTubePlayer";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { MiniChannelList } from "@/components/player/MiniChannelList";

export function HeroPlayer() {
  const {
    activeChannel,
    playChannel,
    playNextChannel,
    playPrevChannel,
    isFavorite,
    toggleFavorite,
    getChannelEpg,
    loading: catalogLoading,
  } = useIptv();
  const { isAndroid, isFireTv } = useDeviceMode();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const ytIframeRef = useRef<HTMLIFrameElement | null>(null);
  const hideControlsTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [volume, setVolume] = useLocalStorage<number>("tvpato_volume_v1", 0.85);
  const [muted, setMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [showQualityMenu, setShowQualityMenu] = useState(false);
  const [showMiniList, setShowMiniList] = useState(true);
  const [pipSupported, setPipSupported] = useState(false);

  const isYouTube = Boolean(activeChannel?.youtubeId || activeChannel?.youtubeChannelId);
  const streamUrl = isYouTube ? "" : activeChannel?.url ?? "";

  const hls = useHlsPlayer({
    streamUrl,
    backupUrls: activeChannel?.backupUrls,
    headers: activeChannel?.headers,
    isRadio: activeChannel?.isRadio,
    videoRef,
  });

  const yt = useYouTubePlayer({
    iframeRef: ytIframeRef,
    active: isYouTube,
    keyId: activeChannel?.youtubeId ?? activeChannel?.youtubeChannelId,
    volume,
    muted,
  });

  const status = isYouTube ? yt.status : hls.status;
  const errorMessage = isYouTube ? null : hls.errorMessage;
  const failoverNote = isYouTube ? null : hls.failoverNote;
  const autoplayMuted = isYouTube ? yt.autoplayMuted : hls.autoplayMuted;
  const levels = isYouTube ? [] : hls.levels;
  const currentLevel = isYouTube ? -1 : hls.currentLevel;
  const activeHeight = isYouTube ? null : hls.activeHeight;
  const useProxy = hls.useProxy;
  const mirrorIndex = hls.mirrorIndex;
  const totalMirrors = hls.totalMirrors;
  const seekStart = isYouTube ? 0 : hls.seekStart;
  const seekEnd = isYouTube ? yt.duration : hls.seekEnd;
  const currentTime = isYouTube ? yt.currentTime : hls.currentTime;
  const dvrWindowSeconds = isYouTube ? yt.duration : hls.dvrWindowSeconds;
  const behindLiveSeconds = isYouTube ? yt.behindLiveSeconds : hls.behindLiveSeconds;
  const isAtLiveEdge = isYouTube ? yt.isAtLiveEdge : hls.isAtLiveEdge;
  const seekTo = isYouTube ? yt.seekTo : hls.seekTo;
  const seekRelative = isYouTube ? yt.seekRelative : hls.seekRelative;
  const jumpToLive = isYouTube ? yt.jumpToLive : hls.jumpToLive;
  const { setQuality, retry, toggleProxy, clearAutoplayMuted } = hls;

  const channelEpg = getChannelEpg(activeChannel?.tvgId);
  const currentProg = channelEpg?.current;
  const nextProg = channelEpg?.next;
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

  const formatTime = (ts: number) =>
    new Date(ts).toLocaleTimeString("es-AR", {
      hour: "2-digit",
      minute: "2-digit",
    });

  const formatOffset = (sec: number) => {
    const total = Math.max(0, Math.floor(sec));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const mm = String(m).padStart(2, "0");
    const ss = String(s).padStart(2, "0");
    return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
  };

  const effectiveMuted = muted || autoplayMuted;

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = effectiveMuted ? 0 : volume;
      videoRef.current.muted = effectiveMuted;
    }
  }, [volume, effectiveMuted, activeChannel]);

  useEffect(() => {
    setPipSupported(
      typeof document !== "undefined" && Boolean(document.pictureInPictureEnabled)
    );
    if (typeof window !== "undefined" && window.innerWidth < 1280) {
      setShowMiniList(false);
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      const fs = Boolean(document.fullscreenElement);
      setIsFullscreen(fs);
      // Unlock screen orientation when leaving fullscreen on mobile
      if (!fs && typeof screen !== "undefined" && screen.orientation && "unlock" in screen.orientation) {
        try {
          screen.orientation.unlock();
        } catch {
          // Ignore unsupported orientation API
        }
      }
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
    if (isYouTube) {
      yt.togglePlayPause();
      revealControls();
      return;
    }
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
    revealControls();
  }, [isYouTube, yt, revealControls]);

  useEffect(() => {
    const onRemotePlayPause = () => togglePlayPause();
    window.addEventListener("tvpato:toggle-play", onRemotePlayPause);
    return () => window.removeEventListener("tvpato:toggle-play", onRemotePlayPause);
  }, [togglePlayPause]);

  const unmuteNow = useCallback(() => {
    clearAutoplayMuted();
    setMuted(false);
    if (isYouTube) {
      yt.unmute();
      return;
    }
    if (videoRef.current) {
      videoRef.current.muted = false;
      videoRef.current.volume = volume > 0 ? volume : 0.85;
    }
  }, [clearAutoplayMuted, isYouTube, yt, volume]);

  const toggleFullscreen = useCallback(async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
        // Auto-rotate to landscape on Android mobile for cinema viewing
        if (isAndroid && typeof screen !== "undefined" && screen.orientation && "lock" in screen.orientation) {
          try {
            await (screen.orientation as ScreenOrientation & { lock: (o: string) => Promise<void> }).lock("landscape");
          } catch {
            // Orientation lock not supported in this browser/WebView
          }
        }
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen API errors
    }
  }, [isAndroid]);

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

  const fav = activeChannel ? isFavorite(activeChannel.id) : false;
  const currentQualityLabel =
    currentLevel === -1
      ? activeHeight
        ? `Auto (${activeHeight}p)`
        : "Auto"
      : levels.find((l) => l.index === currentLevel)?.label ?? "Auto";

  return (
    <section
      id="hero-player"
      aria-label="Reproductor en vivo"
      className={`mb-5 overflow-hidden border border-slate-800/90 bg-[#080d18] shadow-[0_20px_60px_-20px_rgba(0,216,255,0.18)] sm:mb-6 ${
        isAndroid ? "rounded-2xl" : "rounded-3xl"
      }`}
    >
      <div className="flex flex-col xl:flex-row">
        {/* Main 16:9 Player Area */}
        <div
          ref={containerRef}
          onMouseMove={revealControls}
          onClick={() => {
            if (isAndroid && showControls) {
              setShowControls(false);
              setShowQualityMenu(false);
            } else {
              revealControls();
              setShowQualityMenu(false);
            }
          }}
          className="relative aspect-video w-full flex-1 overflow-hidden bg-black xl:max-h-[540px]"
        >
          {activeChannel ? (
            <>
              {isYouTube ? (
                <div className="relative h-full w-full">
                  <iframe
                    ref={ytIframeRef}
                    key={activeChannel.youtubeId ?? activeChannel.youtubeChannelId}
                    src={
                      activeChannel.youtubeChannelId
                        ? `https://www.youtube.com/embed/live_stream?channel=${activeChannel.youtubeChannelId}&autoplay=1&controls=0&enablejsapi=1&rel=0&modestbranding=1&iv_load_policy=3&disablekb=1`
                        : `https://www.youtube.com/embed/${activeChannel.youtubeId}?autoplay=1&controls=0&enablejsapi=1&rel=0&modestbranding=1&iv_load_policy=3&disablekb=1`
                    }
                    title={activeChannel.name}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    className="pointer-events-none h-full w-full border-0"
                  />
                  {/* Transparent click layer so double-click fullscreen & hover controls work over YouTube */}
                  <div
                    onDoubleClick={toggleFullscreen}
                    onClick={() => {
                      if (!isAndroid) togglePlayPause();
                    }}
                    className="absolute inset-0 z-10 cursor-pointer"
                  />
                </div>
              ) : (
                <video
                  ref={videoRef}
                  playsInline
                  autoPlay
                  onDoubleClick={toggleFullscreen}
                  className={`h-full w-full object-contain ${
                    activeChannel.isRadio ? "opacity-0" : ""
                  }`}
                />
              )}

              {/* Radio FM Visualizer Backdrop (IPTVnator-inspired) */}
              {activeChannel.isRadio && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-[#071120] via-[#0a1628] to-[#060911] px-6 text-center">
                  <div className="relative flex h-28 w-28 items-center justify-center rounded-3xl border border-cyan-400/30 bg-[#0d1628] p-4 shadow-[0_0_50px_rgba(0,216,255,0.22)]">
                    {activeChannel.logo ? (
                      <img
                        src={activeChannel.logo}
                        alt={activeChannel.name}
                        referrerPolicy="no-referrer"
                        className="max-h-full max-w-full object-contain"
                      />
                    ) : (
                      <Radio className="h-12 w-12 text-cyan-400" />
                    )}
                  </div>
                  <h3 className="mt-4 text-lg font-extrabold text-white">
                    {activeChannel.name}
                  </h3>
                  <div className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
                    <Radio className="h-3.5 w-3.5 animate-pulse" />
                    <span>Radio FM en Vivo</span>
                  </div>
                </div>
              )}

              {/* Unmute banner when browser autoplay muted the stream */}
              {autoplayMuted && status === "playing" && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    unmuteNow();
                  }}
                  className="absolute left-1/2 top-1/2 z-30 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-full border border-cyan-400/60 bg-slate-950/85 px-5 py-2.5 text-sm font-bold text-cyan-300 shadow-[0_0_30px_rgba(0,216,255,0.45)] backdrop-blur-md transition-transform hover:scale-105"
                >
                  <Volume2 className="h-5 w-5" />
                  <span>Activar sonido</span>
                </button>
              )}

              {/* Loading / Failover Overlay */}
              {(status === "loading" || status === "buffering") && (
                <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/60 backdrop-blur-[2px]">
                  <Loader2 className="h-10 w-10 animate-spin text-cyan-400" />
                  <p className="mt-3 px-4 text-center text-xs font-semibold uppercase tracking-widest text-cyan-200">
                    {failoverNote ??
                      (status === "loading"
                        ? useProxy
                          ? "Conectando vía Proxy CORS..."
                          : "Sintonizando señal en vivo..."
                        : "Cargando buffer...")}
                  </p>
                </div>
              )}

              {/* Error Overlay */}
              {status === "error" && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#060911]/95 px-6 text-center">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-400">
                    <AlertTriangle className="h-6 w-6" />
                  </div>
                  <h3 className="text-base font-bold text-white">
                    Señal no disponible en este momento
                  </h3>
                  <p className="mt-1 max-w-md text-xs text-slate-400">
                    {errorMessage}
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        playNextChannel();
                      }}
                      className="flex items-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-cyan-400"
                    >
                      <SkipForward className="h-3.5 w-3.5" />
                      Siguiente canal en vivo
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        retry();
                      }}
                      className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-400/50"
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
                      className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:text-white"
                    >
                      <Shield className="h-3.5 w-3.5 text-cyan-400" />
                      {useProxy ? "Modo Directo" : "Proxy CORS"}
                    </button>
                  </div>
                </div>
              )}

              {/* Top Overlay Bar */}
              <div
                className={`absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-2 bg-gradient-to-b from-black/90 via-black/45 to-transparent px-4 py-3 transition-opacity duration-300 ${
                  showControls || status === "paused" || status === "error"
                    ? "opacity-100"
                    : "pointer-events-none opacity-0"
                }`}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-red-500/40 bg-red-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                    EN VIVO
                  </span>
                  <h2 className="truncate text-sm font-bold text-white sm:text-base">
                    {activeChannel.name}
                  </h2>
                  {activeChannel.verified && (
                    <span className="hidden items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 sm:inline-flex">
                      <CheckCircle2 className="h-3 w-3" />
                      Verificado
                    </span>
                  )}
                  {totalMirrors > 1 && (
                    <span className="hidden rounded-full bg-slate-800/90 px-2 py-0.5 text-[10px] font-semibold text-slate-300 md:inline-block">
                      Espejo {mirrorIndex + 1}/{totalMirrors}
                    </span>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={toggleProxy}
                    title="Alternar Proxy CORS"
                    className={`hidden items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold backdrop-blur-md sm:flex ${
                      useProxy
                        ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-300"
                        : "border-slate-700/70 bg-slate-900/70 text-slate-300 hover:text-white"
                    }`}
                  >
                    <Shield className="h-3 w-3" />
                    <span>{useProxy ? "Proxy ON" : "Directo"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleFavorite(activeChannel)}
                    aria-label={fav ? "Quitar de favoritos" : "Agregar a favoritos"}
                    className={`flex h-8 w-8 items-center justify-center rounded-lg border backdrop-blur-md ${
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
                    aria-label="Mostrar u ocultar zapping rápido"
                    className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold backdrop-blur-md ${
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
                    <span className="hidden sm:inline">Zapping</span>
                  </button>
                </div>
              </div>

              {/* Bottom Custom Controls */}
              <div
                className={`absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-black/95 via-black/75 to-transparent px-4 pb-3.5 pt-8 transition-opacity duration-300 ${
                  showControls || status === "paused"
                    ? "opacity-100"
                    : "pointer-events-none opacity-0"
                }`}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Timeshift / DVR Timeline Bar */}
                {!activeChannel.isRadio && dvrWindowSeconds > 5 && (
                  <div className="mb-2.5 flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={jumpToLive}
                      className={`flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider transition-all ${
                        isAtLiveEdge
                          ? "bg-red-500/20 text-red-400"
                          : "bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/50 hover:bg-amber-500/30"
                      }`}
                      title="Volver al directo"
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isAtLiveEdge ? "bg-red-500" : "bg-amber-400"
                        }`}
                      />
                      {isAtLiveEdge
                        ? "EN VIVO"
                        : `-${formatOffset(behindLiveSeconds)} · Ir a VIVO`}
                    </button>

                    <input
                      type="range"
                      min={seekStart}
                      max={seekEnd}
                      step={1}
                      value={Math.min(seekEnd, Math.max(seekStart, currentTime))}
                      onChange={(e) => seekTo(parseFloat(e.target.value))}
                      aria-label="Línea de tiempo DVR"
                      className="h-1.5 flex-1 cursor-pointer accent-cyan-400"
                    />

                    <span className="hidden shrink-0 text-[10px] font-semibold text-slate-400 sm:inline">
                      DVR {formatOffset(dvrWindowSeconds)}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2">
                  {/* Left: Play/Pause, Rewind/Forward, Next, Volume */}
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <button
                      type="button"
                      onClick={togglePlayPause}
                      aria-label={status === "playing" ? "Pausar" : "Reproducir"}
                      className={`flex items-center justify-center rounded-xl bg-cyan-500 text-slate-950 shadow-[0_0_14px_rgba(0,216,255,0.4)] hover:bg-cyan-400 ${
                        isAndroid || isFireTv ? "h-10 w-10" : "h-9 w-9"
                      }`}
                    >
                      {status === "playing" ? (
                        <Pause className="h-4 w-4 fill-slate-950" />
                      ) : (
                        <Play className="ml-0.5 h-4 w-4 fill-slate-950" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={playPrevChannel}
                      title="Canal anterior"
                      aria-label="Canal anterior"
                      className={`flex items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/80 text-slate-200 hover:border-cyan-400/50 hover:text-white ${
                        isAndroid || isFireTv ? "h-10 w-10" : "h-9 w-9"
                      }`}
                    >
                      <SkipBack className="h-4 w-4" />
                    </button>

                    {/* Timeshift Quick Rewind / Forward */}
                    {!activeChannel.isRadio && dvrWindowSeconds > 10 && (
                      <div className="flex items-center gap-1 rounded-xl border border-slate-800/80 bg-slate-950/75 p-1 backdrop-blur-md">
                        {dvrWindowSeconds >= 3600 && (
                          <button
                            type="button"
                            onClick={() => seekRelative(-3600)}
                            title="Retroceder 1 hora"
                            className="rounded-lg px-1.5 py-1 text-[10px] font-bold text-slate-300 hover:bg-slate-800 hover:text-cyan-300"
                          >
                            -1h
                          </button>
                        )}
                        {dvrWindowSeconds >= 900 && (
                          <button
                            type="button"
                            onClick={() => seekRelative(-900)}
                            title="Retroceder 15 minutos"
                            className="hidden rounded-lg px-1.5 py-1 text-[10px] font-bold text-slate-300 hover:bg-slate-800 hover:text-cyan-300 sm:inline-block"
                          >
                            -15m
                          </button>
                        )}
                        {dvrWindowSeconds >= 300 && (
                          <button
                            type="button"
                            onClick={() => seekRelative(-300)}
                            title="Retroceder 5 minutos"
                            className="rounded-lg px-1.5 py-1 text-[10px] font-bold text-slate-300 hover:bg-slate-800 hover:text-cyan-300"
                          >
                            -5m
                          </button>
                        )}
                        {dvrWindowSeconds >= 60 && (
                          <button
                            type="button"
                            onClick={() => seekRelative(-60)}
                            title="Retroceder 1 minuto"
                            className="rounded-lg px-1.5 py-1 text-[10px] font-bold text-slate-300 hover:bg-slate-800 hover:text-cyan-300"
                          >
                            -1m
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => seekRelative(-10)}
                          title="Retroceder 10 segundos"
                          className="flex items-center gap-0.5 rounded-lg px-1.5 py-1 text-[10px] font-bold text-slate-300 hover:bg-slate-800 hover:text-cyan-300"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>10s</span>
                        </button>
                        {!isAtLiveEdge && (
                          <button
                            type="button"
                            onClick={() => seekRelative(10)}
                            title="Adelantar 10 segundos"
                            className="flex items-center gap-0.5 rounded-lg px-1.5 py-1 text-[10px] font-bold text-slate-300 hover:bg-slate-800 hover:text-cyan-300"
                          >
                            <span>10s</span>
                            <RotateCw className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={playNextChannel}
                      title="Siguiente canal"
                      aria-label="Siguiente canal"
                      className={`flex items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/80 text-slate-200 hover:border-cyan-400/50 hover:text-white ${
                        isAndroid || isFireTv ? "h-10 w-10" : "h-9 w-9"
                      }`}
                    >
                      <SkipForward className="h-4 w-4" />
                    </button>

                    <div className="flex items-center gap-2 rounded-xl border border-slate-800/80 bg-slate-950/75 px-2.5 py-2 backdrop-blur-md sm:py-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          if (effectiveMuted) {
                            unmuteNow();
                          } else {
                            setMuted(true);
                          }
                        }}
                        aria-label={effectiveMuted ? "Activar sonido" : "Silenciar"}
                        className="text-slate-200 hover:text-cyan-400"
                      >
                        {effectiveMuted || volume === 0 ? (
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
                        value={effectiveMuted ? 0 : volume}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          setVolume(val);
                          if (val > 0) {
                            clearAutoplayMuted();
                            setMuted(false);
                          }
                        }}
                        aria-label="Control de volumen"
                        className="hidden h-1.5 w-16 cursor-pointer accent-cyan-400 sm:block sm:w-20"
                      />
                    </div>
                  </div>

                  {/* Right: Quality, PiP, Fullscreen */}
                  <div className="flex items-center gap-1.5">
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setShowQualityMenu((prev) => !prev)}
                        className="flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/80 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-cyan-400/50 hover:text-white"
                      >
                        <Settings className="h-3.5 w-3.5 text-cyan-400" />
                        <span>{currentQualityLabel}</span>
                      </button>

                      {showQualityMenu && (
                        <div className="absolute bottom-11 right-0 z-40 w-44 overflow-hidden rounded-xl border border-slate-700/80 bg-[#0b1120]/95 p-1.5 shadow-2xl backdrop-blur-xl">
                          <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                            Calidad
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
                        </div>
                      )}
                    </div>

                    {pipSupported && (
                      <button
                        type="button"
                        onClick={togglePiP}
                        aria-label="Picture in Picture"
                        title="Picture-in-Picture"
                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/80 text-slate-200 hover:border-cyan-400/50 hover:text-white"
                      >
                        <PictureInPicture2 className="h-4 w-4" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={toggleFullscreen}
                      aria-label={isFullscreen ? "Salir de pantalla completa" : "Pantalla completa"}
                      title="Pantalla completa"
                      className={`flex items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/80 text-slate-200 hover:border-cyan-400/50 hover:text-white ${
                        isAndroid || isFireTv ? "h-10 w-10" : "h-9 w-9"
                      }`}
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
            </>
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[#070b14] text-slate-400">
              {catalogLoading ? (
                <>
                  <Loader2 className="h-9 w-9 animate-spin text-cyan-400" />
                  <p className="text-xs font-semibold uppercase tracking-widest text-cyan-200">
                    Buscando canales en vivo verificados...
                  </p>
                </>
              ) : (
                <>
                  <Tv className="h-10 w-10 text-cyan-400/60" />
                  <p className="text-sm font-semibold">
                    Elegí un canal de la grilla para empezar a mirar
                  </p>
                </>
              )}
            </div>
          )}
        </div>

        {/* Side Mini Channel List (Zapping) */}
        {showMiniList && activeChannel && (
          <div className="h-[340px] w-full shrink-0 xl:h-auto xl:max-h-[540px] xl:w-80">
            <MiniChannelList
              currentChannel={activeChannel}
              onSelectChannel={(ch) => playChannel(ch)}
              onClose={() => setShowMiniList(false)}
            />
          </div>
        )}
      </div>

      {/* Live EPG Guide Strip (IPTVnator-inspired) */}
      {activeChannel && (currentProg || nextProg) && (
        <div className="flex flex-col gap-2 border-t border-slate-800/80 bg-[#0b1120] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 rounded-md bg-cyan-500/15 px-2 py-0.5 font-bold text-cyan-300">
                <Clock className="h-3 w-3" />
                AHORA
              </span>
              {currentProg ? (
                <>
                  <span className="truncate font-bold text-white">
                    {currentProg.title}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {formatTime(currentProg.start)} – {formatTime(currentProg.stop)}
                  </span>
                </>
              ) : (
                <span className="text-slate-400">Programación en vivo</span>
              )}
            </div>
            {currentProg && (
              <div className="mt-1.5 h-1.5 w-full max-w-md overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-sky-500 transition-all"
                  style={{ width: `${progPercent}%` }}
                />
              </div>
            )}
          </div>

          {nextProg && (
            <div className="shrink-0 text-xs text-slate-400 sm:text-right">
              <span className="font-semibold text-slate-500">Siguiente ({formatTime(nextProg.start)}): </span>
              <span className="font-medium text-slate-300">{nextProg.title}</span>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
