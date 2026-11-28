import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const TMDB_BASE = "https://api.themoviedb.org/3";
const ALLOWED_PATH_PATTERNS = [
  /^trending\/movie\/(day|week)$/,
  /^discover\/movie$/,
  /^search\/movie$/,
  /^genre\/movie\/list$/,
  /^movie\/\d+$/,
  /^movie\/\d+\/watch\/providers$/,
  /^movie\/\d+\/similar$/,
];

// Simple in-memory rate window (max 40 req/s)
let windowStart = Date.now();
let requestCount = 0;

function checkRateLimit(): boolean {
  const now = Date.now();
  if (now - windowStart >= 1000) {
    windowStart = now;
    requestCount = 0;
  }
  requestCount += 1;
  return requestCount <= 40;
}

async function fetchTmdbWithRetry(
  url: string,
  headers: HeadersInit
): Promise<Response> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const res = await fetch(url, {
        headers,
        signal: controller.signal,
        next: { revalidate: 3600 },
      });
      clearTimeout(timer);

      if (res.status === 429 && attempt === 0) {
        const retryAfter = Number(res.headers.get("retry-after") || "1");
        await new Promise((r) => setTimeout(r, Math.min(2500, retryAfter * 1000)));
        continue;
      }
      return res;
    } catch (err) {
      clearTimeout(timer);
      if (attempt === 1) throw err;
    }
  }
  throw new Error("TMDB fetch failed");
}

export async function GET(req: NextRequest) {
  const apiKey = process.env.TMDB_API_KEY?.trim();
  const readToken = process.env.TMDB_READ_TOKEN?.trim();

  if (!apiKey && !readToken) {
    return NextResponse.json(
      {
        error: "TMDB_NOT_CONFIGURED",
        message: "Configurá TMDB_API_KEY o TMDB_READ_TOKEN en .env.local o Vercel.",
      },
      { status: 503 }
    );
  }

  if (!checkRateLimit()) {
    return NextResponse.json(
      { error: "Demasiadas consultas a TMDB. Reintentá en un segundo." },
      { status: 429 }
    );
  }

  const p = req.nextUrl.searchParams;
  const rawPath = (p.get("path") ?? "trending/movie/week").replace(/^\/+/, "");

  const isAllowed = ALLOWED_PATH_PATTERNS.some((re) => re.test(rawPath));
  if (!isAllowed) {
    return NextResponse.json(
      { error: "Ruta TMDB no permitida." },
      { status: 400 }
    );
  }

  const qs = new URLSearchParams({
    language: "es-AR",
  });

  if (apiKey && !readToken) {
    qs.set("api_key", apiKey);
  }

  const page = p.get("page");
  if (page && /^\d+$/.test(page)) qs.set("page", page);

  const query = p.get("query");
  if (query) {
    qs.set("query", query);
    qs.set("include_adult", "false");
  }

  const withGenres = p.get("with_genres");
  if (withGenres && /^[\d,]+$/.test(withGenres)) {
    qs.set("with_genres", withGenres);
  }

  if (/^movie\/\d+$/.test(rawPath)) {
    qs.set("append_to_response", "videos,credits");
  }

  if (rawPath.endsWith("/watch/providers")) {
    qs.set("watch_region", "AR");
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (readToken) {
    headers["Authorization"] = `Bearer ${readToken}`;
  }

  try {
    const upstream = await fetchTmdbWithRetry(
      `${TMDB_BASE}/${rawPath}?${qs.toString()}`,
      headers
    );
    const data = await upstream.json();

    return NextResponse.json(data, {
      status: upstream.status,
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=600",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "No se pudo consultar el catálogo de TMDB." },
      { status: 502 }
    );
  }
}
