"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Hls from "hls.js";
import { buildProxyUrl } from "@/lib/proxyUtils";
import type { QualityLevel, StreamHeaders } from "@/types/iptv";

export type PlayerStatus = "loading" | "playing" | "paused" | "buffering" | "error";

interface UseHlsPlayerOptions {
  streamUrl: string;
  backupUrls?: string[];
  headers?: StreamHeaders;
  isRadio?: boolean;
  videoRef: React.RefObject<HTMLVideoElement | null>;
}

export function useHlsPlayer({
  streamUrl,
  backupUrls,
  headers,
  isRadio = false,
  videoRef,
}: UseHlsPlayerOptions) {
  const hlsRef = useRef<Hls | null>(null);
  const autoProxiedForMirrorRef = useRef<boolean>(false);
  const mediaRecoveryCountRef = useRef<number>(0);

  const allUrls = useMemo(() => {
    const list = [streamUrl, ...(backupUrls ?? [])].filter(Boolean);
    return Array.from(new Set(list));
  }, [streamUrl, backupUrls]);

  const requiresProxy = Boolean(headers?.referer || headers?.userAgent);

  const [mirrorIndex, setMirrorIndex] = useState<number>(0);
  const [useProxy, setUseProxy] = useState<boolean>(requiresProxy);
  const [reloadNonce, setReloadNonce] = useState<number>(0);
  const [status, setStatus] = useState<PlayerStatus>("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [failoverNote, setFailoverNote] = useState<string | null>(null);
  const [autoplayMuted, setAutoplayMuted] = useState<boolean>(false);
  const [levels, setLevels] = useState<QualityLevel[]>([]);
  const [currentLevel, setCurrentLevel] = useState<number>(-1);
  const [activeHeight, setActiveHeight] = useState<number | null>(null);
  const [seekStart, setSeekStart] = useState<number>(0);
  const [seekEnd, setSeekEnd] = useState<number>(0);
  const [currentTime, setCurrentTime] = useState<number>(0);

  const activeUrl = allUrls[mirrorIndex] ?? streamUrl;

  useEffect(() => {
    autoProxiedForMirrorRef.current = requiresProxy;
    mediaRecoveryCountRef.current = 0;
    setMirrorIndex(0);
    setFailoverNote(null);
    const isMixedContent =
      typeof window !== "undefined" &&
      window.location.protocol === "https:" &&
      streamUrl.startsWith("http://");
    setUseProxy(requiresProxy || isMixedContent);
    setLevels([]);
    setCurrentLevel(-1);
    setActiveHeight(null);
    setSeekStart(0);
    setSeekEnd(0);
    setCurrentTime(0);
    setErrorMessage(null);
    setStatus("loading");
  }, [streamUrl, requiresProxy]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeUrl) return;

    const effectiveUrl = useProxy ? buildProxyUrl(activeUrl, headers) : activeUrl;

    setStatus("loading");
    setErrorMessage(null);

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const attemptAutoPlay = () => {
      video
        .play()
        .then(() => {
          setFailoverNote(null);
        })
        .catch(() => {
          video.muted = true;
          setAutoplayMuted(true);
          video
            .play()
            .then(() => {
              setFailoverNote(null);
            })
            .catch(() => {
              setStatus("paused");
            });
        });
    };

    const advanceOrFail = (reason: string) => {
      if (!useProxy && !autoProxiedForMirrorRef.current) {
        autoProxiedForMirrorRef.current = true;
        setFailoverNote("Reintentando señal vía Proxy CORS...");
        setUseProxy(true);
        return;
      }

      if (mirrorIndex + 1 < allUrls.length) {
        const nextIdx = mirrorIndex + 1;
        autoProxiedForMirrorRef.current = false;
        mediaRecoveryCountRef.current = 0;
        setFailoverNote(
          `Señal caída — cambiando automáticamente al espejo ${nextIdx + 1}/${allUrls.length}...`
        );
        setUseProxy(false);
        setMirrorIndex(nextIdx);
        return;
      }

      setFailoverNote(null);
      setStatus("error");
      setErrorMessage(reason);
    };

    const handlePlaying = () => {
      setStatus("playing");
      setFailoverNote(null);
    };
    const handlePause = () => setStatus("paused");
    const handleWaiting = () => setStatus("buffering");
    const updateTimeshift = () => {
      let start = 0;
      let end = 0;
      if (video.seekable && video.seekable.length > 0) {
        start = video.seekable.start(0);
        end = video.seekable.end(video.seekable.length - 1);
      } else if (video.buffered && video.buffered.length > 0) {
        start = video.buffered.start(0);
        end = video.buffered.end(video.buffered.length - 1);
      }
      if (hlsRef.current?.liveSyncPosition && hlsRef.current.liveSyncPosition > end) {
        end = hlsRef.current.liveSyncPosition;
      }
      setSeekStart(start);
      setSeekEnd(end);
      setCurrentTime(video.currentTime || 0);
    };
    const handleNativeError = () => {
      if (isRadio) {
        advanceOrFail("No se pudo conectar con la transmisión de radio en vivo.");
      }
    };

    video.addEventListener("playing", handlePlaying);
    video.addEventListener("pause", handlePause);
    video.addEventListener("waiting", handleWaiting);
    video.addEventListener("timeupdate", updateTimeshift);
    video.addEventListener("progress", updateTimeshift);
    video.addEventListener("error", handleNativeError);
    const timeshiftTimer = setInterval(updateTimeshift, 1000);

    // Direct audio/radio streams (MP3, Icecast, etc.) play natively without HLS.js
    if (isRadio) {
      video.src = effectiveUrl;
      video.load();
      attemptAutoPlay();
    } else if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 3600,
        maxBufferLength: 45,
        manifestLoadingTimeOut: 15000,
        levelLoadingTimeOut: 15000,
        fragLoadingTimeOut: 18000,
      });

      hlsRef.current = hls;

      hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
        const parsedLevels: QualityLevel[] = data.levels
          .map((lvl, idx) => ({
            index: idx,
            height: lvl.height || 0,
            bitrate: lvl.bitrate || 0,
            label:
              lvl.height > 0
                ? `${lvl.height}p`
                : `${Math.round((lvl.bitrate || 0) / 1000)} kbps`,
          }))
          .sort((a, b) => b.height - a.height || b.bitrate - a.bitrate);

        setLevels(parsedLevels);
        setCurrentLevel(-1);
        attemptAutoPlay();
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (_event, data) => {
        const lvl = hls.levels[data.level];
        if (lvl && lvl.height > 0) {
          setActiveHeight(lvl.height);
        }
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (!data.fatal) return;

        if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
          hls.destroy();
          hlsRef.current = null;
          advanceOrFail(
            "Esta señal está temporalmente fuera de línea o bloqueada en su servidor de origen."
          );
        } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
          if (mediaRecoveryCountRef.current < 2) {
            mediaRecoveryCountRef.current += 1;
            hls.recoverMediaError();
          } else {
            hls.destroy();
            hlsRef.current = null;
            advanceOrFail("Error de decodificación de video en este stream.");
          }
        } else {
          hls.destroy();
          hlsRef.current = null;
          advanceOrFail("Ocurrió un error al reproducir este canal.");
        }
      });

      hls.loadSource(effectiveUrl);
      hls.attachMedia(video);
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = effectiveUrl;
      attemptAutoPlay();
    } else {
      setStatus("error");
      setErrorMessage("Tu navegador no soporta reproducción HLS (.m3u8).");
    }

    return () => {
      clearInterval(timeshiftTimer);
      video.removeEventListener("playing", handlePlaying);
      video.removeEventListener("pause", handlePause);
      video.removeEventListener("waiting", handleWaiting);
      video.removeEventListener("timeupdate", updateTimeshift);
      video.removeEventListener("progress", updateTimeshift);
      video.removeEventListener("error", handleNativeError);
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      if (isRadio) {
        video.removeAttribute("src");
        video.load();
      }
    };
  }, [activeUrl, allUrls.length, headers, isRadio, mirrorIndex, useProxy, reloadNonce, videoRef]);

  const setQuality = useCallback((levelIndex: number) => {
    setCurrentLevel(levelIndex);
    if (hlsRef.current) {
      hlsRef.current.currentLevel = levelIndex;
    }
  }, []);

  const retry = useCallback(() => {
    mediaRecoveryCountRef.current = 0;
    setReloadNonce((n) => n + 1);
  }, []);

  const toggleProxy = useCallback(() => {
    autoProxiedForMirrorRef.current = true;
    setUseProxy((prev) => !prev);
  }, []);

  const clearAutoplayMuted = useCallback(() => {
    setAutoplayMuted(false);
  }, []);

  const seekTo = useCallback(
    (targetTime: number) => {
      const video = videoRef.current;
      if (!video) return;
      const min = seekStart;
      const max = seekEnd > min ? seekEnd : targetTime;
      const clamped = Math.min(max, Math.max(min, targetTime));
      video.currentTime = clamped;
      setCurrentTime(clamped);
    },
    [videoRef, seekStart, seekEnd]
  );

  const seekRelative = useCallback(
    (deltaSeconds: number) => {
      const video = videoRef.current;
      if (!video) return;
      seekTo((video.currentTime || 0) + deltaSeconds);
    },
    [videoRef, seekTo]
  );

  const jumpToLive = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    const livePos = hlsRef.current?.liveSyncPosition ?? seekEnd;
    if (livePos > 0) {
      video.currentTime = livePos;
      setCurrentTime(livePos);
    }
    video.play().catch(() => {});
  }, [videoRef, seekEnd]);

  const dvrWindowSeconds = Math.max(0, seekEnd - seekStart);
  const behindLiveSeconds = Math.max(0, seekEnd - currentTime);
  const isAtLiveEdge = behindLiveSeconds < 8;

  return {
    status,
    errorMessage,
    failoverNote,
    autoplayMuted,
    clearAutoplayMuted,
    levels,
    currentLevel,
    activeHeight,
    useProxy,
    mirrorIndex,
    totalMirrors: allUrls.length,
    seekStart,
    seekEnd,
    currentTime,
    dvrWindowSeconds,
    behindLiveSeconds,
    isAtLiveEdge,
    seekTo,
    seekRelative,
    jumpToLive,
    setQuality,
    retry,
    toggleProxy,
  };
}
