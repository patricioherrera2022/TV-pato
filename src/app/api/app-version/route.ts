import { NextResponse } from "next/server";

export const runtime = "nodejs";

/**
 * Endpoint de control de versiones para el APK nativo (tv-pato-android).
 * Para lanzar una actualización a todos tus usuarios:
 * 1) Push de un tag vX.Y.Z → GitHub Actions compila y publica tv-pato.apk en Releases.
 * 2) Actualizá versionCode / changelog acá (o en Environment Variables de Vercel).
 */
export async function GET() {
  const versionCode = Number(process.env.ANDROID_LATEST_VERSION_CODE || 4);
  const versionName = process.env.ANDROID_LATEST_VERSION_NAME || "2.2.0";
  const apkUrl =
    process.env.ANDROID_APK_URL ||
    "https://github.com/patricioherrera2022/TV-pato/releases/latest/download/tv-pato.apk";
  const changelog =
    process.env.ANDROID_CHANGELOG ||
    "Ingreso rápido solo con PIN 5229, foco D-Pad visible en Celular/Tablet (sin quedar trabado en Fire TV), botón Menú para cambiar de dispositivo y correcciones HLS.";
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
