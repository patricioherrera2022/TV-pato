"use client";

import React, { useMemo, useState } from "react";
import {
  ClipboardPaste,
  FileUp,
  Film,
  Info,
  Link2,
  Loader2,
  Play,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { BUILTIN_VOD_MOVIES } from "@/data/vodMovies";
import { TMDB_MOVIE_GENRES } from "@/lib/genres";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useTmdbCatalog } from "@/hooks/useTmdbCatalog";
import { VodPlayerModal } from "@/components/vod/VodPlayerModal";
import { MovieDetailModal } from "@/components/vod/MovieDetailModal";
import { parseM3U } from "@/lib/m3uParser";
import { buildProxyUrl } from "@/lib/proxyUtils";
import type { Movie, VodProgressMap } from "@/types/vod";

const LIVE_TV_GROUPS = new Set([
  "Noticias",
  "TV Abierta",
  "Deportes",
  "Radios",
  "Música",
  "Religión",
  "Cultura",
]);

const LIVE_CHANNEL_NAME_REGEX =
  /\b(tv\s?p[uú]blica|telefe|el trece|am[eé]rica tv|canal \d+|c5n|tn\b|ln\+|a24|cr[oó]nica|radio |fm\b|espn|fox sports|tnt sports|dsports|tyc sports|deportv|news|noticias|live tv|24\/7)\b/i;

function isVodMovieEntry(ch: {
  name: string;
  url: string;
  group: string;
  isRadio?: boolean;
}): boolean {
  if (ch.isRadio) return false;
  const lowerUrl = ch.url.toLowerCase();
  if (
    /\.(mp4|mkv|webm|m4v|mov|avi)(\?|$)/i.test(lowerUrl) ||
    /\/(movie|movies|vod|peliculas|pelicula|film|cinema)\//i.test(lowerUrl)
  ) {
    return true;
  }
  if (LIVE_TV_GROUPS.has(ch.group)) return false;
  if (LIVE_CHANNEL_NAME_REGEX.test(ch.name)) return false;

  const lowerGroup = ch.group.toLowerCase();
  return (
    lowerGroup.includes("cine") ||
    lowerGroup.includes("pel") ||
    lowerGroup.includes("movie") ||
    lowerGroup.includes("vod") ||
    lowerGroup.includes("estreno") ||
    lowerGroup.includes("terror") ||
    lowerGroup.includes("acci")
  );
}

