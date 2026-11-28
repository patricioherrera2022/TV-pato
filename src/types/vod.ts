export interface WatchProviderItem {
  name: string;
  logo: string;
  type: "flatrate" | "rent" | "buy" | "free";
}

export interface Movie {
  id: string;
  title: string;
  year: number;
  duration: string;
  genre: string;
  genres?: string[];
  resolution: string;
  fps: number;
  poster: string;
  backdrop?: string;
  synopsis: string;
  streamUrl: string;
  streamType: "hls" | "mp4";
  isCustom?: boolean;
  tmdbId?: number;
  rating?: number;
  trailerKey?: string;
  cast?: string[];
  watchProviders?: WatchProviderItem[];
  watchProvidersLink?: string;
}

export interface VodProgress {
  currentTime: number;
  duration: number;
  updatedAt: number;
}

export type VodProgressMap = Record<string, VodProgress>;
