# TV Pato — PWA de TV en Vivo & Películas VOD (hasta 4K/2K 60fps)

Aplicación web progresiva (PWA) responsiva en modo oscuro inmersivo diseñada para **Web PC**, **Android** y **Amazon Fire TV Stick**.

## Características principales
- **TV en Vivo (Argentina, Latinoamérica y Todo el Mundo)**: Catálogo con verificación automática de señales online, espejos de respaldo (`backupUrls`), guía de programación **EPG (XMLTV)** en tiempo real y soporte para **Radios FM**.
- **Reproductor Nativo Unificado (HLS.js + YouTube Live)**: Controles propios con **Timeshift / DVR** (retroceder hasta 1 hora en directos compatibles), selector de calidad adaptativa, Picture-in-Picture, Pantalla Completa y Zapping Rápido.
- **Películas VOD (hasta 2K / 4K 60fps)**: Reproductor de cine con subtítulos `.SRT`/`.VTT`, velocidad de reproducción, continuación automática e importación de listas M3U locales.
- **Detección inteligente de entorno**: Adapta la interfaz y los controles automáticamente para **PC**, **Android móvil** y **Amazon Fire TV Stick** (con navegación D-Pad por control remoto).
- **Login & Registro seguro**: Sesiones firmadas con cookies `HttpOnly` (cuenta inicial: `admin` / `pato1234`).

## Desarrollo local
```bash
npm install
npm run dev
```
Abrí `http://localhost:3000`.

## Despliegue con Docker
```bash
docker build -t tv-pato .
docker run -d -p 3000:3000 -e TVPATO_AUTH_SECRET="tu-clave-secreta" --name tv-pato tv-pato
```

## Despliegue en Vercel
1. Subí el repositorio a GitHub.
2. Importalo en Vercel y definí la variable de entorno `TVPATO_AUTH_SECRET`.
3. Desplegá directamente (Next.js App Router + API Routes listas).
