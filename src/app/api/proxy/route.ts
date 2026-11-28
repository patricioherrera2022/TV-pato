import { NextRequest, NextResponse } from "next/server";
import { isSafeExternalUrl, rewriteM3u8Content } from "@/lib/proxyUtils";
import type { StreamHeaders } from "@/types/iptv";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Range",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(request: NextRequest) {
  const targetUrl = request.nextUrl.searchParams.get("url");
  const rawMode = request.nextUrl.searchParams.get("raw") === "1";
  const customRef = request.nextUrl.searchParams.get("ref") || undefined;
  const customUa = request.nextUrl.searchParams.get("ua") || undefined;

  if (!targetUrl || !isSafeExternalUrl(targetUrl)) {
    return NextResponse.json(
      { error: "URL inválida o no permitida." },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const streamHeaders: StreamHeaders | undefined =
    customRef || customUa ? { referer: customRef, userAgent: customUa } : undefined;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const reqHeaders: Record<string, string> = {
      "User-Agent":
        customUa ||
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      Accept: "*/*",
    };

    if (customRef) {
      reqHeaders["Referer"] = customRef;
      try {
        reqHeaders["Origin"] = new URL(customRef).origin;
      } catch {
        // Ignore invalid origin
      }
    }

    const range = request.headers.get("range");
    if (range) {
      reqHeaders["Range"] = range;
    }

    const upstream = await fetch(targetUrl, {
      headers: reqHeaders,
      redirect: "follow",
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!upstream.ok) {
      return NextResponse.json(
        { error: `El servidor de origen respondió con estado ${upstream.status}` },
        { status: upstream.status, headers: CORS_HEADERS }
      );
    }

    const contentType = upstream.headers.get("content-type") ?? "";
    const ctLower = contentType.toLowerCase();
    const finalUrl = upstream.url || targetUrl;
    const isBinaryMedia =
      ctLower.startsWith("video/") ||
      ctLower.startsWith("audio/") ||
      ctLower.includes("octet-stream");
    const isHlsPlaylist =
      !rawMode &&
      !isBinaryMedia &&
      (ctLower.includes("mpegurl") ||
        ctLower.includes("text/") ||
        finalUrl.toLowerCase().includes(".m3u8") ||
        finalUrl.toLowerCase().includes("workers.dev"));

    if (isHlsPlaylist) {
      const text = await upstream.text();
      if (text.trimStart().startsWith("#EXTM3U")) {
        const rewritten = rewriteM3u8Content(text, finalUrl, streamHeaders);
        return new NextResponse(rewritten, {
          status: 200,
          headers: {
            ...CORS_HEADERS,
            "Content-Type": "application/vnd.apple.mpegurl; charset=utf-8",
            "Cache-Control": "no-cache",
          },
        });
      }
      return new NextResponse(text, {
        status: 200,
        headers: {
          ...CORS_HEADERS,
          "Content-Type": contentType || "text/plain; charset=utf-8",
        },
      });
    }

    const resHeaders = new Headers(CORS_HEADERS);
    if (contentType) resHeaders.set("Content-Type", contentType);
    const contentLength = upstream.headers.get("content-length");
    if (contentLength) resHeaders.set("Content-Length", contentLength);
    const contentRange = upstream.headers.get("content-range");
    if (contentRange) resHeaders.set("Content-Range", contentRange);
    resHeaders.set("Cache-Control", "public, max-age=30");

    return new NextResponse(upstream.body, {
      status: upstream.status,
      headers: resHeaders,
    });
  } catch (err) {
    clearTimeout(timeout);
    const message =
      err instanceof Error && err.name === "AbortError"
        ? "Tiempo de espera agotado al conectar con el stream."
        : "No se pudo conectar con el origen solicitado.";
    return NextResponse.json(
      { error: message },
      { status: 502, headers: CORS_HEADERS }
    );
  }
}
