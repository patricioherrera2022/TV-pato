import { NextResponse } from "next/server";

export const runtime = "nodejs";

/**
 * Endpoint de control de versiones para el APK nativo (tv-pato-android).
 * Para lanzar una actualización a todos tus usuarios:
 * 1) Push de un tag vX.Y.Z → GitHub Actions compila y publica tv-pato.apk en Releases.
 * 2) Actualizá versionCode / changelog acá (o en Environment Variables de Vercel).
 */
export async function GET() {
  const versionCode = Number(process.env.ANDROID_LATEST_VERSION_CODE || 5);
  const versionName = process.env.ANDROID_LATEST_VERSION_NAME || "2.3.0";
  const apkUrl =
    process.env.ANDROID_APK_URL ||
    "https://patotvvv-lyart.vercel.app/downloads/tv-pato.apk";
  const changelog =
    process.env.ANDROID_CHANGELOG ||
    "Nueva sección Películas nativa (después de Argentina) en Fire TV, Celular y Tablet con cartelera TMDB, géneros, tráilers y «Dónde ver en Argentina».";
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
