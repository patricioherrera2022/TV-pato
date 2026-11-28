import { NextRequest, NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  buildCategories,
  extractEpgUrlFromM3U,
  isDirectAudioUrl,
  parseM3U,
} from "@/lib/m3uParser";
import type { CatalogResponse, Channel, RegionKey, StreamHeaders } from "@/types/iptv";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface SourceDef {
  url: string;
  country: string;
  maxChannels?: number;
}

const REGION_SOURCES: Record<Exclude<RegionKey, "custom">, SourceDef[]> = {
  featured: [
    { url: "https://raw.githubusercontent.com/Free-TV/IPTV/master/playlists/playlist_argentina.m3u8", country: "AR", maxChannels: 60 },
    { url: "https://raw.githubusercontent.com/Free-TV/IPTV/master/playlists/playlist_chile.m3u8", country: "CL", maxChannels: 40 },
    { url: "https://raw.githubusercontent.com/Free-TV/IPTV/master/playlists/playlist_mexico.m3u8", country: "MX", maxChannels: 30 },
    { url: "https://raw.githubusercontent.com/Free-TV/IPTV/master/playlists/playlist_peru.m3u8", country: "PE", maxChannels: 20 },
    { url: "https://raw.githubusercontent.com/Free-TV/IPTV/master/playlists/playlist_spain.m3u8", country: "ES", maxChannels: 50 },
    { url: "https://www.tdtchannels.com/lists/tv.m3u8", country: "ES", maxChannels: 90 },
    { url: "https://iptv-org.github.io/iptv/countries/ar.m3u", country: "AR", maxChannels: 180 },
    { url: "https://iptv-org.github.io/iptv/countries/uy.m3u", country: "UY", maxChannels: 40 },
    { url: "https://iptv-org.github.io/iptv/countries/cl.m3u", country: "CL", maxChannels: 50 },
    { url: "https://iptv-org.github.io/iptv/countries/co.m3u", country: "CO", maxChannels: 50 },
    { url: "https://iptv-org.github.io/iptv/countries/mx.m3u", country: "MX", maxChannels: 80 },
  ],
  ar: [
    { url: "https://raw.githubusercontent.com/Free-TV/IPTV/master/playlists/playlist_argentina.m3u8", country: "AR", maxChannels: 60 },
    { url: "https://iptv-org.github.io/iptv/countries/ar.m3u", country: "AR", maxChannels: 300 },
  ],
  latam: [
    { url: "https://raw.githubusercontent.com/Free-TV/IPTV/master/playlists/playlist_argentina.m3u8", country: "AR", maxChannels: 60 },
    { url: "https://raw.githubusercontent.com/Free-TV/IPTV/master/playlists/playlist_chile.m3u8", country: "CL", maxChannels: 40 },
    { url: "https://raw.githubusercontent.com/Free-TV/IPTV/master/playlists/playlist_mexico.m3u8", country: "MX", maxChannels: 30 },
    { url: "https://raw.githubusercontent.com/Free-TV/IPTV/master/playlists/playlist_peru.m3u8", country: "PE", maxChannels: 20 },
    { url: "https://iptv-org.github.io/iptv/countries/ar.m3u", country: "AR", maxChannels: 150 },
    { url: "https://iptv-org.github.io/iptv/countries/mx.m3u", country: "MX", maxChannels: 120 },
    { url: "https://iptv-org.github.io/iptv/countries/co.m3u", country: "CO", maxChannels: 90 },
    { url: "https://iptv-org.github.io/iptv/countries/cl.m3u", country: "CL", maxChannels: 90 },
    { url: "https://iptv-org.github.io/iptv/countries/pe.m3u", country: "PE", maxChannels: 70 },
    { url: "https://iptv-org.github.io/iptv/countries/uy.m3u", country: "UY", maxChannels: 50 },
    { url: "https://iptv-org.github.io/iptv/countries/ec.m3u", country: "EC", maxChannels: 50 },
    { url: "https://iptv-org.github.io/iptv/countries/py.m3u", country: "PY", maxChannels: 40 },
  ],
  world: [
    { url: "https://raw.githubusercontent.com/Free-TV/IPTV/master/playlist.m3u8", country: "INT", maxChannels: 2500 },
    { url: "https://www.tdtchannels.com/lists/tv.m3u8", country: "ES", maxChannels: 120 },
    { url: "https://iptv-org.github.io/iptv/countries/ar.m3u", country: "AR", maxChannels: 100 },
  ],
  freetv: [
    { url: "https://raw.githubusercontent.com/Free-TV/IPTV/master/playlist.m3u8", country: "INT", maxChannels: 2500 },
  ],
};

const CACHE_TTL_MS = 30 * 60 * 1000;
const catalogCache = new Map<string, { expiresAt: number; data: CatalogResponse }>();

