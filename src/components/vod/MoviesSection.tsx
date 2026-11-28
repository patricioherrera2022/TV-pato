"use client";

import React, { useMemo, useState } from "react";
import {
  ClipboardPaste,
  FileUp,
  Film,
  Link2,
  Loader2,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { BUILTIN_VOD_MOVIES } from "@/data/vodMovies";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { VodPlayerModal } from "@/components/vod/VodPlayerModal";
import { parseM3U } from "@/lib/m3uParser";
import { buildProxyUrl } from "@/lib/proxyUtils";
import type { Movie, VodProgressMap } from "@/types/vod";

const PAGE_SIZE = 36;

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

function isVodMovieEntry(ch: { name: string; url: string; group: string; isRadio?: boolean }): boolean {
  if (ch.isRadio) return false;

  const lowerUrl = ch.url.toLowerCase();
  // Definite VOD file extensions or VOD path segments
  if (
    /\.(mp4|mkv|webm|m4v|mov|avi)(\?|$)/i.test(lowerUrl) ||
    /\/(movie|movies|vod|peliculas|pelicula|film|cinema)\//i.test(lowerUrl)
  ) {
    return true;
  }

  // Exclude obvious live TV groups or live TV station names
  if (LIVE_TV_GROUPS.has(ch.group)) return false;
  if (LIVE_CHANNEL_NAME_REGEX.test(ch.name)) return false;

  // Allow HLS streams only if explicitly categorized as Movies/Cinema/VOD
  const lowerGroup = ch.group.toLowerCase();
  if (
    lowerGroup.includes("cine") ||
    lowerGroup.includes("pel") ||
    lowerGroup.includes("movie") ||
    lowerGroup.includes("vod") ||
    lowerGroup.includes("estreno") ||
    lowerGroup.includes("terror") ||
    lowerGroup.includes("acci")
  ) {
    return true;
  }

  return false;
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

  const [selectedGenre, setSelectedGenre] = useState("Todas");
  const [searchQuery, setSearchQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [activeMovie, setActiveMovie] = useState<Movie | null>(null);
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

  const allMovies = useMemo(
    () => [...customMovies, ...BUILTIN_VOD_MOVIES],
    [customMovies]
  );

  const genres = useMemo(() => {
    const set = new Set<string>(["Todas"]);
    for (const m of allMovies) set.add(m.genre);
    return Array.from(set);
  }, [allMovies]);

  const filteredMovies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allMovies.filter((m) => {
      if (selectedGenre !== "Todas" && m.genre !== selectedGenre) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) || m.genre.toLowerCase().includes(q)
      );
    });
  }, [allMovies, selectedGenre, searchQuery]);

  const visibleMovies = filteredMovies.slice(0, visibleCount);
  const hasMore = filteredMovies.length > visibleCount;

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
              Hasta 2K / 4K · 60fps
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Reproductor VOD con calidad hasta 4K/2K 60fps, subtítulos .SRT/.VTT, control de velocidad y continuación automática.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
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

      {/* Genre Pills */}
      <div className="mb-6 flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {genres.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => {
              setSelectedGenre(g);
              setVisibleCount(PAGE_SIZE);
            }}
            className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold transition-all ${
              selectedGenre === g
                ? "border-cyan-400/60 bg-cyan-500/15 text-cyan-300 shadow-[0_0_14px_rgba(0,216,255,0.2)]"
                : "border-slate-800 bg-[#0d1321] text-slate-300 hover:border-slate-700 hover:text-white"
            }`}
          >
            {g}
          </button>
        ))}
      </div>

      {/* Poster Grid */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {visibleMovies.map((movie) => {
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
              onClick={() => setActiveMovie(movie)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setActiveMovie(movie);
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
                  {movie.resolution}
                </span>

                {movie.isCustom && (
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
                    <div
                      className="h-full bg-cyan-400"
                      style={{ width: `${pct}%` }}
                    />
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
                  <span className="shrink-0">
                    {movie.year} · {movie.duration}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {hasMore && (
        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
            className="rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-6 py-2.5 text-sm font-bold text-cyan-300 hover:bg-cyan-500/20"
          >
            Cargar más películas ({filteredMovies.length - visibleCount} restantes)
          </button>
        </div>
      )}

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
                    placeholder={"O pegá acá un bloque #EXTM3U de películas..."}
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

      <VodPlayerModal
        movie={activeMovie}
        onClose={() => setActiveMovie(null)}
        progressMap={progressMap}
        onSaveProgress={handleSaveProgress}
      />
    </section>
  );
}
