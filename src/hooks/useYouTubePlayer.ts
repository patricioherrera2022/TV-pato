"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PlayerStatus } from "@/hooks/useHlsPlayer";

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  setVolume: (vol: number) => void;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  destroy: () => void;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        config: Record<string, unknown>
      ) => YTPlayerInstance;
      PlayerState?: {
        UNSTARTED: number;
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
        BUFFERING: number;
        CUED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<void> | null = null;

function loadYouTubeIframeApi(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.YT && window.YT.Player) return Promise.resolve();
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<void>((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (prev) prev();
      resolve();
    };
    const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!existing) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

interface UseYouTubePlayerOptions {
  iframeRef: React.RefObject<HTMLIFrameElement | null>;
  active: boolean;
  keyId?: string;
  volume: number;
  muted: boolean;
}

export function useYouTubePlayer({
  iframeRef,
  active,
  keyId,
  volume,
  muted,
}: UseYouTubePlayerOptions) {
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const [status, setStatus] = useState<PlayerStatus>("loading");
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [autoplayMuted, setAutoplayMuted] = useState<boolean>(false);

  useEffect(() => {
    if (!active || !keyId) {
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // Ignore destroy errors
        }
        playerRef.current = null;
      }
      setCurrentTime(0);
      setDuration(0);
      setStatus("loading");
      return;
    }

    let cancelled = false;
    let pollTimer: ReturnType<typeof setInterval> | null = null;

    setStatus("loading");
    setCurrentTime(0);
    setDuration(0);

    loadYouTubeIframeApi().then(() => {
      if (cancelled || !iframeRef.current || !window.YT?.Player) return;

      try {
        const player = new window.YT.Player(iframeRef.current, {
          events: {
            onReady: (ev: { target: YTPlayerInstance }) => {
              if (cancelled) return;
              playerRef.current = ev.target;
              ev.target.setVolume(Math.round(volume * 100));
              if (muted) {
                ev.target.mute();
              } else {
                ev.target.unMute();
              }
              ev.target.playVideo();

              // Check if browser muted autoplay
              setTimeout(() => {
                if (cancelled || !playerRef.current) return;
                try {
                  if (playerRef.current.isMuted() && !muted) {
                    setAutoplayMuted(true);
                  }
                } catch {
                  // Ignore
                }
              }, 800);
            },
            onStateChange: (ev: { data: number }) => {
              if (cancelled) return;
              const PS = window.YT?.PlayerState;
              if (!PS) return;
              if (ev.data === PS.PLAYING) setStatus("playing");
              else if (ev.data === PS.PAUSED) setStatus("paused");
              else if (ev.data === PS.BUFFERING) setStatus("buffering");
            },
          },
        });

        playerRef.current = player;

        pollTimer = setInterval(() => {
          const p = playerRef.current;
          if (!p) return;
          try {
            const ct = p.getCurrentTime?.() ?? 0;
            const dur = p.getDuration?.() ?? 0;
            if (Number.isFinite(ct)) setCurrentTime(ct);
            if (Number.isFinite(dur) && dur > 0) setDuration(dur);
          } catch {
            // Player not ready yet
          }
        }, 1000);
      } catch {
        setStatus("error");
      }
    });

    return () => {
      cancelled = true;
      if (pollTimer) clearInterval(pollTimer);
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // Ignore
        }
        playerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, keyId]);

  useEffect(() => {
    const p = playerRef.current;
    if (!p || !active) return;
    try {
      p.setVolume(Math.round(volume * 100));
      if (muted) p.mute();
      else p.unMute();
    } catch {
      // Ignore
    }
  }, [volume, muted, active]);

  const togglePlayPause = useCallback(() => {
    const p = playerRef.current;
    if (!p) return;
    try {
      if (status === "playing") p.pauseVideo();
      else p.playVideo();
    } catch {
      // Ignore
    }
  }, [status]);

  const seekTo = useCallback(
    (targetSeconds: number) => {
      const p = playerRef.current;
      if (!p) return;
      const clamped = Math.max(0, Math.min(duration > 0 ? duration : targetSeconds, targetSeconds));
      try {
        p.seekTo(clamped, true);
        setCurrentTime(clamped);
      } catch {
        // Ignore
      }
    },
    [duration]
  );

  const seekRelative = useCallback(
    (deltaSeconds: number) => {
      const p = playerRef.current;
      if (!p) return;
      try {
        const now = p.getCurrentTime?.() ?? currentTime;
        seekTo(now + deltaSeconds);
      } catch {
        // Ignore
      }
    },
    [currentTime, seekTo]
  );

  const jumpToLive = useCallback(() => {
    const p = playerRef.current;
    if (!p) return;
    try {
      const dur = p.getDuration?.() ?? duration;
      if (dur > 0) {
        p.seekTo(dur, true);
        setCurrentTime(dur);
      }
      p.playVideo();
    } catch {
      // Ignore
    }
  }, [duration]);

  const unmute = useCallback(() => {
    setAutoplayMuted(false);
    try {
      playerRef.current?.unMute();
      playerRef.current?.setVolume(Math.round((volume > 0 ? volume : 0.85) * 100));
    } catch {
      // Ignore
    }
  }, [volume]);

  const behindLiveSeconds = Math.max(0, duration - currentTime);
  const isAtLiveEdge = behindLiveSeconds < 12;

  return {
    status,
    currentTime,
    duration,
    behindLiveSeconds,
    isAtLiveEdge,
    autoplayMuted,
    togglePlayPause,
    seekTo,
    seekRelative,
    jumpToLive,
    unmute,
  };
}
