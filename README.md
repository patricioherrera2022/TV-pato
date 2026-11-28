# TV Pato — PWA de TV en Vivo & Películas VOD (hasta 4K/2K 60fps)

Aplicación web progresiva (PWA) responsiva en modo oscuro inmersivo diseñada para **Web PC**, **Android** y **Amazon Fire TV Stick**.

## Características principales
- **TV en Vivo (Argentina, Latinoamérica y Todo el Mundo)**: Catálogo con verificación automática de señales online, espejos de respaldo (`backupUrls`), guía de programación **EPG (XMLTV)** en tiempo real y soporte para **Radios FM**.
- **Reproductor Nativo Unificado (HLS.js + YouTube Live)**: Controles propios con **Timeshift / DVR** (retroceder hasta 1 hora en directos compatibles), selector de calidad adaptativa, Picture-in-Picture, Pantalla Completa y Zapping Rápido.
- **Películas On Demand + Catálogo TMDB**: Tendencias, filtros por género en `es-AR`, búsqueda con debounce, fichas con reparto, tráilers oficiales de YouTube, «Dónde ver en Argentina» (Watch Providers) y reproductor VOD hasta **2K / 4K 60fps** con subtítulos `.SRT`/`.VTT`, velocidad, continuación automática e importación M3U.
- **Detección inteligente de entorno**: Adapta la interfaz y los controles automáticamente para **PC**, **Android móvil** y **Amazon Fire TV Stick** (con navegación D-Pad por control remoto).
- **Login & Registro seguro**: Sesiones firmadas con cookies `HttpOnly` (cuenta inicial: `admin` / `pato1234`).

## Variables de entorno (`.env.local` y Vercel)
```env
# Clave secreta para firmar sesiones HttpOnly
TVPATO_AUTH_SECRET=tu-clave-secreta-larga

# Catálogo oficial de películas TMDB (solo server-side, nunca se expone al cliente)
TMDB_API_KEY=tu-api-key-v3-de-tmdb
# Opcional: token v4 Bearer en lugar de TMDB_API_KEY
TMDB_READ_TOKEN=
```

## Desarrollo local
```bash
npm install
npm run dev
```
Abrí `http://localhost:3000`.

## Despliegue con Docker
```bash
docker build -t tv-pato .
docker run -d -p 3000:3000 \
  -e TVPATO_AUTH_SECRET="tu-clave-secreta" \
  -e TMDB_API_KEY="tu-tmdb-api-key" \
  --name tv-pato tv-pato
```

## Despliegue en Vercel
1. Importá el repositorio en Vercel.
2. Cargá `TVPATO_AUTH_SECRET` y `TMDB_API_KEY` en **Settings → Environment Variables**.
3. Desplegá directamente (Next.js App Router + API Routes listas).

> *This product uses the TMDB API but is not endorsed or certified by TMDB.*
