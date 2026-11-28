import type { CategorySummary, Channel, StreamHeaders } from "@/types/iptv";

const GROUP_TRANSLATIONS: Record<string, string> = {
  // Noticias
  news: "Noticias",
  noticias: "Noticias",
  informativos: "Noticias",
  // Deportes
  sports: "Deportes",
  sport: "Deportes",
  deportes: "Deportes",
  deporte: "Deportes",
  auto: "Deportes",
  motor: "Deportes",
  "lpf play": "Deportes",
  // Cine
  movies: "Cine",
  movie: "Cine",
  cinema: "Cine",
  cine: "Cine",
  peliculas: "Cine",
  "películas": "Cine",
  "pluto cine": "Cine",
  "pack hbo": "Cine",
  classic: "Cine",
  "clásicos": "Cine",
  // Series
  series: "Series",
  "cine y series": "Cine",
  novelas: "Series",
  // Comedia
  comedy: "Comedia",
  comedia: "Comedia",
  humor: "Comedia",
  // Infantil
  kids: "Infantil",
  children: "Infantil",
  animation: "Infantil",
  animacion: "Infantil",
  "animación": "Infantil",
  infantil: "Infantil",
  infantiles: "Infantil",
  // Entretenimiento
  entertainment: "Entretenimiento",
  entretenimiento: "Entretenimiento",
  variedad: "Entretenimiento",
  variedades: "Entretenimiento",
  lifestyle: "Entretenimiento",
  "estilo de vida": "Entretenimiento",
  family: "Entretenimiento",
  familia: "Entretenimiento",
  cooking: "Entretenimiento",
  "gastronomía": "Entretenimiento",
  travel: "Entretenimiento",
  viajes: "Entretenimiento",
  shop: "Entretenimiento",
  amigis: "Entretenimiento",
  // Música & Radios
  music: "Música",
  musica: "Música",
  "música": "Música",
  radios: "Radios",
  radio: "Radios",
  // Documentales
  documentary: "Documentales",
  documentaries: "Documentales",
  documentales: "Documentales",
  science: "Documentales",
  ciencia: "Documentales",
  outdoor: "Documentales",
  "aire libre": "Documentales",
  // Cultura y Educación
  culture: "Cultura",
  cultura: "Cultura",
  cultural: "Cultura",
  education: "Cultura",
  educacion: "Cultura",
  "educación": "Cultura",
  legislative: "Cultura",
  "política": "Cultura",
  business: "Noticias",
  weather: "Noticias",
  clima: "Noticias",
  tecnologia: "Documentales",
  "tecnología": "Documentales",
  // Religión
  religious: "Religión",
  religiosos: "Religión",
  "religión": "Religión",
  // Adultos (+18)
  adultos: "Adultos",
  adulto: "Adultos",
  adult: "Adultos",
  xxx: "Adultos",
  "+18": "Adultos",
  "18+": "Adultos",
  sexual: "Adultos",
  erotico: "Adultos",
  "erótico": "Adultos",
  // TV Abierta & Regionales
  abierta: "TV Abierta",
  "tv abierta": "TV Abierta",
  "señal abierta": "TV Abierta",
  "general/abierta": "TV Abierta",
  "canales de argentina": "TV Abierta",
  "canales del interior": "TV Abierta",
  regionales: "TV Abierta",
  cuyo: "TV Abierta",
  noa: "TV Abierta",
  patagonia: "TV Abierta",
  centro: "TV Abierta",
  "buenos aires": "TV Abierta",
  "litoral / nea": "TV Abierta",
  // Generic
  general: "General",
  mundo: "Noticias",
  undefined: "General",
  other: "General",
  misc: "General",
  internacional: "General",
};

const COUNTRY_NAME_TO_CODE: Record<string, string> = {
  argentina: "AR",
  mexico: "MX",
  "méxico": "MX",
  chile: "CL",
  colombia: "CO",
  uruguay: "UY",
  peru: "PE",
  "perú": "PE",
  paraguay: "PY",
  ecuador: "EC",
  bolivia: "BO",
  venezuela: "VE",
  spain: "ES",
  "españa": "ES",
  "united states": "US",
  usa: "US",
  "united kingdom": "GB",
  brazil: "BR",
  brasil: "BR",
  france: "FR",
  francia: "FR",
  germany: "DE",
  alemania: "DE",
  italy: "IT",
  italia: "IT",
  japan: "JP",
  honduras: "HN",
};

