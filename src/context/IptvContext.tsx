"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { buildCategories, extractEpgUrlFromM3U, parseM3U } from "@/lib/m3uParser";
import { buildProxyUrl } from "@/lib/proxyUtils";
import {
  isAdultCategory,
  isAdultChannel,
  PARENTAL_PIN,
} from "@/lib/parentalControl";
import type {
  CatalogResponse,
  CategorySummary,
  Channel,
  ChannelEpg,
  CustomPlaylist,
  EpgMap,
  RegionKey,
} from "@/types/iptv";

interface IptvContextValue {
  region: RegionKey;
  setRegion: (region: RegionKey) => void;
  channels: Channel[];
  filteredChannels: Channel[];
  categories: CategorySummary[];
  selectedCategory: string;
  setSelectedCategory: (category: string) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  onlyVerified: boolean;
  setOnlyVerified: (val: boolean) => void;
  adultUnlocked: boolean;
  pinModalOpen: boolean;
  closePinModal: () => void;
  verifyAdultPin: (pin: string) => boolean;
  lockAdult: () => void;
  epg: EpgMap;
  getChannelEpg: (tvgId?: string) => ChannelEpg | undefined;
  favorites: Channel[];
  isFavorite: (channelId: string) => boolean;
  toggleFavorite: (channel: Channel) => void;
  activeChannel: Channel | null;
  playChannel: (channel: Channel) => void;
  playNextChannel: () => void;
  playPrevChannel: () => void;
  closePlayer: () => void;
  recentChannels: Channel[];
  loading: boolean;
  error: string | null;
  sourceLabel: string;
  refreshCatalog: () => Promise<void>;
  customPlaylists: CustomPlaylist[];
  activeCustomPlaylistId: string | null;
  selectCustomPlaylist: (playlistId: string) => void;
  addCustomPlaylistFromUrl: (name: string, url: string) => Promise<void>;
  addCustomPlaylistFromText: (name: string, content: string) => void;
  removeCustomPlaylist: (playlistId: string) => void;
  loadDemoPlaylist: () => Promise<void>;
}

const IptvContext = createContext<IptvContextValue | null>(null);

