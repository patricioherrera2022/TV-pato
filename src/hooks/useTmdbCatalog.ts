"use client";

import { useCallback, useEffect, useState } from "react";
import {
  extractArgentinaWatchProviders,
  fetchTmdb,
  mapTmdbToMovie,
  type TmdbMovieRaw,
  type TmdbPagedResponse,
  type TmdbWatchProvidersResponse,
} from "@/lib/tmdb";
import type { Movie } from "@/types/vod";

export function useTmdbCatalog(genreId: number | null, searchQuery: string) {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [configured, setConfigured] = useState(true);
  const [debouncedQuery, setDebouncedQuery] = useState(searchQuery);

  // 300ms debounce on search input
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(searchQuery.trim()), 300);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const fetchPage = useCallback(
    async (targetPage: number, append: boolean) => {
      if (append) setLoadingMore(true);
      else setLoading(true);

      let path = "trending/movie/week";
      const params: Record<string, string | number | undefined> = {
        page: targetPage,
      };

      if (debouncedQuery) {
        path = "search/movie";
        params.query = debouncedQuery;
      } else if (genreId !== null) {
        path = "discover/movie";
        params.with_genres = genreId;
      }

      try {
        const res = await fetchTmdb<TmdbPagedResponse>(path, params);
        if (res.notConfigured) {
          setConfigured(false);
          setMovies([]);
          setHasMore(false);
          return;
        }
        setConfigured(true);
        if (res.ok && res.data) {
          const mapped = (res.data.results ?? []).map(mapTmdbToMovie);
          setMovies((prev) => {
            if (!append) return mapped;
            const seen = new Set(prev.map((m) => m.id));
            return [...prev, ...mapped.filter((m) => !seen.has(m.id))];
          });
          setPage(res.data.page);
          setHasMore(res.data.page < Math.min(res.data.total_pages, 20));
        }
      } catch {
        // Keep existing state on transient errors
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [debouncedQuery, genreId]
  );

  useEffect(() => {
    fetchPage(1, false);
  }, [fetchPage]);

  const loadMore = useCallback(() => {
    if (!loadingMore && hasMore) {
      fetchPage(page + 1, true);
    }
  }, [fetchPage, hasMore, loadingMore, page]);

  const loadMovieDetail = useCallback(async (baseMovie: Movie): Promise<Movie> => {
    if (!baseMovie.tmdbId) return baseMovie;

    const [detailRes, providersRes] = await Promise.all([
      fetchTmdb<TmdbMovieRaw>(`movie/${baseMovie.tmdbId}`),
      fetchTmdb<TmdbWatchProvidersResponse>(`movie/${baseMovie.tmdbId}/watch/providers`),
    ]);

    let enriched = { ...baseMovie };
    if (detailRes.ok && detailRes.data) {
      const mapped = mapTmdbToMovie(detailRes.data);
      enriched = {
        ...mapped,
        streamUrl: baseMovie.streamUrl,
        streamType: baseMovie.streamType,
        isCustom: baseMovie.isCustom,
      };
    }

    if (providersRes.ok && providersRes.data) {
      const { providers, link } = extractArgentinaWatchProviders(providersRes.data);
      enriched.watchProviders = providers;
      enriched.watchProvidersLink = link;
    }

    return enriched;
  }, []);

  return {
    movies,
    loading,
    loadingMore,
    hasMore,
    configured,
    loadMore,
    loadMovieDetail,
  };
}