const KNOWN_NON_AR_PATTERNS: { regex: RegExp; code: string }[] = [
  { regex: /\b(tve|televisi[oó]n espa[nñ]ola|antena 3|la 1|24h rtve|teledeporte)\b/i, code: "ES" },
  { regex: /\b(dw espa[nñ]ol|deutsche welle)\b/i, code: "DE" },
  { regex: /\b(france 24)\b/i, code: "FR" },
  { regex: /\b(euronews)\b/i, code: "EU" },
  { regex: /\b(copan ruinas|ctv internacional)\b/i, code: "HN" },
  { regex: /\b(la tremenda)\b/i, code: "PE" },
  { regex: /\b(bajos de mena|chv|chilevisi[oó]n|t13|ucvtv|la red 2|mega chile)\b/i, code: "CL" },
  { regex: /\b(win sports|caracol|rcn)\b/i, code: "CO" },
  { regex: /\b(distrito comedia|las estrellas|televisa|azteca|multimedios|imagen tv)\b/i, code: "MX" },
  { regex: /\b(telemundo|univision|ewtn|daystar|enlace|bbc|cnn en espa[nñ]ol|abc news|nbc|cbs)\b/i, code: "US" },
  { regex: /\b(fifa\+|rt espa[nñ]ol)\b/i, code: "INT" },
];

function hashString(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function inferCategoryFromName(name: string): string | null {
  const n = name.toLowerCase();
  if (/\b(adultos?|adult|xxx|\+18|18\+|sexual|sextreme|sex\b|porn|er[oó]tic[oa]?|playboy|venus|penthouse|hustler|brazzers|vivid|dorcel|redlight)\b/.test(n)) {
    return "Adultos";
  }
  if (/\b(comedia|comedy|humor|distrito comedia|risas)\b/.test(n)) return "Comedia";
  if (/\b(noticia|news|tn\b|c5n|ln\+|a24|cr[oó]nica|canal 26|\+perfil|canal e|dw espa|24\/7|24h|euronews|france 24|ip noticias)\b/.test(n)) {
    return "Noticias";
  }
  if (/\b(sport|deport|f[uú]tbol|fifa|tyc|espn|fox sports|dsports|tnt sports|lpf|golf|tennis|motor|garage)\b/.test(n)) {
    return "Deportes";
  }
  if (/\b(cine|movie|film|hbo|cinemax|space|tcm|studio universal|amc\b|volver|xtrema acci|xtrema terror|pel[ií]cula)\b/.test(n)) {
    return "Cine";
  }
  if (/\b(series|axn|warner|sony|star channel|universal tv|fx\b|tnt series|tnt novelas|a&e|atres series)\b/.test(n)) {
    return "Series";
  }
  if (/\b(kids|infantil|cartoon|disney|nick|paka\s?paka|plim plim|baby tv|baby first|tooncast|magic kids|discovery kids)\b/.test(n)) {
    return "Infantil";
  }
  if (/\b(radio|fm\b|la 100|aspen|vorterix|rock\s*&\s*pop|latina tv|m[aá]xima 89)\b/.test(n)) {
    return "Radios";
  }
  if (/\b(m[uú]sica|music|mtv|quiero m[uú]sica|cumbia|kpop|urban mix|chamam[eé]|folclore|beats)\b/.test(n)) {
    return "Música";
  }
  if (/\b(documental|discovery|nat geo|national geographic|history|animal planet|investigation|ciencia|chacra|viajar)\b/.test(n)) {
    return "Documentales";
  }
  if (/\b(cultura|encuentro|universidad|unlp|educa|congreso)\b/.test(n)) {
    return "Cultura";
  }
  if (/\b(religi[oó]n|enlace|ewtn|cristovisi|daystar|luz|orbe 21|santa mar[ií]a|mar[ií]a tv|unife|viento recio|solidaria|man[aá]|sublime gracia)\b/.test(n)) {
    return "Religión";
  }
  if (/\b(telefe|el trece|am[eé]rica tv|el nueve|canal 9|tv p[uú]blica|canal siete|canal 7|net tv|canal de la ciudad|telemax|argentin[ií]sima)\b/.test(n)) {
    return "TV Abierta";
  }
  return null;
}

export function normalizeGroup(rawGroup?: string, channelName?: string): string {
  // Strip emojis and pictographs so "Deportes 🇦🇷" and "Deportes 🌎" merge cleanly into "Deportes"
  const cleaned = (rawGroup ?? "")
    .replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}]/gu, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  const isPlaceholder =
    !cleaned ||
    /^[-–—_.\/\\]+$/.test(cleaned) ||
    cleaned.toLowerCase() === "n/a";

  let mapped = "General";

  if (!isPlaceholder) {
    const lowerFull = cleaned.toLowerCase();
    if (GROUP_TRANSLATIONS[lowerFull]) {
      mapped = GROUP_TRANSLATIONS[lowerFull];
    } else if (COUNTRY_NAME_TO_CODE[lowerFull]) {
      // Group title is a country name (e.g. Free-TV/IPTV) -> infer genre from channel name
      mapped = (channelName && inferCategoryFromName(channelName)) || "TV Abierta";
    } else {
      const parts = cleaned
        .split(/[;|,/]/)
        .map((p) => p.trim())
        .filter(Boolean);

      let found: string | undefined;
      for (const part of parts) {
        const key = part.toLowerCase();
        if (GROUP_TRANSLATIONS[key] && GROUP_TRANSLATIONS[key] !== "General") {
          found = GROUP_TRANSLATIONS[key];
          break;
        }
      }
      mapped = found ?? (parts[0] ? parts[0].charAt(0).toUpperCase() + parts[0].slice(1) : "General");
    }
  }

  // Refine generic groups using channel name so Comedy, Sports, News, Kids, etc. land in the right category
  if (
    channelName &&
    (mapped === "General" || mapped === "TV Abierta" || mapped === "Entretenimiento")
  ) {
    const inferred = inferCategoryFromName(channelName);
    if (inferred) {
      // Keep flagship open-air channels in TV Abierta unless they are clearly Noticias/Deportes/etc.
      if (mapped === "TV Abierta" && inferred === "TV Abierta") {
        return "TV Abierta";
      }
      if (mapped === "General" || inferred !== "TV Abierta") {
        return inferred;
      }
    }
  }

  return mapped;
}

