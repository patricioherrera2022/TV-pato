import { NextResponse } from "next/server";

export const runtime = "nodejs";

/**
 * Endpoint de control de versiones para el APK nativo (tv-pato-android).
 * Para lanzar una actualización a todos tus usuarios:
 * 1) Push de un tag vX.Y.Z → GitHub Actions compila y publica tv-pato.apk en Releases.
 * 2) Actualizá versionCode / changelog acá (o en Environment Variables de Vercel).
 */
export async function GET() {
  const versionCode = Number(process.env.ANDROID_LATEST_VERSION_CODE || 3);
  const versionName = process.env.ANDROID_LATEST_VERSION_NAME || "2.1.1";
  const apkUrl =
    process.env.ANDROID_APK_URL ||
    "https://github.com/patricioherrera2022/TV-pato/releases/latest/download/tv-pato.apk";
  const changelog =
    process.env.ANDROID_CHANGELOG ||
    "Corrección de reproducción HLS vía proxy (América TV y más canales), sin superposición de botones en errores, OSD de zapping, logos SVG + insignias y sonido Edición Navidad.";
  const forceUpdate = process.env.ANDROID_FORCE_UPDATE === "true";

  return NextResponse.json(
    {
      versionCode,
      versionName,
      apkUrl,
      changelog,
      forceUpdate,
    },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
