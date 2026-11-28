import { getGenreNameById } from "@/lib/genres";
import type { Movie, WatchProviderItem } from "@/types/vod";

export const TMDB_IMG_POSTER = "https://image.tmdb.org/t/p/w500";
export const TMDB_IMG_BACKDROP = "https://image.tmdb.org/t/p/w1280";
export const TMDB_IMG_LOGO = "https://image.tmdb.org/t/p/w92";

const FALLBACK_POSTER =
  "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=600&q=80";

export interface TmdbMovieRaw {
  id: number;
  title?: string;
  original_title?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  vote_average?: number;
  genre_ids?: number[];
  genres?: { id: number; name: string }[];
  runtime?: number | null;
  videos?: {
    results?: {
      key: string;
      site: string;
      type: string;
      official?: boolean;
    }[];
  };
  credits?: {
    cast?: { name: string }[];
  };
}

export interface TmdbPagedResponse {
  page: number;
  total_pages: number;
  total_results: number;
  results: TmdbMovieRaw[];
}

export interface TmdbWatchProvidersResponse {
  results?: {
    AR?: {
      link?: string;
      flatrate?: { provider_name: string; logo_path: string }[];
      free?: { provider_name: string; logo_path: string }[];
      rent?: { provider_name: string; logo_path: string }[];
      buy?: { provider_name: string; logo_path: string }[];
    };
  };
}

export function formatRuntime(minutes?: number | null): string {
  if (!minutes || minutes <= 0) return "VOD";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m} min`;
}

export function mapTmdbToMovie(raw: TmdbMovieRaw): Movie {
  const yearStr = raw.release_date?.slice(0, 4);
  const year = yearStr && /^\d{4}$/.test(yearStr) ? Number(yearStr) : new Date().getFullYear();

  const genresList = raw.genres
    ? raw.genres.map((g) => g.name)
    : (raw.genre_ids ?? []).map(getGenreNameById);

  const trailer =
    raw.videos?.results?.find(
      (v) => v.site === "YouTube" && v.type === "Trailer" && v.official
    ) ??
    raw.videos?.results?.find((v) => v.site === "YouTube" && v.type === "Trailer") ??
    raw.videos?.results?.find((v) => v.site === "YouTube" && v.type === "Teaser");

  return {
    id: `vod_tmdb_${raw.id}`,
    tmdbId: raw.id,
    title: raw.title || raw.original_title || "Sin título",
    year,
    duration: formatRuntime(raw.runtime),
    genre: genresList[0] ?? "Cine",
    genres: genresList,
    resolution: "HD",
    fps: 24,
    poster: raw.poster_path ? `${TMDB_IMG_POSTER}${raw.poster_path}` : FALLBACK_POSTER,
    backdrop: raw.backdrop_path ? `${TMDB_IMG_BACKDROP}${raw.backdrop_path}` : undefined,
    synopsis: raw.overview?.trim() || "Sin sinopsis disponible en español.",
    rating: typeof raw.vote_average === "number" ? Number(raw.vote_average.toFixed(1)) : undefined,
    trailerKey: trailer?.key,
    cast: raw.credits?.cast?.slice(0, 6).map((c) => c.name),
    streamUrl: "",
    streamType: "hls",
    isCustom: false,
  };
}

export function extractArgentinaWatchProviders(
  resp?: TmdbWatchProvidersResponse | null
): { providers: WatchProviderItem[]; link?: string } {
  const ar = resp?.results?.AR;
  if (!ar) return { providers: [] };

  const seen = new Set<string>();
  const providers: WatchProviderItem[] = [];

  const pushList = (
    list: { provider_name: string; logo_path: string }[] | undefined,
    type: WatchProviderItem["type"]
  ) => {
    for (const item of list ?? []) {
      if (seen.has(item.provider_name)) continue;
      seen.add(item.provider_name);
      providers.push({
        name: item.provider_name,
        logo: `${TMDB_IMG_LOGO}${item.logo_path}`,
        type,
      });
    }
  };

  pushList(ar.flatrate, "flatrate");
  pushList(ar.free, "free");
  pushList(ar.rent, "rent");
  pushList(ar.buy, "buy");

  return { providers, link: ar.link };
}

export async function fetchTmdb<T>(
  path: string,
  params?: Record<string, string | number | undefined>
): Promise<{ ok: boolean; status: number; data?: T; notConfigured?: boolean }> {
  const qs = new URLSearchParams({ path });
  for (const [k, v] of Object.entries(params ?? {})) {
    if (v !== undefined && v !== "") qs.set(k, String(v));
  }

  const res = await fetch(`/api/tmdb?${qs.toString()}`);
  if (res.status === 503) {
    return { ok: false, status: 503, notConfigured: true };
  }
  if (!res.ok) {
    return { ok: false, status: res.status };
  }
  const data = (await res.json()) as T;
  return { ok: true, status: res.status, data };
}