function detectCountry(
  attrs: Record<string, string>,
  cleanName: string,
  rawGroup: string | undefined,
  url: string,
  defaultCountry?: string
): string | undefined {
  // 1) Explicit tvg-country
  const explicit = attrs["tvg-country"]?.trim().toUpperCase();
  if (explicit && /^[A-Z]{2,3}$/.test(explicit)) {
    return explicit;
  }

  // 2) Check known non-AR channel names first (prevents TVE, DW, etc. from being tagged AR)
  for (const rule of KNOWN_NON_AR_PATTERNS) {
    if (rule.regex.test(cleanName)) {
      return rule.code;
    }
  }

  // 3) Check tvg-id suffix (properly stripping @SD / @HD / @South before taking .xx!)
  const tvgId = attrs["tvg-id"];
  if (tvgId) {
    if (/^ar\d{3,}$/i.test(tvgId)) return "AR";
    const beforeAt = tvgId.split("@")[0];
    if (beforeAt.includes(".")) {
      const suffix = beforeAt.split(".").pop()?.toUpperCase();
      if (suffix && /^[A-Z]{2}$/.test(suffix)) {
        return suffix;
      }
    }
  }

  // 4) Check country name in group-title (e.g. Free-TV uses group-title="Argentina", "Spain", etc.)
  if (rawGroup) {
    const gLower = rawGroup.trim().toLowerCase();
    if (COUNTRY_NAME_TO_CODE[gLower]) {
      return COUNTRY_NAME_TO_CODE[gLower];
    }
    if (gLower.includes("argentina") || gLower.includes("interior") || gLower.includes("buenos aires") || gLower.includes("patagonia") || gLower.includes("cuyo")) {
      return "AR";
    }
  }

  // 5) Check explicit country tag in name like "(ARG)", "(MEX)", "(ES)", "(AR)"
  const parenMatch = cleanName.match(/\((AR|ARG|MX|MEX|CL|CO|PE|UY|ES|US|BR|PY|EC|BO|VE)\)/i);
  if (parenMatch) {
    const tag = parenMatch[1].toUpperCase();
    if (tag === "ARG") return "AR";
    if (tag === "MEX") return "MX";
    return tag;
  }

  // 6) Check URL domain hints (.com.ar, .gov.ar, .edu.ar, .ar/, .es/, .cl/, .pe/)
  try {
    const host = new URL(url).hostname.toLowerCase();
    if (host.endsWith(".ar")) return "AR";
    if (host.endsWith(".cl")) return "CL";
    if (host.endsWith(".pe")) return "PE";
    if (host.endsWith(".mx")) return "MX";
    if (host.endsWith(".es")) return "ES";
    if (host.endsWith(".uy")) return "UY";
    if (host.endsWith(".co")) return "CO";
  } catch {
    // Ignore non-http URLs like plugin://
  }

  return defaultCountry;
}

