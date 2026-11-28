export interface Movie {
  id: string;
  title: string;
  year: number;
  duration: string;
  genre: string;
  resolution: string;
  fps: number;
  poster: string;
  synopsis: string;
  streamUrl: string;
  streamType: "hls" | "mp4";
  isCustom?: boolean;
}

export interface VodProgress {
  currentTime: number;
  duration: number;
  updatedAt: number;
}

export type VodProgressMap = Record<string, VodProgress>;
