import { NextResponse } from "next/server";

export const runtime = "nodejs";

/**
 * Endpoint de control de versiones para el APK nativo (tv-pato-android).
 * Para lanzar una actualización a todos tus usuarios:
 * 1) Push de un tag vX.Y.Z → GitHub Actions compila y publica tv-pato.apk en Releases.
 * 2) Actualizá versionCode / changelog acá (o en Environment Variables de Vercel).
 */
export async function GET() {
  const versionCode = Number(process.env.ANDROID_LATEST_VERSION_CODE || 7);
  const versionName = process.env.ANDROID_LATEST_VERSION_NAME || "2.4.1";
  const apkUrl =
    process.env.ANDROID_APK_URL ||
    "https://patotvvv-lyart.vercel.app/downloads/tv-pato.apk";
  const changelog =
    process.env.ANDROID_CHANGELOG ||
    "Reproducción de películas con el reproductor estándar de PlayLatin (https://playlatinsrc.co/movie/{id}) integrado en la app, con pantalla completa y selector de idioma.";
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
