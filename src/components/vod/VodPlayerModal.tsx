"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Hls from "hls.js";
import {
  AlertTriangle,
  ArrowLeft,
  Gauge,
  Loader2,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  RotateCcw,
  RotateCw,
  Settings,
  Subtitles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { buildProxyUrl } from "@/lib/proxyUtils";
import type { Movie, VodProgressMap } from "@/types/vod";
import type { QualityLevel } from "@/types/iptv";

interface VodPlayerModalProps {
  movie: Movie | null;
  onClose: () => void;
  progressMap: VodProgressMap;
  onSaveProgress: (movieId: string, currentTime: number, duration: number) => void;
}

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "00:00";
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

function srtToVtt(srtText: string): string {
  const normalized = srtText.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
  if (normalized.startsWith("WEBVTT")) return normalized;
  const converted = normalized.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, "$1.$2");
  return `WEBVTT\n\n${converted}\n`;
}

function formatQualityLabel(height: number, bitrate: number, frameRate?: number): string {
  const fpsTag = frameRate && frameRate >= 50 ? " 60fps" : "";
  if (height >= 2100) return `4K (${height}p)${fpsTag}`;
  if (height >= 1400) return `2K (${height}p)${fpsTag}`;
  if (height > 0) return `${height}p${fpsTag}`;
  return `${Math.round(bitrate / 1000)} kbps`;
}

