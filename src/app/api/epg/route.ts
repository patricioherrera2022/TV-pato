import { NextRequest, NextResponse } from "next/server";
import { isSafeExternalUrl } from "@/lib/proxyUtils";
import type { EpgMap, EpgProgram } from "@/types/iptv";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFAULT_EPG_URL =
  "https://raw.githubusercontent.com/Puticastillo/EPGCL/refs/heads/main/smithers/guia-de-programacion.xml";

const EPG_CACHE_TTL_MS = 30 * 60 * 1000;
const epgCache = new Map<string, { expiresAt: number; map: EpgMap }>();

function parseXmltvDate(raw: string): number {
  // Format: YYYYMMDDHHmmss +HHMM or YYYYMMDDHHmmss
  const m = raw
    .trim()
    .match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})\s*([+-]\d{2})(\d{2})?/);
  if (!m) return 0;
  const [, yr, mo, dy, hr, mi, sc, tzH, tzM] = m;
  const iso = tzH
    ? `${yr}-${mo}-${dy}T${hr}:${mi}:${sc}${tzH}:${tzM ?? "00"}`
    : `${yr}-${mo}-${dy}T${hr}:${mi}:${sc}Z`;
  const ts = Date.parse(iso);
  return Number.isNaN(ts) ? 0 : ts;
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(Number(n)))
    .trim();
}

async function fetchAndParseEpg(url: string, targetIds?: Set<string>): Promise<EpgMap> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);

  const now = Date.now();
  const windowEnd = now + 8 * 60 * 60 * 1000;
  const perChannel = new Map<string, EpgProgram[]>();

  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "TV-Pato-EPG/1.0" },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok || !res.body) return {};

    const reader = res.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";

    const progRegex =
      /<programme\s+start="([^"]+)"\s+stop="([^"]+)"\s+channel="([^"]+)"[^>]*>([\s\S]*?)<\/programme>/g;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lastClose = buffer.lastIndexOf("</programme>");
      if (lastClose === -1) {
        // Keep buffer bounded if we're still in the <channel> header section
        if (buffer.length > 2_000_000) {
          const lastProgOpen = buffer.lastIndexOf("<programme");
          buffer = lastProgOpen !== -1 ? buffer.slice(lastProgOpen) : "";
        }
        continue;
      }

      const slice = buffer.slice(0, lastClose + "</programme>".length);
      buffer = buffer.slice(lastClose + "</programme>".length);

      progRegex.lastIndex = 0;
      let match: RegExpExecArray | null;
      while ((match = progRegex.exec(slice)) !== null) {
        const [, startStr, stopStr, channelId, body] = match;
        if (targetIds && targetIds.size > 0 && !targetIds.has(channelId)) {
          continue;
        }

        const start = parseXmltvDate(startStr);
        const stop = parseXmltvDate(stopStr);
        if (!start || !stop || stop < now || start > windowEnd) {
          continue;
        }

        const titleMatch = body.match(/<title[^>]*>([\s\S]*?)<\/title>/);
        if (!titleMatch) continue;
        const title = decodeXmlEntities(titleMatch[1]);
        const descMatch = body.match(/<desc[^>]*>([\s\S]*?)<\/desc>/);
        const desc = descMatch ? decodeXmlEntities(descMatch[1]).slice(0, 180) : undefined;

        const list = perChannel.get(channelId) ?? [];
        list.push({ title, desc, start, stop });
        perChannel.set(channelId, list);
      }
    }
  } catch {
    clearTimeout(timeout);
    return {};
  }

  const map: EpgMap = {};
  for (const [channelId, programs] of perChannel.entries()) {
    programs.sort((a, b) => a.start - b.start);
    const current = programs.find((p) => p.start <= now && p.stop >= now);
    const next = programs.find((p) => p.start > now);
    if (current || next) {
      map[channelId] = { current, next };
    }
  }

  return map;
}

export async function GET(request: NextRequest) {
  const customUrl = request.nextUrl.searchParams.get("url");
  const idsParam = request.nextUrl.searchParams.get("ids");
  const epgUrl = customUrl && isSafeExternalUrl(customUrl) ? customUrl : DEFAULT_EPG_URL;

  const targetIds = idsParam
    ? new Set(
        idsParam
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      )
    : undefined;

  const cacheKey = `${epgUrl}|${targetIds ? Array.from(targetIds).sort().join(",") : "all"}`;
  const cached = epgCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return NextResponse.json({ epg: cached.map, cached: true });
  }

  const map = await fetchAndParseEpg(epgUrl, targetIds);
  epgCache.set(cacheKey, { expiresAt: Date.now() + EPG_CACHE_TTL_MS, map });

  return NextResponse.json({ epg: map, cached: false });
}