export function MoviesSection() {
  const [customMovies, setCustomMovies] = useLocalStorage<Movie[]>(
    "tvpato_custom_movies_v1",
    []
  );
  const [progressMap, setProgressMap] = useLocalStorage<VodProgressMap>(
    "tvpato_vod_progress_v1",
    {}
  );

  const [selectedGenreId, setSelectedGenreId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeMovie, setActiveMovie] = useState<Movie | null>(null);
  const [detailMovie, setDetailMovie] = useState<Movie | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [addOpen, setAddOpen] = useState(false);
  const [modalTab, setModalTab] = useState<"single" | "m3u">("single");

  // Single movie form state
  const [title, setTitle] = useState("");
  const [streamUrl, setStreamUrl] = useState("");
  const [poster, setPoster] = useState("");
  const [genre, setGenre] = useState("Cine");
  const [resolution, setResolution] = useState("2K 60fps");

  // M3U VOD import state
  const [m3uUrl, setM3uUrl] = useState("");
  const [m3uText, setM3uText] = useState("");
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  const {
    movies: tmdbMovies,
    loading: tmdbLoading,
    loadingMore,
    hasMore,
    configured: tmdbConfigured,
    loadMore,
    loadMovieDetail,
  } = useTmdbCatalog(selectedGenreId, searchQuery);

  // Merge user custom movies first, then TMDB catalog (or built-in open movies fallback when TMDB key isn't set)
  const displayedMovies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const selectedGenreName =
      selectedGenreId !== null
        ? TMDB_MOVIE_GENRES.find((g) => g.id === selectedGenreId)?.name
        : null;

    const matchingCustom = customMovies.filter((m) => {
      if (selectedGenreName && m.genre.toLowerCase() !== selectedGenreName.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      return m.title.toLowerCase().includes(q) || m.genre.toLowerCase().includes(q);
    });

    if (tmdbConfigured) {
      const customByTmdbId = new Map(
        customMovies
          .filter((c) => c.tmdbId)
          .map((c) => [c.tmdbId as number, c])
      );
      const tmdbWithUserStreams = tmdbMovies
        .filter((m) => !m.tmdbId || !customByTmdbId.has(m.tmdbId))
        .map((m) => m);
      return [...matchingCustom, ...tmdbWithUserStreams];
    }

    const matchingBuiltin = BUILTIN_VOD_MOVIES.filter((m) => {
      if (selectedGenreName && m.genre.toLowerCase() !== selectedGenreName.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      return m.title.toLowerCase().includes(q) || m.genre.toLowerCase().includes(q);
    });

    return [...matchingCustom, ...matchingBuiltin];
  }, [customMovies, tmdbMovies, tmdbConfigured, searchQuery, selectedGenreId]);

  const handleSaveProgress = (
    movieId: string,
    currentTime: number,
    duration: number
  ) => {
    setProgressMap((prev) => ({
      ...prev,
      [movieId]: { currentTime, duration, updatedAt: Date.now() },
    }));
  };

  const handleCardClick = async (movie: Movie) => {
    // If it's a direct custom/demo movie with a streamUrl and no TMDB id, play immediately
    if (movie.streamUrl && !movie.tmdbId) {
      setActiveMovie(movie);
      return;
    }

    // Open rich TMDB detail modal and fetch full metadata + trailer + watch providers (AR)
    setDetailMovie(movie);
    if (movie.tmdbId) {
      setLoadingDetail(true);
      try {
        const enriched = await loadMovieDetail(movie);
        setDetailMovie((prev) => (prev?.id === movie.id ? enriched : prev));
      } finally {
        setLoadingDetail(false);
      }
    }
  };

  const handleAttachUserStream = (movie: Movie, url: string) => {
    const updated: Movie = {
      ...movie,
      streamUrl: url,
      streamType: url.toLowerCase().includes(".m3u8") ? "hls" : "mp4",
      isCustom: true,
    };
    setCustomMovies((prev) => {
      const filtered = prev.filter((m) => m.id !== updated.id);
      return [updated, ...filtered];
    });
    setDetailMovie(null);
    setActiveMovie(updated);
  };

  const handleAddMovie = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !streamUrl.trim()) return;
    const isHls = streamUrl.toLowerCase().includes(".m3u8");
    const newMovie: Movie = {
      id: `vod_custom_${Date.now().toString(36)}`,
      title: title.trim(),
      year: new Date().getFullYear(),
      duration: "VOD",
      genre: genre.trim() || "Cine",
      resolution,
      fps: 60,
      poster:
        poster.trim() ||
        "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=600&q=80",
      synopsis: "Película agregada localmente.",
      streamUrl: streamUrl.trim(),
      streamType: isHls ? "hls" : "mp4",
      isCustom: true,
    };
    setCustomMovies((prev) => [newMovie, ...prev]);
    setTitle("");
    setStreamUrl("");
    setPoster("");
    setAddOpen(false);
    setActiveMovie(newMovie);
  };

  const importFromM3uContent = (content: string) => {
    const channels = parseM3U(content);
    if (channels.length === 0) {
      throw new Error("No se encontraron enlaces válidos en la lista M3U.");
    }

    const vodOnly = channels.filter(isVodMovieEntry);
    if (vodOnly.length === 0) {
      throw new Error(
        "Esta lista solo contiene canales de TV en vivo y no películas VOD (.mp4/.mkv/Cine). Cargala desde «Listas M3U» en la sección de TV en Vivo."
      );
    }

    const movies: Movie[] = vodOnly.slice(0, 500).map((ch) => ({
      id: `vod_${ch.id}`,
      title: ch.name,
      year: new Date().getFullYear(),
      duration: "VOD",
      genre: ch.group || "Cine",
      resolution: ch.quality || "HD",
      fps: 60,
      poster:
        ch.logo ||
        "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=600&q=80",
      synopsis: `Película VOD (${ch.group || "Cine"}).`,
      streamUrl: ch.url,
      streamType: ch.url.toLowerCase().includes(".m3u8") ? "hls" : "mp4",
      isCustom: true,
    }));

    setCustomMovies((prev) => {
      const existingUrls = new Set(prev.map((m) => m.streamUrl));
      const fresh = movies.filter((m) => !existingUrls.has(m.streamUrl));
      return [...fresh, ...prev];
    });
    setAddOpen(false);
    setM3uUrl("");
    setM3uText("");
  };

  const handleImportM3uUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!m3uUrl.trim()) return;
    setImporting(true);
    setImportError(null);
    try {
      const res = await fetch(`${buildProxyUrl(m3uUrl.trim())}&raw=1`);
      if (!res.ok) throw new Error("No se pudo descargar la lista M3U.");
      const text = await res.text();
      importFromM3uContent(text);
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : "Error al importar lista M3U."
      );
    } finally {
      setImporting(false);
    }
  };

  const handleImportM3uFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    try {
      const text = await file.text();
      importFromM3uContent(text);
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : "Archivo M3U inválido."
      );
    }
  };

  return (
    <section className="mx-auto w-full max-w-[1680px] px-4 py-6 lg:px-6">
      {/* Header */}
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Film className="h-6 w-6 text-cyan-400" />
            <h1 className="text-2xl font-extrabold tracking-tight text-white">
              Películas On Demand
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-bold text-cyan-300">
              <Sparkles className="h-3 w-3" />
              {tmdbConfigured ? "Catálogo TMDB · 2K/4K 60fps" : "Hasta 2K / 4K · 60fps"}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Tendencias, búsqueda, tráilers oficiales, dónde ver en Argentina y reproductor VOD propio con subtítulos .SRT/.VTT.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar película..."
              className="rounded-xl border border-slate-800 bg-[#0d1321] py-2 pl-8 pr-3 text-xs text-slate-100 placeholder-slate-500 focus:border-cyan-400/60 focus:outline-none"
            />
          </div>

          {customMovies.length > 0 && (
            <button
              type="button"
              onClick={() => setCustomMovies([])}
              title="Eliminar todas las películas importadas"
              className="flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Limpiar importadas ({customMovies.length})</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setImportError(null);
              setAddOpen(true);
            }}
            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-500 px-4 py-2 text-xs font-extrabold text-slate-950 shadow-[0_0_20px_rgba(0,216,255,0.3)] hover:brightness-110"
          >
            <Plus className="h-4 w-4" />
            <span>Agregar película / M3U</span>
          </button>
        </div>
      </div>

      {/* Notice if TMDB_API_KEY is not configured yet */}
      {!tmdbConfigured && (
        <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-3 text-xs text-cyan-100">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
          <p>
            Mostrando películas abiertas de respaldo. Para activar la cartelera completa de{" "}
            <strong>TMDB</strong> (tendencias, géneros, tráilers y «Dónde ver en Argentina»), agregá{" "}
            <code className="rounded bg-slate-900/80 px-1.5 py-0.5 text-cyan-300">TMDB_API_KEY</code> en{" "}
            <code className="rounded bg-slate-900/80 px-1.5 py-0.5 text-cyan-300">.env.local</code> o en las variables de entorno de Vercel.
          </p>
        </div>
      )}

      {/* Genre Pills */}
      <div className="mb-6 flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        <button
          type="button"
          onClick={() => setSelectedGenreId(null)}
          className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold transition-all ${
            selectedGenreId === null
              ? "border-cyan-400/60 bg-cyan-500/15 text-cyan-300 shadow-[0_0_14px_rgba(0,216,255,0.2)]"
              : "border-slate-800 bg-[#0d1321] text-slate-300 hover:border-slate-700 hover:text-white"
          }`}
        >
          Tendencias
        </button>
        {TMDB_MOVIE_GENRES.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => setSelectedGenreId(g.id)}
            className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold transition-all ${
              selectedGenreId === g.id
                ? "border-cyan-400/60 bg-cyan-500/15 text-cyan-300 shadow-[0_0_14px_rgba(0,216,255,0.2)]"
                : "border-slate-800 bg-[#0d1321] text-slate-300 hover:border-slate-700 hover:text-white"
            }`}
          >
            {g.name}
          </button>
        ))}
      </div>

      {/* Loading Skeletons */}
      {tmdbLoading && displayedMovies.length === 0 ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {Array.from({ length: 12 }).map((_, i) => (
            <div
              key={i}
              className="overflow-hidden rounded-2xl border border-slate-800/70 bg-[#0d1321]"
            >
              <div className="aspect-[2/3] animate-pulse bg-slate-800/60" />
              <div className="space-y-2 p-3">
                <div className="h-4 w-3/4 animate-pulse rounded bg-slate-800/80" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-slate-800/50" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {displayedMovies.map((movie) => {
            const prog = progressMap[movie.id];
            const pct =
              prog && prog.duration > 0
                ? Math.min(100, Math.round((prog.currentTime / prog.duration) * 100))
                : 0;

            return (
              <div
                key={movie.id}
                role="button"
                tabIndex={0}
                onClick={() => handleCardClick(movie)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleCardClick(movie);
                  }
                }}
                className="group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-slate-800/90 bg-[#0d1321] transition-all duration-300 hover:-translate-y-1.5 hover:border-cyan-400/60 hover:shadow-[0_16px_36px_-10px_rgba(0,216,255,0.28)]"
              >
                <div className="relative aspect-[2/3] w-full overflow-hidden bg-[#070b14]">
                  <img
                    src={movie.poster}
                    alt={movie.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />

                  <span className="absolute left-2.5 top-2.5 rounded-lg border border-cyan-400/40 bg-slate-950/85 px-2 py-0.5 text-[10px] font-extrabold text-cyan-300 backdrop-blur-md">
                    {movie.streamUrl ? movie.resolution : "TMDB"}
                  </span>

                  {movie.rating !== undefined && movie.rating > 0 && (
                    <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-0.5 rounded-lg bg-slate-950/85 px-1.5 py-0.5 text-[10px] font-bold text-amber-300 backdrop-blur-md">
                      <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                      {movie.rating}
                    </span>
                  )}

                  {movie.isCustom && !movie.tmdbId && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCustomMovies((prev) => prev.filter((m) => m.id !== movie.id));
                      }}
                      title="Eliminar película"
                      className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-slate-950/80 text-slate-400 hover:bg-red-500/20 hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}

                  <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-cyan-400 text-slate-950 shadow-[0_0_28px_rgba(0,216,255,0.65)]">
                      <Play className="ml-0.5 h-6 w-6 fill-slate-950" />
                    </div>
                  </div>

                  {pct > 2 && (
                    <div className="absolute inset-x-0 bottom-0 h-1.5 bg-slate-900/90">
                      <div className="h-full bg-cyan-400" style={{ width: `${pct}%` }} />
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between p-3">
                  <div>
                    <h3 className="line-clamp-1 text-sm font-bold text-white group-hover:text-cyan-300">
                      {movie.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-[11px] text-slate-400">
                      {movie.synopsis}
                    </p>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[10px] font-semibold text-slate-500">
                    <span className="truncate">{movie.genre}</span>
                    <span className="shrink-0">{movie.year}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Load More TMDB Pagination */}
      {tmdbConfigured && hasMore && (
        <div className="mt-8 flex justify-center">
          <button
            type="button"
            disabled={loadingMore}
            onClick={loadMore}
            className="flex items-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-6 py-2.5 text-sm font-bold text-cyan-300 hover:bg-cyan-500/20 disabled:opacity-50"
          >
            {loadingMore && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Cargar más películas</span>
          </button>
        </div>
      )}

      {/* Mandatory TMDB Attribution Footer */}
      <footer className="mt-10 flex flex-col items-center justify-center gap-2 border-t border-slate-800/80 pt-6 text-center text-[11px] text-slate-500 sm:flex-row sm:gap-3">
        <span className="rounded-md bg-[#01b4e4]/15 px-2 py-0.5 font-extrabold tracking-wider text-[#01b4e4]">
          TMDB
        </span>
        <span>
          This product uses the TMDB API but is not endorsed or certified by TMDB.
        </span>
      </footer>

      {/* Add Movie or Import M3U Modal */}
      {addOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setAddOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl border border-slate-800 bg-[#0b1120] p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-white">
                Agregar películas (VOD local)
              </h2>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-800 bg-[#060911] p-1">
              <button
                type="button"
                onClick={() => {
                  setModalTab("single");
                  setImportError(null);
                }}
                className={`rounded-xl py-2 text-xs font-bold ${
                  modalTab === "single"
                    ? "bg-cyan-500 text-slate-950"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Una película
              </button>
              <button
                type="button"
                onClick={() => {
                  setModalTab("m3u");
                  setImportError(null);
                }}
                className={`rounded-xl py-2 text-xs font-bold ${
                  modalTab === "m3u"
                    ? "bg-cyan-500 text-slate-950"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Importar lista M3U
              </button>
            </div>

            {modalTab === "single" ? (
              <form onSubmit={handleAddMovie} className="space-y-3">
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Título de la película"
                  className="w-full rounded-xl border border-slate-800 bg-[#060911] px-3.5 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:border-cyan-400/60 focus:outline-none"
                />
                <input
                  type="url"
                  required
                  value={streamUrl}
                  onChange={(e) => setStreamUrl(e.target.value)}
                  placeholder="URL del video (.m3u8, .mp4 o .webm hasta 4K/2K 60fps)"
                  className="w-full rounded-xl border border-slate-800 bg-[#060911] px-3.5 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:border-cyan-400/60 focus:outline-none"
                />
                <input
                  type="url"
                  value={poster}
                  onChange={(e) => setPoster(e.target.value)}
                  placeholder="URL del póster (opcional)"
                  className="w-full rounded-xl border border-slate-800 bg-[#060911] px-3.5 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:border-cyan-400/60 focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={genre}
                    onChange={(e) => setGenre(e.target.value)}
                    placeholder="Género"
                    className="rounded-xl border border-slate-800 bg-[#060911] px-3.5 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:border-cyan-400/60 focus:outline-none"
                  />
                  <select
                    value={resolution}
                    onChange={(e) => setResolution(e.target.value)}
                    className="rounded-xl border border-slate-800 bg-[#060911] px-3.5 py-2.5 text-xs text-slate-100 focus:border-cyan-400/60 focus:outline-none"
                  >
                    <option value="4K 60fps">4K 60fps</option>
                    <option value="2K 60fps">2K 60fps</option>
                    <option value="1080p 60fps">1080p 60fps</option>
                    <option value="1080p HD">1080p HD</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-cyan-500 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-cyan-400"
                >
                  Guardar y reproducir
                </button>
              </form>
            ) : (
              <div className="space-y-4">
                <form onSubmit={handleImportM3uUrl} className="flex gap-2">
                  <div className="relative flex-1">
                    <Link2 className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                    <input
                      type="url"
                      required
                      value={m3uUrl}
                      onChange={(e) => setM3uUrl(e.target.value)}
                      placeholder="https://ejemplo.com/peliculas.m3u"
                      className="w-full rounded-xl border border-slate-800 bg-[#060911] py-2.5 pl-8 pr-3 text-xs text-slate-100 placeholder-slate-500 focus:border-cyan-400/60 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={importing}
                    className="flex items-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
                  >
                    {importing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Importar
                  </button>
                </form>

                <div className="space-y-2">
                  <textarea
                    rows={4}
                    value={m3uText}
                    onChange={(e) => setM3uText(e.target.value)}
                    placeholder="O pegá acá un bloque #EXTM3U de películas..."
                    className="w-full rounded-xl border border-slate-800 bg-[#060911] p-2.5 font-mono text-[11px] text-slate-200 placeholder-slate-500 focus:border-cyan-400/60 focus:outline-none"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (!m3uText.trim()) return;
                        try {
                          importFromM3uContent(m3uText);
                        } catch (err) {
                          setImportError(
                            err instanceof Error ? err.message : "Texto M3U inválido."
                          );
                        }
                      }}
                      className="flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-cyan-300 hover:bg-slate-700"
                    >
                      <ClipboardPaste className="h-3.5 w-3.5" />
                      Cargar texto M3U
                    </button>

                    <label className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-400/50">
                      <FileUp className="h-3.5 w-3.5 text-cyan-400" />
                      Subir .m3u
                      <input
                        type="file"
                        accept=".m3u,.m3u8,.txt"
                        onChange={handleImportM3uFile}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                {importError && (
                  <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                    {importError}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <MovieDetailModal
        movie={detailMovie}
        loadingDetail={loadingDetail}
        onClose={() => setDetailMovie(null)}
        onPlayStream={(m) => {
          setDetailMovie(null);
          setActiveMovie(m);
        }}
        onAttachUserStream={handleAttachUserStream}
      />

      <VodPlayerModal
        movie={activeMovie}
        onClose={() => setActiveMovie(null)}
        progressMap={progressMap}
        onSaveProgress={handleSaveProgress}
      />
    </section>
  );
}