function normalizeChannelKey(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

async function loadLocalArgentinaList(): Promise<{ channels: Channel[]; epgUrl?: string }> {
  try {
    const filePath = path.join(process.cwd(), "public", "playlists", "argentina-aire.m3u");
    const content = await readFile(filePath, "utf-8");
    return {
      channels: parseM3U(content, { defaultCountry: "AR" }),
      epgUrl: extractEpgUrlFromM3U(content),
    };
  } catch {
    return { channels: [] };
  }
}

async function fetchSourceM3U(source: SourceDef): Promise<Channel[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(source.url, {
      headers: { "User-Agent": "TV-Pato-PWA/1.0" },
      signal: controller.signal,
      next: { revalidate: 1800 },
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const text = await res.text();
    const parsed = parseM3U(text, {
      defaultCountry: source.country,
      skipGeoBlocked: true,
    });

    const sorted = parsed.sort((a, b) => {
      const scoreA =
        (a.url.startsWith("https://") ? 4 : 0) +
        (a.logo ? 2 : 0) +
        (a.group !== "General" ? 1 : 0);
      const scoreB =
        (b.url.startsWith("https://") ? 4 : 0) +
        (b.logo ? 2 : 0) +
        (b.group !== "General" ? 1 : 0);
      return scoreB - scoreA;
    });

    return source.maxChannels ? sorted.slice(0, source.maxChannels) : sorted;
  } catch {
    clearTimeout(timer);
    return [];
  }
}

async function probeHlsPlaylist(
  url: string,
  headers?: StreamHeaders,
  timeoutMs = 2400
): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const reqHeaders: Record<string, string> = {
      "User-Agent":
        headers?.userAgent ||
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      Accept: "*/*",
    };
    if (headers?.referer) {
      reqHeaders["Referer"] = headers.referer;
      try {
        reqHeaders["Origin"] = new URL(headers.referer).origin;
      } catch {
        // Ignore
      }
    }

    const res = await fetch(url, {
      method: "GET",
      headers: reqHeaders,
      redirect: "follow",
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;

    if (isDirectAudioUrl(url)) {
      res.body?.cancel().catch(() => {});
      return "AUDIO_OK";
    }

    const reader = res.body?.getReader();
    if (!reader) return null;
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (total < 1500) {
      const { value, done } = await reader.read();
      if (done || !value) break;
      chunks.push(value);
      total += value.length;
    }
    reader.cancel().catch(() => {});

    const combined = new Uint8Array(total);
    let offset = 0;
    for (const c of chunks) {
      combined.set(c, offset);
      offset += c.length;
    }
    const text = new TextDecoder().decode(combined);
    return text.includes("#EXTM3U") ? text : null;
  } catch {
    clearTimeout(timer);
    return null;
  }
}

async function probeStreamAlive(ch: Channel): Promise<boolean> {
  if (ch.youtubeId || ch.youtubeChannelId) return true;
  const manifest = await probeHlsPlaylist(ch.url, ch.headers, 2400);
  if (!manifest) return false;
  if (manifest === "AUDIO_OK") return true;

  if (manifest.includes("#EXT-X-STREAM-INF")) {
    const lines = manifest.replace(/\r\n/g, "\n").split("\n");
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (line.startsWith("#EXT-X-STREAM-INF")) {
        const nextUrl = lines[i + 1]?.trim();
        if (nextUrl && !nextUrl.startsWith("#")) {
          try {
            const resolved = new URL(nextUrl, ch.url).toString();
            const variant = await probeHlsPlaylist(resolved, ch.headers, 2000);
            return variant !== null;
          } catch {
            return false;
          }
        }
      }
    }
  }

  return true;
}

async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let nextIdx = 0;

  async function runner() {
    while (nextIdx < items.length) {
      const current = nextIdx++;
      results[current] = await worker(items[current]);
    }
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, () => runner());
  await Promise.all(workers);
  return results;
}

function selectDiverseCandidates(channels: Channel[], limit: number): Channel[] {
  const byGroup = new Map<string, Channel[]>();
  for (const ch of channels) {
    const list = byGroup.get(ch.group) ?? [];
    list.push(ch);
    byGroup.set(ch.group, list);
  }

  const selected: Channel[] = [];
  const selectedIds = new Set<string>();
  const groups = Array.from(byGroup.values());

  let round = 0;
  while (selected.length < limit) {
    let addedInRound = false;
    for (const groupList of groups) {
      if (round < groupList.length && selected.length < limit) {
        const ch = groupList[round];
        if (!selectedIds.has(ch.id)) {
          selectedIds.add(ch.id);
          selected.push(ch);
          addedInRound = true;
        }
      }
    }
    if (!addedInRound) break;
    round += 1;
  }

  return selected;
}

async function loadFallbackDemo(): Promise<Channel[]> {
  try {
    const demoPath = path.join(process.cwd(), "public", "playlists", "demo.m3u");
    const content = await readFile(demoPath, "utf-8");
    return parseM3U(content, { defaultCountry: "INT" }).map((c) => ({
      ...c,
      verified: true,
    }));
  } catch {
    return [];
  }
}