function extractAttributes(line: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRegex = /([a-zA-Z0-9_-]+)="([^"]*)"/g;
  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(line)) !== null) {
    attrs[match[1].toLowerCase()] = match[2].trim();
  }
  return attrs;
}

function extractTitle(extinfLine: string): string {
  let inQuotes = false;
  let lastComma = -1;
  for (let i = 0; i < extinfLine.length; i++) {
    const ch = extinfLine[i];
    if (ch === '"') inQuotes = !inQuotes;
    else if (ch === "," && !inQuotes) lastComma = i;
  }
  if (lastComma === -1) return "Canal sin nombre";
  return extinfLine.slice(lastComma + 1).trim() || "Canal sin nombre";
}

function extractQualityAndCleanName(rawName: string): {
  cleanName: string;
  quality?: string;
  isGeoBlocked: boolean;
} {
  let isGeoBlocked = false;
  let quality: string | undefined;

  let name = rawName;
  if (/\[geo-blocked\]/i.test(name)) {
    isGeoBlocked = true;
    name = name.replace(/\[geo-blocked\]/gi, "").trim();
  }
  name = name.replace(/\[not 24\/7\]/gi, "").trim();

  const qualityMatch = name.match(/\((4K|2160p|1080p|1080i|720p|576p|480p|360p|240p|HD|SD)\)/i);
  if (qualityMatch) {
    quality = qualityMatch[1].toUpperCase().replace("P", "p").replace("I", "i");
    name = name.replace(qualityMatch[0], "").trim();
  }

  name = name.replace(/\s{2,}/g, " ").trim();
  return { cleanName: name || rawName, quality, isGeoBlocked };
}

export function extractEpgUrlFromM3U(content: string): string | undefined {
  const firstLine = content.replace(/\r\n/g, "\n").split("\n")[0] ?? "";
  if (!firstLine.startsWith("#EXTM3U")) return undefined;
  const attrs = extractAttributes(firstLine);
  const url = attrs["url-tvg"] || attrs["x-tvg-url"];
  return url && /^https?:\/\//i.test(url) ? url : undefined;
}

export function extractYouTubeChannelId(rawUrl: string): string | undefined {
  const chMatch = rawUrl.match(/youtube\.com\/channel\/(UC[a-zA-Z0-9_-]{10,})/i);
  if (chMatch) return chMatch[1];
  const liveMatch = rawUrl.match(/youtube\.com\/embed\/live_stream\?channel=(UC[a-zA-Z0-9_-]{10,})/i);
  if (liveMatch) return liveMatch[1];
  return undefined;
}

export function extractYouTubeId(rawUrl: string): string | undefined {
  const pluginMatch = rawUrl.match(/plugin:\/\/plugin\.video\.youtube\/play\/\?video_id=([a-zA-Z0-9_-]{6,})/i);
  if (pluginMatch) return pluginMatch[1];

  const watchMatch = rawUrl.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/live\/)([a-zA-Z0-9_-]{6,})/i);
  if (watchMatch) return watchMatch[1];

  return undefined;
}

export function isDirectAudioUrl(url: string): boolean {
  const lower = url.toLowerCase();
  return (
    lower.endsWith(".mp3") ||
    lower.endsWith(".aac") ||
    lower.endsWith(".ogg") ||
    lower.includes(";stream") ||
    lower.includes("streamtheworld.com")
  );
}

