import type { StreamHeaders } from "@/types/iptv";

export function buildProxyUrl(targetUrl: string, headers?: StreamHeaders): string {
  const params = new URLSearchParams({ url: targetUrl });
  if (headers?.referer) params.set("ref", headers.referer);
  if (headers?.userAgent) params.set("ua", headers.userAgent);
  return `/api/proxy?${params.toString()}`;
}

export function isSafeExternalUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "::1" ||
      host === "0.0.0.0" ||
      host.endsWith(".local") ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      /^169\.254\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function rewriteM3u8Content(
  content: string,
  baseUrl: string,
  headers?: StreamHeaders
): string {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  return lines
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;

      if (trimmed.startsWith("#")) {
        return line.replace(/URI="([^"]+)"/g, (_match, uri: string) => {
          try {
            const resolved = new URL(uri, baseUrl).toString();
            return `URI="${buildProxyUrl(resolved, headers)}"`;
          } catch {
            return `URI="${uri}"`;
          }
        });
      }

      try {
        const resolved = new URL(trimmed, baseUrl).toString();
        return buildProxyUrl(resolved, headers);
      } catch {
        return line;
      }
    })
    .join("\n");
}
