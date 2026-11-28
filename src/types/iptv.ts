export type RegionKey = "featured" | "ar" | "latam" | "world" | "freetv" | "custom";

export interface StreamHeaders {
  referer?: string;
  userAgent?: string;
}

export interface Channel {
  id: string;
  name: string;
  url: string;
  backupUrls?: string[];
  logo?: string;
  group: string;
  country?: string;
  tvgId?: string;
  tvgName?: string;
  quality?: string;
  isGeoBlocked?: boolean;
  verified?: boolean;
  isRadio?: boolean;
  youtubeId?: string;
  youtubeChannelId?: string;
  headers?: StreamHeaders;
}

export interface EpgProgram {
  title: string;
  desc?: string;
  start: number;
  stop: number;
}

export interface ChannelEpg {
  current?: EpgProgram;
  next?: EpgProgram;
}

export type EpgMap = Record<string, ChannelEpg>;

export interface CategorySummary {
  name: string;
  count: number;
}

export interface CustomPlaylist {
  id: string;
  name: string;
  url?: string;
  epgUrl?: string;
  channels: Channel[];
  createdAt: number;
}

export interface QualityLevel {
  index: number;
  height: number;
  bitrate: number;
  label: string;
}

export interface CatalogResponse {
  region: RegionKey;
  channels: Channel[];
  categories: CategorySummary[];
  epgUrl?: string;
  updatedAt: number;
  source: string;
}
