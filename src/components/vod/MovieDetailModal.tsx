"use client";

import React, { useEffect, useState } from "react";
import {
  Clock,
  ExternalLink,
  Film,
  Link2,
  Loader2,
  Play,
  Star,
  Users,
  X,
} from "lucide-react";
import type { Movie } from "@/types/vod";

interface MovieDetailModalProps {
  movie: Movie | null;
  loadingDetail: boolean;
  onClose: () => void;
  onPlayStream: (movie: Movie) => void;
  onAttachUserStream: (movie: Movie, streamUrl: string) => void;
}

const PROVIDER_TYPE_LABEL: Record<string, string> = {
  flatrate: "Suscripción",
  free: "Gratis",
  rent: "Alquiler",
  buy: "Compra",
};

export function MovieDetailModal({
  movie,
  loadingDetail,
  onClose,
  onPlayStream,
  onAttachUserStream,
}: MovieDetailModalProps) {
  const [showTrailer, setShowTrailer] = useState(false);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [customUrl, setCustomUrl] = useState("");

  useEffect(() => {
    setShowTrailer(false);
    setShowLinkInput(false);
    setCustomUrl(movie?.streamUrl ?? "");
  }, [movie?.id, movie?.streamUrl]);

  useEffect(() => {
    if (!movie) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [movie, onClose]);

  if (!movie) return null;

  const hasOwnStream = Boolean(movie.streamUrl);
  const canPlay = hasOwnStream || Boolean(movie.tmdbId);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Detalle de ${movie.title}`}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-md sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-slate-800 bg-[#0b1120] shadow-[0_24px_80px_-20px_rgba(0,216,255,0.3)]"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar ficha"
          className="absolute right-4 top-4 z-30 flex h-9 w-9 items-center justify-center rounded-full border border-slate-700/80 bg-slate-950/80 text-slate-200 backdrop-blur-md hover:border-cyan-400/60 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Hero Backdrop or Embedded Official YouTube Trailer */}
        <div className="relative aspect-video w-full overflow-hidden bg-black">
          {showTrailer && movie.trailerKey ? (
            <iframe
              src={`https://www.youtube.com/embed/${movie.trailerKey}?autoplay=1&rel=0&modestbranding=1`}
              title={`Tráiler de ${movie.title}`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full border-0"
            />
          ) : (
            <>
              <img
                src={movie.backdrop || movie.poster}
                alt={movie.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0b1120] via-[#0b1120]/40 to-transparent" />

              {movie.trailerKey && (
                <button
                  type="button"
                  onClick={() => setShowTrailer(true)}
                  className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-full border border-cyan-400/60 bg-slate-950/85 px-5 py-2.5 text-xs font-extrabold text-cyan-300 shadow-[0_0_30px_rgba(0,216,255,0.45)] backdrop-blur-md transition-transform hover:scale-105"
                >
                  <Play className="h-4 w-4 fill-cyan-300" />
                  <span>Ver tráiler oficial</span>
                </button>
              )}
            </>
          )}
        </div>

        {/* Content */}
        <div className="space-y-5 p-6">
          <div className="flex flex-col gap-4 sm:flex-row">
            <img
              src={movie.poster}
              alt={movie.title}
              referrerPolicy="no-referrer"
              className="hidden h-40 w-28 shrink-0 rounded-2xl border border-slate-800 object-cover shadow-xl sm:block"
            />
            <div className="min-w-0 flex-1 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                  {movie.title}
                </h2>
                {movie.rating !== undefined && movie.rating > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-bold text-amber-300">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {movie.rating}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span>{movie.year}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-cyan-400" />
                  {movie.duration}
                </span>
                {(movie.genres?.length ? movie.genres : [movie.genre]).map((g) => (
                  <span
                    key={g}
                    className="rounded-md bg-slate-800/90 px-2 py-0.5 text-[11px] font-semibold text-slate-300"
                  >
                    {g}
                  </span>
                ))}
              </div>

              <p className="text-sm leading-relaxed text-slate-300">
                {movie.synopsis}
              </p>

              {movie.cast && movie.cast.length > 0 && (
                <div className="flex items-start gap-2 pt-1 text-xs text-slate-400">
                  <Users className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400" />
                  <span>
                    <strong className="text-slate-300">Reparto:</strong>{" "}
                    {movie.cast.join(", ")}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-2.5 border-t border-slate-800/80 pt-4">
            {canPlay && (
              <button
                type="button"
                onClick={() => onPlayStream(movie)}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-500 px-5 py-2.5 text-xs font-extrabold text-slate-950 shadow-[0_0_24px_rgba(0,216,255,0.4)] hover:brightness-110"
              >
                <Play className="h-4 w-4 fill-slate-950" />
                <span>Reproducir en TV Pato</span>
              </button>
            )}

            {movie.trailerKey && (
              <button
                type="button"
                onClick={() => setShowTrailer((prev) => !prev)}
                className="flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-4 py-2.5 text-xs font-bold text-cyan-300 hover:bg-cyan-500/20"
              >
                <Film className="h-4 w-4" />
                <span>{showTrailer ? "Ocultar tráiler" : "Ver tráiler"}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowLinkInput((prev) => !prev)}
              className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:border-cyan-400/50 hover:text-white"
            >
              <Link2 className="h-4 w-4 text-cyan-400" />
              <span>{hasOwnStream ? "Cambiar URL propia" : "Vincular URL propia (.mp4/.m3u8)"}</span>
            </button>
          </div>

          {/* Link Own Stream Form */}
          {showLinkInput && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!customUrl.trim()) return;
                onAttachUserStream(movie, customUrl.trim());
                setShowLinkInput(false);
              }}
              className="flex flex-col gap-2 rounded-2xl border border-slate-800 bg-[#060911] p-3.5 sm:flex-row"
            >
              <input
                type="url"
                required
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                placeholder="https://... (tu archivo .mp4, .webm o .m3u8 hasta 4K/2K 60fps)"
                className="flex-1 rounded-xl border border-slate-800 bg-[#0b1120] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-cyan-400/60 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-cyan-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-cyan-400"
              >
                Guardar y reproducir
              </button>
            </form>
          )}

          {/* Legal Watch Providers in Argentina */}
          <div className="rounded-2xl border border-slate-800/90 bg-[#070b14] p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Dónde ver en Argentina
              </h3>
              {movie.watchProvidersLink && (
                <a
                  href={movie.watchProvidersLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-400 hover:underline"
                >
                  <span>Ver opciones en TMDB</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>

            {loadingDetail ? (
              <div className="flex items-center gap-2 py-2 text-xs text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
                <span>Consultando disponibilidad en Argentina...</span>
              </div>
            ) : movie.watchProviders && movie.watchProviders.length > 0 ? (
              <div className="flex flex-wrap gap-2.5">
                {movie.watchProviders.map((prov) => (
                  <a
                    key={prov.name}
                    href={movie.watchProvidersLink || "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 rounded-xl border border-slate-800 bg-[#0d1321] px-3 py-2 transition-colors hover:border-cyan-400/50"
                  >
                    <img
                      src={prov.logo}
                      alt={prov.name}
                      className="h-7 w-7 rounded-lg object-cover"
                    />
                    <div>
                      <div className="text-xs font-bold text-white">{prov.name}</div>
                      <div className="text-[10px] text-slate-400">
                        {PROVIDER_TYPE_LABEL[prov.type] ?? prov.type}
                      </div>
                    </div>
                  </a>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                No hay plataformas listadas para Argentina en este momento. Podés ver el tráiler oficial o vincular tu propio archivo de video arriba.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