export function parseM3U(
  content: string,
  options?: {
    defaultCountry?: string;
    skipGeoBlocked?: boolean;
    maxChannels?: number;
  }
): Channel[] {
  const lines = content.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  const channels: Channel[] = [];
  const seenUrls = new Set<string>();

  let pendingMeta: {
    attrs: Record<string, string>;
    rawName: string;
    headers: StreamHeaders;
  } | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    if (line.startsWith("#EXTINF:")) {
      const attrs = extractAttributes(line);
      const headers: StreamHeaders = {};
      if (attrs["http-referrer"] || attrs["http-referer"]) {
        headers.referer = attrs["http-referrer"] || attrs["http-referer"];
      }
      if (attrs["http-user-agent"]) {
        headers.userAgent = attrs["http-user-agent"];
      }
      pendingMeta = {
        attrs,
        rawName: extractTitle(line),
        headers,
      };
      continue;
    }

    if (line.startsWith("#EXTVLCOPT:") && pendingMeta) {
      const opt = line.slice("#EXTVLCOPT:".length).trim();
      const eqIdx = opt.indexOf("=");
      if (eqIdx !== -1) {
        const key = opt.slice(0, eqIdx).trim().toLowerCase();
        const val = opt.slice(eqIdx + 1).trim();
        if (key === "http-referrer" || key === "http-referer") {
          pendingMeta.headers.referer = val;
        } else if (key === "http-user-agent") {
          pendingMeta.headers.userAgent = val;
        }
      }
      continue;
    }

    if (line.startsWith("#KODIPROP:") && pendingMeta) {
      const prop = line.slice("#KODIPROP:".length).trim();
      if (prop.toLowerCase().startsWith("inputstream.adaptive.stream_headers=")) {
        const headerStr = prop.slice("inputstream.adaptive.stream_headers=".length);
        const params = new URLSearchParams(headerStr);
        const ref = params.get("Referer") || params.get("referer");
        const ua = params.get("User-Agent") || params.get("user-agent");
        if (ref && !pendingMeta.headers.referer) pendingMeta.headers.referer = ref;
        if (ua && !pendingMeta.headers.userAgent) pendingMeta.headers.userAgent = ua;
      }
      continue;
    }

    if (line.startsWith("#")) {
      continue;
    }

    const youtubeId = extractYouTubeId(line);
    const youtubeChannelId = extractYouTubeChannelId(line);
    if (!/^https?:\/\//i.test(line) && !youtubeId && !youtubeChannelId) {
      pendingMeta = null;
      continue;
    }

    const url = line;
    if (seenUrls.has(url)) {
      pendingMeta = null;
      continue;
    }

    if (!pendingMeta && channels.length > 0) {
      seenUrls.add(url);
      const prev = channels[channels.length - 1];
      if (!prev.backupUrls) prev.backupUrls = [];
      if (prev.backupUrls.length < 4) prev.backupUrls.push(url);
      continue;
    }

    const attrs = pendingMeta?.attrs ?? {};
    const rawName = pendingMeta?.rawName ?? attrs["tvg-name"] ?? "Canal en vivo";
    const { cleanName, quality, isGeoBlocked } = extractQualityAndCleanName(rawName);

    if (options?.skipGeoBlocked && isGeoBlocked) {
      pendingMeta = null;
      continue;
    }

    seenUrls.add(url);

    const group = normalizeGroup(attrs["group-title"], cleanName);
    const logo =
      attrs["tvg-logo"] && /^https?:\/\//i.test(attrs["tvg-logo"])
        ? attrs["tvg-logo"]
        : undefined;
    const country = detectCountry(
      attrs,
      cleanName,
      attrs["group-title"],
      url,
      options?.defaultCountry
    );

    const idSeed = attrs["tvg-id"] ? `${attrs["tvg-id"]}|${url}` : `${cleanName}|${url}`;
    const hasHeaders =
      Boolean(pendingMeta?.headers.referer) || Boolean(pendingMeta?.headers.userAgent);
    const isRadio =
      attrs["radio"] === "true" ||
      isDirectAudioUrl(url) ||
      (group === "Radios" && !url.toLowerCase().includes(".m3u8"));

    channels.push({
      id: `ch_${hashString(idSeed)}`,
      name: cleanName,
      url,
      logo,
      group,
      country,
      tvgId: attrs["tvg-id"] || undefined,
      tvgName: attrs["tvg-name"] || undefined,
      quality,
      isGeoBlocked,
      isRadio,
      youtubeId,
      youtubeChannelId,
      headers: hasHeaders ? pendingMeta?.headers : undefined,
    });

    pendingMeta = null;

    if (options?.maxChannels && channels.length >= options.maxChannels) {
      break;
    }
  }

  return channels;
}

export function buildCategories(channels: Channel[]): CategorySummary[] {
  const counts = new Map<string, number>();
  for (const ch of channels) {
    const g = ch.group || "General";
    counts.set(g, (counts.get(g) ?? 0) + 1);
  }

  const priorityOrder = [
    "Noticias",
    "TV Abierta",
    "Deportes",
    "Cine",
    "Series",
    "Comedia",
    "Entretenimiento",
    "Infantil",
    "Documentales",
    "Música",
    "Radios",
    "Cultura",
    "Religión",
    "General",
  ];

  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => {
      const idxA = priorityOrder.indexOf(a.name);
      const idxB = priorityOrder.indexOf(b.name);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return b.count - a.count;
    });
}