export function IptvProvider({ children }: { children: React.ReactNode }) {
  const [region, setRegionState] = useState<RegionKey>("featured");
  const [channels, setChannels] = useState<Channel[]>([]);
  const [categories, setCategories] = useState<CategorySummary[]>([]);
  const [selectedCategory, setSelectedCategoryState] = useState<string>("Todos");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [onlyVerified, setOnlyVerified] = useState<boolean>(true);
  const [adultUnlocked, setAdultUnlocked] = useState<boolean>(false);
  const [pinModalOpen, setPinModalOpen] = useState<boolean>(false);
  const [pendingAction, setPendingAction] = useState<
    | { type: "category"; category: string }
    | { type: "channel"; channel: Channel }
    | null
  >(null);
  const [epg, setEpg] = useState<EpgMap>({});
  const [epgUrl, setEpgUrl] = useState<string | undefined>(undefined);
  const [activeChannel, setActiveChannel] = useState<Channel | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [sourceLabel, setSourceLabel] = useState<string>("Catálogo TV Pato");

  const [favorites, setFavorites] = useLocalStorage<Channel[]>("tvpato_favorites_v1", []);
  const [recentChannels, setRecentChannels] = useLocalStorage<Channel[]>("tvpato_recent_v1", []);
  const [customPlaylists, setCustomPlaylists] = useLocalStorage<CustomPlaylist[]>(
    "tvpato_custom_playlists_v1",
    []
  );
  const [activeCustomPlaylistId, setActiveCustomPlaylistId] = useState<string | null>(null);

  const favoriteIds = useMemo(() => new Set(favorites.map((f) => f.id)), [favorites]);

  const fetchRegionCatalog = useCallback(async (targetRegion: Exclude<RegionKey, "custom">) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/catalog?region=${targetRegion}`);
      if (!res.ok) {
        throw new Error(`Error al cargar el catálogo (${res.status})`);
      }
      const data: CatalogResponse = await res.json();
      setChannels(data.channels);
      setCategories(data.categories);
      setSourceLabel(data.source);
      if (data.epgUrl) setEpgUrl(data.epgUrl);
      const firstSafe = data.channels.find((c) => !isAdultChannel(c)) ?? data.channels[0] ?? null;
      setActiveChannel((prev) => prev ?? firstSafe);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo cargar la guía de canales en vivo."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (region !== "custom") {
      fetchRegionCatalog(region);
    }
  }, [region, fetchRegionCatalog]);

  // Fetch EPG guide in the background for channels that have tvgId
  useEffect(() => {
    const ids = Array.from(
      new Set(channels.map((c) => c.tvgId).filter((id): id is string => Boolean(id)))
    ).slice(0, 60);

    if (ids.length === 0) return;

    const params = new URLSearchParams({ ids: ids.join(",") });
    if (epgUrl) params.set("url", epgUrl);

    let cancelled = false;
    fetch(`/api/epg?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.epg) {
          setEpg((prev) => ({ ...prev, ...data.epg }));
        }
      })
      .catch(() => {
        // Ignore EPG fetch failures silently
      });

    return () => {
      cancelled = true;
    };
  }, [channels, epgUrl]);

  const getChannelEpg = useCallback(
    (tvgId?: string) => (tvgId ? epg[tvgId] : undefined),
    [epg]
  );

  const setSelectedCategory = useCallback(
    (category: string) => {
      if (isAdultCategory(category) && !adultUnlocked) {
        setPendingAction({ type: "category", category });
        setPinModalOpen(true);
        return;
      }
      setSelectedCategoryState(category);
    },
    [adultUnlocked]
  );

  const setRegion = useCallback((nextRegion: RegionKey) => {
    setSelectedCategoryState("Todos");
    setSearchQuery("");
    setRegionState(nextRegion);
  }, []);

  const refreshCatalog = useCallback(async () => {
    if (region !== "custom") {
      await fetchRegionCatalog(region);
    }
  }, [region, fetchRegionCatalog]);

  const isFavorite = useCallback(
    (channelId: string) => favoriteIds.has(channelId),
    [favoriteIds]
  );

  const toggleFavorite = useCallback(
    (channel: Channel) => {
      setFavorites((prev) => {
        const exists = prev.some((c) => c.id === channel.id);
        if (exists) {
          return prev.filter((c) => c.id !== channel.id);
        }
        return [channel, ...prev];
      });
    },
    [setFavorites]
  );

  const playChannelInternal = useCallback(
    (channel: Channel) => {
      setActiveChannel(channel);
      setRecentChannels((prev) => {
        const filtered = prev.filter((c) => c.id !== channel.id);
        return [channel, ...filtered].slice(0, 12);
      });
    },
    [setRecentChannels]
  );

  const playChannel = useCallback(
    (channel: Channel) => {
      if (isAdultChannel(channel) && !adultUnlocked) {
        setPendingAction({ type: "channel", channel });
        setPinModalOpen(true);
        return;
      }
      playChannelInternal(channel);
    },
    [adultUnlocked, playChannelInternal]
  );

  const verifyAdultPin = useCallback(
    (pin: string): boolean => {
      if (pin !== PARENTAL_PIN) return false;
      setAdultUnlocked(true);
      setPinModalOpen(false);
      if (pendingAction?.type === "category") {
        setSelectedCategoryState(pendingAction.category);
      } else if (pendingAction?.type === "channel") {
        playChannelInternal(pendingAction.channel);
      }
      setPendingAction(null);
      return true;
    },
    [pendingAction, playChannelInternal]
  );

  const closePinModal = useCallback(() => {
    setPinModalOpen(false);
    setPendingAction(null);
  }, []);

  const lockAdult = useCallback(() => {
    setAdultUnlocked(false);
    setSelectedCategoryState((prev) => (isAdultCategory(prev) ? "Todos" : prev));
    setActiveChannel((prev) => {
      if (prev && isAdultChannel(prev)) {
        return channels.find((c) => !isAdultChannel(c)) ?? null;
      }
      return prev;
    });
  }, [channels]);

  const closePlayer = useCallback(() => {
    setActiveChannel(null);
  }, []);

  const playNextChannel = useCallback(() => {
    const list = adultUnlocked
      ? channels
      : channels.filter((c) => !isAdultChannel(c));
    if (list.length === 0) return;
    const idx = activeChannel
      ? list.findIndex((c) => c.id === activeChannel.id)
      : -1;
    const next = list[(idx + 1) % list.length];
    if (next) playChannelInternal(next);
  }, [channels, activeChannel, adultUnlocked, playChannelInternal]);

  const playPrevChannel = useCallback(() => {
    const list = adultUnlocked
      ? channels
      : channels.filter((c) => !isAdultChannel(c));
    if (list.length === 0) return;
    const idx = activeChannel
      ? list.findIndex((c) => c.id === activeChannel.id)
      : 0;
    const prev = list[(idx - 1 + list.length) % list.length];
    if (prev) playChannelInternal(prev);
  }, [channels, activeChannel, adultUnlocked, playChannelInternal]);

  const selectCustomPlaylist = useCallback(
    (playlistId: string) => {
      const found = customPlaylists.find((p) => p.id === playlistId);
      if (!found) return;
      setActiveCustomPlaylistId(found.id);
      setRegionState("custom");
      setChannels(found.channels);
      setCategories(buildCategories(found.channels));
      setSelectedCategory("Todos");
      setSourceLabel(`Lista personalizada: ${found.name}`);
      setError(null);
      setLoading(false);
    },
    [customPlaylists]
  );

  const addCustomPlaylistFromUrl = useCallback(
    async (name: string, url: string) => {
      const res = await fetch(`${buildProxyUrl(url)}&raw=1`);
      if (!res.ok) {
        throw new Error("No se pudo descargar la lista M3U desde esa URL.");
      }
      const text = await res.text();
      const parsed = parseM3U(text);
      const detectedEpg = extractEpgUrlFromM3U(text);
      if (parsed.length === 0) {
        throw new Error("No se encontraron canales válidos en el archivo M3U.");
      }
      const newPlaylist: CustomPlaylist = {
        id: `pl_${Date.now().toString(36)}`,
        name: name.trim() || "Mi Lista M3U",
        url,
        epgUrl: detectedEpg,
        channels: parsed,
        createdAt: Date.now(),
      };
      setCustomPlaylists((prev) => [newPlaylist, ...prev]);
      setActiveCustomPlaylistId(newPlaylist.id);
      setRegionState("custom");
      setChannels(parsed);
      setCategories(buildCategories(parsed));
      if (detectedEpg) setEpgUrl(detectedEpg);
      setSelectedCategory("Todos");
      setSourceLabel(`Lista personalizada: ${newPlaylist.name}`);
      setActiveChannel(parsed[0] ?? null);
    },
    [setCustomPlaylists]
  );

  const addCustomPlaylistFromText = useCallback(
    (name: string, content: string) => {
      const parsed = parseM3U(content);
      const detectedEpg = extractEpgUrlFromM3U(content);
      if (parsed.length === 0) {
        throw new Error("No se encontraron canales válidos en el archivo M3U.");
      }
      const newPlaylist: CustomPlaylist = {
        id: `pl_${Date.now().toString(36)}`,
        name: name.trim() || "Archivo M3U",
        epgUrl: detectedEpg,
        channels: parsed,
        createdAt: Date.now(),
      };
      setCustomPlaylists((prev) => [newPlaylist, ...prev]);
      setActiveCustomPlaylistId(newPlaylist.id);
      setRegionState("custom");
      setChannels(parsed);
      setCategories(buildCategories(parsed));
      if (detectedEpg) setEpgUrl(detectedEpg);
      setSelectedCategory("Todos");
      setSourceLabel(`Lista personalizada: ${newPlaylist.name}`);
      setActiveChannel(parsed[0] ?? null);
    },
    [setCustomPlaylists]
  );

  const removeCustomPlaylist = useCallback(
    (playlistId: string) => {
      setCustomPlaylists((prev) => prev.filter((p) => p.id !== playlistId));
      if (activeCustomPlaylistId === playlistId) {
        setActiveCustomPlaylistId(null);
        setRegionState("featured");
      }
    },
    [activeCustomPlaylistId, setCustomPlaylists]
  );

  const loadDemoPlaylist = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/playlists/demo.m3u");
      const text = await res.text();
      const parsed = parseM3U(text, { defaultCountry: "INT" });
      setRegionState("custom");
      setActiveCustomPlaylistId(null);
      setChannels(parsed);
      setCategories(buildCategories(parsed));
      setSelectedCategory("Todos");
      setSourceLabel("Lista Demo Open-Source (HLS Multi-Bitrate)");
    } catch {
      setError("No se pudo cargar la lista demo.");
    } finally {
      setLoading(false);
    }
  }, []);

  const visiblePool = useMemo(() => {
    if (!onlyVerified || region === "custom") return channels;
    const verified = channels.filter((c) => c.verified);
    return verified.length > 0 ? verified : channels;
  }, [channels, onlyVerified, region]);

  const dynamicCategories = useMemo(
    () => buildCategories(visiblePool),
    [visiblePool]
  );

  const filteredChannels = useMemo(() => {
    const baseList = selectedCategory === "Favoritos" ? favorites : visiblePool;
    const normalizedSearch = searchQuery.trim().toLowerCase();

    return baseList.filter((ch) => {
      // Hide adult channels completely unless unlocked via PIN 5229
      if (!adultUnlocked && isAdultChannel(ch)) {
        return false;
      }
      if (
        selectedCategory !== "Todos" &&
        selectedCategory !== "Favoritos" &&
        ch.group !== selectedCategory
      ) {
        return false;
      }
      if (!normalizedSearch) return true;
      return (
        ch.name.toLowerCase().includes(normalizedSearch) ||
        ch.group.toLowerCase().includes(normalizedSearch) ||
        (ch.country && ch.country.toLowerCase().includes(normalizedSearch))
      );
    });
  }, [visiblePool, favorites, selectedCategory, searchQuery, adultUnlocked]);

  const safeChannels = useMemo(
    () => (adultUnlocked ? visiblePool : visiblePool.filter((c) => !isAdultChannel(c))),
    [visiblePool, adultUnlocked]
  );

  const value: IptvContextValue = {
    region,
    setRegion,
    channels: safeChannels,
    filteredChannels,
    categories: dynamicCategories,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setSearchQuery,
    onlyVerified,
    setOnlyVerified,
    adultUnlocked,
    pinModalOpen,
    closePinModal,
    verifyAdultPin,
    lockAdult,
    epg,
    getChannelEpg,
    favorites,
    isFavorite,
    toggleFavorite,
    activeChannel,
    playChannel,
    playNextChannel,
    playPrevChannel,
    closePlayer,
    recentChannels,
    loading,
    error,
    sourceLabel,
    refreshCatalog,
    customPlaylists,
    activeCustomPlaylistId,
    selectCustomPlaylist,
    addCustomPlaylistFromUrl,
    addCustomPlaylistFromText,
    removeCustomPlaylist,
    loadDemoPlaylist,
  };

  return <IptvContext.Provider value={value}>{children}</IptvContext.Provider>;
}

export function useIptv() {
  const ctx = useContext(IptvContext);
  if (!ctx) {
    throw new Error("useIptv debe usarse dentro de IptvProvider");
  }
  return ctx;
}