export async function GET(request: NextRequest) {
  const rawRegion = request.nextUrl.searchParams.get("region") ?? "featured";
  const region: Exclude<RegionKey, "custom"> =
    rawRegion === "ar" ||
    rawRegion === "latam" ||
    rawRegion === "world" ||
    rawRegion === "freetv"
      ? rawRegion
      : "featured";

  const cached = catalogCache.get(region);
  if (cached && cached.expiresAt > Date.now()) {
    return NextResponse.json(cached.data);
  }

  const includeLocalAr = region === "featured" || region === "ar" || region === "latam";
  const [localAr, ...remoteResults] = await Promise.all([
    includeLocalAr ? loadLocalArgentinaList() : Promise.resolve({ channels: [], epgUrl: undefined }),
    ...REGION_SOURCES[region].map(fetchSourceM3U),
  ]);

  const allLists = [localAr.channels, ...remoteResults];
  const localArIds = new Set(localAr.channels.map((c) => c.id));

  const byNameKey = new Map<string, Channel>();
  const seenUrls = new Set<string>();
  const merged: Channel[] = [];

  const LATAM_COUNTRIES = new Set([
    "AR", "UY", "CL", "CO", "MX", "PE", "EC", "PY", "BO", "VE", "CR", "PA", "DO", "GT", "HN", "SV", "NI", "CU", "PR",
  ]);

  for (const list of allLists) {
    for (const ch of list) {
      if (seenUrls.has(ch.url)) continue;

      // Strictly enforce regional boundaries so Argentina only shows Argentine channels
      if (region === "ar" && ch.country && ch.country !== "AR") {
        continue;
      }
      if (region === "latam" && ch.country && !LATAM_COUNTRIES.has(ch.country)) {
        continue;
      }

      seenUrls.add(ch.url);

      const key = `${normalizeChannelKey(ch.name)}_${ch.country ?? ""}`;
      const existing = byNameKey.get(key);
      if (existing) {
        if (!existing.backupUrls) existing.backupUrls = [];
        if (existing.backupUrls.length < 4) {
          existing.backupUrls.push(ch.url);
        }
        if (!existing.logo && ch.logo) existing.logo = ch.logo;
        if (!existing.tvgId && ch.tvgId) existing.tvgId = ch.tvgId;
      } else {
        byNameKey.set(key, ch);
        merged.push(ch);
      }
    }
  }

  let finalChannels: Channel[] = [];
  let sourceLabel = "TV abierta verificada en vivo";

  if (merged.length === 0) {
    finalChannels = await loadFallbackDemo();
    sourceLabel = "Demo Open-Source (respaldo local)";
  } else {
    // Always probe curated Argentine flagship channels first, plus diverse candidates
    const flagshipChannels = merged.filter((c) => localArIds.has(c.id));
    const otherChannels = merged.filter((c) => !localArIds.has(c.id));
    const diverseOthers = selectDiverseCandidates(
      otherChannels,
      Math.max(115, 145 - flagshipChannels.length)
    );
    const candidates = [...flagshipChannels, ...diverseOthers];
    const candidateIds = new Set(candidates.map((c) => c.id));

    const aliveFlags = await runWithConcurrency(candidates, 32, (ch) =>
      probeStreamAlive(ch)
    );

    const verifiedFlagship: Channel[] = [];
    const verifiedOthers: Channel[] = [];

    candidates.forEach((ch, idx) => {
      if (aliveFlags[idx]) {
        const verifiedCh = { ...ch, verified: true };
        if (localArIds.has(ch.id)) {
          verifiedFlagship.push(verifiedCh);
        } else {
          verifiedOthers.push(verifiedCh);
        }
      }
    });

    if (region === "featured" || region === "latam") {
      verifiedOthers.sort((a, b) => {
        const aIsAr = a.country === "AR" ? 1 : 0;
        const bIsAr = b.country === "AR" ? 1 : 0;
        if (aIsAr !== bIsAr) return bIsAr - aIsAr;
        return (b.logo ? 1 : 0) - (a.logo ? 1 : 0);
      });
    }

    const unprobedRemainder = merged.filter((ch) => !candidateIds.has(ch.id));
    finalChannels = [...verifiedFlagship, ...verifiedOthers, ...unprobedRemainder];

    const totalVerified = verifiedFlagship.length + verifiedOthers.length;
    if (totalVerified > 0) {
      sourceLabel = `${totalVerified} canales verificados online (con guía EPG y espejos)`;
    }
  }

  const responseData: CatalogResponse = {
    region,
    channels: finalChannels,
    categories: buildCategories(finalChannels),
    epgUrl: localAr.epgUrl,
    updatedAt: Date.now(),
    source: sourceLabel,
  };

  catalogCache.set(region, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    data: responseData,
  });

  return NextResponse.json(responseData);
}