export function VodPlayerModal({
  movie,
  onClose,
  progressMap,
  onSaveProgress,
}: VodPlayerModalProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const overlayHideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [volume, setVolume] = useLocalStorage<number>("tvpato_volume_v1", 0.85);
  const [muted, setMuted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [levels, setLevels] = useState<QualityLevel[]>([]);
  const [currentLevel, setCurrentLevel] = useState(-1);
  const [activeLabel, setActiveLabel] = useState<string | null>(null);
  const [speed, setSpeed] = useState(1);
  const [showControls, setShowControls] = useState(true);
  const [showQualityMenu, setShowQualityMenu] = useState(false);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [useProxy, setUseProxy] = useState(false);
  const [subtitleUrl, setSubtitleUrl] = useState<string | null>(null);
  const [subtitlesEnabled, setSubtitlesEnabled] = useState(true);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [showOverlay, setShowOverlay] = useState(true);

  // Handle subtitle file upload
  const handleSubtitleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const raw = await file.text();
    const vtt = srtToVtt(raw);
    const blob = new Blob([vtt], { type: "text/vtt;charset=utf-8" });
    if (subtitleUrl) URL.revokeObjectURL(subtitleUrl);
    const url = URL.createObjectURL(blob);
    setSubtitleUrl(url);
    setSubtitlesEnabled(true);
  };

  useEffect(() => {
    return () => {
      if (subtitleUrl) URL.revokeObjectURL(subtitleUrl);
    };
  }, [subtitleUrl]);

  // Auto-hide overlay for iframe player after 5 seconds
  useEffect(() => {
    if (iframeLoaded && showOverlay) {
      overlayHideTimerRef.current = setTimeout(() => {
        setShowOverlay(false);
      }, 5000);
    }
    return () => {
      if (overlayHideTimerRef.current) clearTimeout(overlayHideTimerRef.current);
    };
  }, [iframeLoaded, showOverlay]);

  // Re-show overlay on mouse move or click
  useEffect(() => {
    if (!iframeLoaded) return;
    const handleMove = () => {
      setShowOverlay(true);
      if (overlayHideTimerRef.current) clearTimeout(overlayHideTimerRef.current);
      overlayHideTimerRef.current = setTimeout(() => {
        setShowOverlay(false);
      }, 4000);
    };
    containerRef.current?.addEventListener("mousemove", handleMove);
    containerRef.current?.addEventListener("click", handleMove);
    return () => {
      containerRef.current?.removeEventListener("mousemove", handleMove);
      containerRef.current?.removeEventListener("click", handleMove);
    };
  }, [iframeLoaded]);

  const revealControls = useCallback(() => {
    setShowControls(true);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      setShowControls(false);
      setShowQualityMenu(false);
      setShowSpeedMenu(false);
    }, 3500);
  }, []);

  useEffect(() => {
    setUseProxy(false);
    setSpeed(1);
    setLevels([]);
    setCurrentLevel(-1);
    setActiveLabel(null);
    setError(null);
    setIframeLoaded(false);
    setShowOverlay(true);
    if (overlayHideTimerRef.current) clearTimeout(overlayHideTimerRef.current);
  }, [movie]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !movie) return;

    const effectiveUrl = useProxy ? buildProxyUrl(movie.streamUrl) : movie.streamUrl;
    const saved = progressMap[movie.id];
    const resumeTime =
      saved && saved.currentTime > 5 && saved.currentTime < saved.duration - 15
        ? saved.currentTime
        : 0;

    setLoading(true);
    setError(null);

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const onPlay = () => {
      setPlaying(true);
      setLoading(false);
    };
    const onPause = () => setPlaying(false);
    const onWaiting = () => setLoading(true);
    const onCanPlay = () => setLoading(false);
    const onTimeUpdate = () => {
      const ct = video.currentTime || 0;
      const dur = video.duration || 0;
      setCurrentTime(ct);
      if (Number.isFinite(dur) && dur > 0) {
        setDuration(dur);
        if (Math.floor(ct) % 5 === 0) {
          onSaveProgress(movie.id, ct, dur);
        }
      }
    };

    video.addEventListener("playing", onPlay);
    video.addEventListener("pause", onPause);
    video.addEventListener("waiting", onWaiting);
    video.addEventListener("canplay", onCanPlay);
    video.addEventListener("timeupdate", onTimeUpdate);

    const isHls =
      movie.streamType === "hls" || movie.streamUrl.toLowerCase().includes(".m3u8");

    if (isHls && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        capLevelToPlayerSize: false, // Allow full 2K / 4K 60fps levels!
        maxBufferLength: 60,
        maxMaxBufferLength: 120,
        startPosition: resumeTime > 0 ? resumeTime : -1,
      });

      hlsRef.current = hls;

      hls.on(Hls.Events.MANIFEST_PARSED, (_ev, data) => {
        const parsed: QualityLevel[] = data.levels
          .map((lvl, idx) => ({
            index: idx,
            height: lvl.height || 0,
            bitrate: lvl.bitrate || 0,
            label: formatQualityLabel(lvl.height || 0, lvl.bitrate || 0, lvl.frameRate),
          }))
          .sort((a, b) => b.height - a.height || b.bitrate - a.bitrate);
        setLevels(parsed);
        video.play().catch(() => setLoading(false));
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (_ev, data) => {
        const lvl = hls.levels[data.level];
        if (lvl) {
          setActiveLabel(formatQualityLabel(lvl.height || 0, lvl.bitrate || 0, lvl.frameRate));
        }
      });

      hls.on(Hls.Events.ERROR, (_ev, data) => {
        if (!data.fatal) return;
        if (data.type === Hls.ErrorTypes.NETWORK_ERROR && !useProxy) {
          setUseProxy(true);
          return;
        }
        setLoading(false);
        setError("No se pudo cargar esta película. Verificá tu conexión o el enlace.");
      });

      hls.loadSource(effectiveUrl);
      hls.attachMedia(video);
    } else {
      video.src = effectiveUrl;
      video.addEventListener(
        "loadedmetadata",
        () => {
          if (resumeTime > 0) video.currentTime = resumeTime;
          video.play().catch(() => setLoading(false));
        },
        { once: true }
      );
      video.onerror = () => {
        if (!useProxy) {
          setUseProxy(true);
        } else {
          setLoading(false);
          setError("No se pudo reproducir el archivo de video.");
        }
      };
    }

    return () => {
      if (video.currentTime > 0 && video.duration > 0) {
        onSaveProgress(movie.id, video.currentTime, video.duration);
      }
      video.removeEventListener("playing", onPlay);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("waiting", onWaiting);
      video.removeEventListener("canplay", onCanPlay);
      video.removeEventListener("timeupdate", onTimeUpdate);
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      video.removeAttribute("src");
      video.load();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [movie, useProxy]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = muted ? 0 : volume;
      videoRef.current.muted = muted;
      videoRef.current.playbackRate = speed;
    }
  }, [volume, muted, speed, movie]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => { });
    else v.pause();
    revealControls();
  }, [revealControls]);

  const seekBy = useCallback(
    (delta: number) => {
      const v = videoRef.current;
      if (!v) return;
      const next = Math.max(0, Math.min(duration || v.duration || 0, (v.currentTime || 0) + delta));
      v.currentTime = next;
      setCurrentTime(next);
      revealControls();
    },
    [duration, revealControls]
  );

  const toggleFullscreen = useCallback(async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) await el.requestFullscreen();
      else await document.exitFullscreen();
    } catch {
      // Ignore
    }
  }, []);

  const togglePiP = useCallback(async () => {
    const v = videoRef.current;
    if (!v || !document.pictureInPictureEnabled) return;
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else await v.requestPictureInPicture();
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    if (!movie) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.fullscreenElement) onClose();
      else if (e.key === " ") {
        e.preventDefault();
        togglePlay();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        seekBy(-10);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        seekBy(10);
      } else if (e.key.toLowerCase() === "f") {
        toggleFullscreen();
      } else if (e.key.toLowerCase() === "m") {
        setMuted((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [movie, onClose, togglePlay, seekBy, toggleFullscreen]);

  if (!movie) return null;

  // TMDB movies (no custom stream attached) are played through the PlayLatin
  // standard iframe player: https://playlatinsrc.co/movie/{id}
  const playLatinId = movie.tmdbId ? String(movie.tmdbId) : null;
  const usePlayLatin = Boolean(playLatinId && !movie.streamUrl);

  if (usePlayLatin && playLatinId) {
    return (
      <div
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        aria-label={`Reproduciendo película ${movie.title}`}
        className="fixed inset-0 z-50 flex flex-col bg-black"
      >
        <iframe
          src={`https://playlatinsrc.co/movie/${playLatinId}?language=es-LA&quality=best`}
          title={movie.title}
          allowFullScreen
          allow="autoplay; fullscreen; picture-in-picture"
          onLoad={() => setIframeLoaded(true)}
          className="h-full w-full border-0"
        />

        {!iframeLoaded && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-black/70">
            <Loader2 className="h-11 w-11 animate-spin text-cyan-400" />
            <p className="mt-3 text-xs font-bold uppercase tracking-widest text-cyan-200">
              Cargando reproductor...
            </p>
          </div>
        )}

        {/* Top Bar (auto-hides after 4s, re-shown on mouse move) */}
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-3 px-5 py-4 transition-opacity duration-300 ${showOverlay ? "opacity-100" : "opacity-0"}`}
        >
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar reproductor"
              className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-900/80 text-white hover:border-cyan-400/60"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h2 className="truncate text-base font-extrabold text-white">
                {movie.title}
              </h2>
              <p className="text-xs text-slate-400">
                {movie.genre} · {movie.year}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? "Salir de pantalla completa" : "Pantalla completa"}
            className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-900/80 text-white hover:border-cyan-400/60"
          >
            {isFullscreen ? (
              <Minimize className="h-5 w-5" />
            ) : (
              <Maximize className="h-5 w-5" />
            )}
          </button>
        </div>

        {/* Bottom hint (only shown briefly after load or mouse move) */}
        {showOverlay && iframeLoaded && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-center pb-4">
            <p className="rounded-full bg-black/50 px-3 py-1 text-xs font-medium text-slate-300">
              Mueve el mouse para mostrar controles
            </p>
          </div>
        )}
      </div>
    );
  }

  const qualityBtnLabel =
    currentLevel === -1
      ? activeLabel
        ? `Auto (${activeLabel})`
        : "Auto"
      : levels.find((l) => l.index === currentLevel)?.label ?? "Auto";

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Reproduciendo película ${movie.title}`}
      onMouseMove={revealControls}
      onClick={() => {
        revealControls();
        setShowQualityMenu(false);
        setShowSpeedMenu(false);
      }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black"
    >
      <video
        ref={videoRef}
        playsInline
        crossOrigin="anonymous"
        onClick={togglePlay}
        onDoubleClick={toggleFullscreen}
        className="h-full w-full object-contain"
      >
        {subtitleUrl && subtitlesEnabled && (
          <track
            kind="subtitles"
            src={subtitleUrl}
            srcLang="es"
            label="Español"
            default
          />
        )}
      </video>

      {loading && !error && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-black/50">
          <Loader2 className="h-11 w-11 animate-spin text-cyan-400" />
          <p className="mt-3 text-xs font-bold uppercase tracking-widest text-cyan-200">
            Cargando {movie.resolution}...
          </p>
        </div>
      )}

      {error && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#060911]/95 px-6 text-center">
          <AlertTriangle className="mb-3 h-10 w-10 text-amber-400" />
          <h3 className="text-base font-bold text-white">{error}</h3>
          <button
            type="button"
            onClick={onClose}
            className="mt-5 rounded-xl bg-cyan-500 px-5 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400"
          >
            Volver a Películas
          </button>
        </div>
      )}

      {/* Top Bar */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-3 bg-gradient-to-b from-black/90 via-black/50 to-transparent px-5 py-4 transition-opacity duration-300 ${showControls || !playing ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar reproductor"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-900/80 text-white hover:border-cyan-400/60"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h2 className="truncate text-base font-extrabold text-white">
              {movie.title}
            </h2>
            <p className="text-xs text-slate-400">
              {movie.genre} · {movie.year} ·{" "}
              <span className="font-bold text-cyan-300">{movie.resolution}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Cinema Controls */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-black/95 via-black/75 to-transparent px-5 pb-5 pt-10 transition-opacity duration-300 ${showControls || !playing ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
      >
        {/* Scrubber */}
        <div className="mb-3 flex items-center gap-3">
          <span className="w-14 text-right font-mono text-xs text-slate-300">
            {formatDuration(currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={duration || 100}
            step={0.5}
            value={currentTime}
            onChange={(e) => {
              const val = parseFloat(e.target.value);
              if (videoRef.current) videoRef.current.currentTime = val;
              setCurrentTime(val);
            }}
            aria-label="Progreso de la película"
            className="h-1.5 flex-1 cursor-pointer accent-cyan-400"
          />
          <span className="w-14 font-mono text-xs text-slate-400">
            {formatDuration(duration)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlay}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500 text-slate-950 shadow-[0_0_16px_rgba(0,216,255,0.45)] hover:bg-cyan-400"
            >
              {playing ? (
                <Pause className="h-5 w-5 fill-slate-950" />
              ) : (
                <Play className="ml-0.5 h-5 w-5 fill-slate-950" />
              )}
            </button>

            <button
              type="button"
              onClick={() => seekBy(-10)}
              title="Retroceder 10s"
              className="flex items-center gap-1 rounded-xl border border-slate-700/80 bg-slate-900/80 px-2.5 py-2 text-xs font-bold text-slate-200 hover:border-cyan-400/50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>10s</span>
            </button>

            <button
              type="button"
              onClick={() => seekBy(10)}
              title="Adelantar 10s"
              className="flex items-center gap-1 rounded-xl border border-slate-700/80 bg-slate-900/80 px-2.5 py-2 text-xs font-bold text-slate-200 hover:border-cyan-400/50"
            >
              <span>10s</span>
              <RotateCw className="h-3.5 w-3.5" />
            </button>

            <div className="hidden items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/75 px-2.5 py-1.5 sm:flex">
              <button
                type="button"
                onClick={() => setMuted((prev) => !prev)}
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
                className="h-1.5 w-20 cursor-pointer accent-cyan-400"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Subtitles (.srt / .vtt) */}
            <label
              title="Cargar subtítulos (.srt o .vtt)"
              className={`flex cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-bold transition-colors ${subtitleUrl && subtitlesEnabled
                ? "border-cyan-400/60 bg-cyan-500/20 text-cyan-300"
                : "border-slate-700/80 bg-slate-900/80 text-slate-200 hover:border-cyan-400/50"
                }`}
            >
              <Subtitles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">CC</span>
              <input
                type="file"
                accept=".vtt,.srt"
                onChange={handleSubtitleFile}
                className="hidden"
              />
            </label>
            {subtitleUrl && (
              <button
                type="button"
                onClick={() => setSubtitlesEnabled((prev) => !prev)}
                className="rounded-xl border border-slate-700/80 bg-slate-900/80 px-2 py-2 text-[11px] font-bold text-slate-300 hover:text-white"
              >
                {subtitlesEnabled ? "ON" : "OFF"}
              </button>
            )}

            {/* Speed */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowSpeedMenu((p) => !p);
                  setShowQualityMenu(false);
                }}
                className="flex items-center gap-1 rounded-xl border border-slate-700/80 bg-slate-900/80 px-2.5 py-2 text-xs font-bold text-slate-200 hover:border-cyan-400/50"
              >
                <Gauge className="h-3.5 w-3.5 text-cyan-400" />
                <span>{speed}x</span>
              </button>
              {showSpeedMenu && (
                <div className="absolute bottom-12 right-0 z-40 w-28 rounded-xl border border-slate-700 bg-[#0b1120]/95 p-1 shadow-2xl">
                  {SPEEDS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setSpeed(s);
                        setShowSpeedMenu(false);
                      }}
                      className={`block w-full rounded-lg px-3 py-1.5 text-left text-xs font-semibold ${speed === s
                        ? "bg-cyan-500/20 text-cyan-300"
                        : "text-slate-300 hover:bg-slate-800"
                        }`}
                    >
                      {s}x
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Quality (up to 4K / 2K 60fps) */}
            {levels.length > 0 && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setShowQualityMenu((p) => !p);
                    setShowSpeedMenu(false);
                  }}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/80 px-3 py-2 text-xs font-bold text-slate-200 hover:border-cyan-400/50"
                >
                  <Settings className="h-3.5 w-3.5 text-cyan-400" />
                  <span>{qualityBtnLabel}</span>
                </button>
                {showQualityMenu && (
                  <div className="absolute bottom-12 right-0 z-40 w-48 rounded-xl border border-slate-700 bg-[#0b1120]/95 p-1.5 shadow-2xl">
                    <div className="px-2.5 py-1 text-[10px] font-bold uppercase text-slate-500">
                      Calidad (hasta 4K / 2K 60fps)
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentLevel(-1);
                        if (hlsRef.current) hlsRef.current.currentLevel = -1;
                        setShowQualityMenu(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-semibold ${currentLevel === -1
                        ? "bg-cyan-500/20 text-cyan-300"
                        : "text-slate-300 hover:bg-slate-800"
                        }`}
                    >
                      <span>Automática</span>
                    </button>
                    {levels.map((lvl) => (
                      <button
                        key={lvl.index}
                        type="button"
                        onClick={() => {
                          setCurrentLevel(lvl.index);
                          if (hlsRef.current) hlsRef.current.currentLevel = lvl.index;
                          setShowQualityMenu(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-semibold ${currentLevel === lvl.index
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
            )}

            <button
              type="button"
              onClick={togglePiP}
              title="Picture-in-Picture"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/80 text-slate-200 hover:border-cyan-400/50"
            >
              <PictureInPicture2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              title="Pantalla completa"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/80 text-slate-200 hover:border-cyan-400/50"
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
  );
}
