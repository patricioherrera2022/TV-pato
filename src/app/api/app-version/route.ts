import { NextResponse } from "next/server";

export const runtime = "nodejs";

/**
 * Endpoint de control de versiones para el APK nativo (tv-pato-android).
 * Para lanzar una actualización a todos tus usuarios:
 * 1) Subí el nuevo APK a GitHub Releases (o cualquier URL HTTPS directa).
 * 2) Actualizá ANDROID_LATEST_VERSION_CODE (o los valores por defecto acá abajo).
 */
export async function GET() {
  const versionCode = Number(process.env.ANDROID_LATEST_VERSION_CODE || 1);
  const versionName = process.env.ANDROID_LATEST_VERSION_NAME || "2.0.0";
  const apkUrl =
    process.env.ANDROID_APK_URL ||
    "https://github.com/patricioherrera2022/TV-pato/releases/latest/download/tv-pato.apk";
  const changelog =
    process.env.ANDROID_CHANGELOG ||
    "Nueva interfaz Fire TV Stick (Guía 3 Columnas + Filas TV), selector de dispositivo, reproductor ExoPlayer y pantalla de carga Edición Navidad.";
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
