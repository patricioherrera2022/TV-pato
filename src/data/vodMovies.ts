import type { Movie } from "@/types/vod";

export const BUILTIN_VOD_MOVIES: Movie[] = [
  {
    id: "vod_tears_of_steel",
    title: "Tears of Steel",
    year: 2012,
    duration: "12 min",
    genre: "Ciencia Ficción",
    resolution: "2K / 1080p",
    fps: 60,
    poster:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/7/70/Tos-poster.png/500px-Tos-poster.png",
    synopsis:
      "En un Ámsterdam futurista dominado por robots, un grupo de guerreros y científicos intenta recrear un evento crucial del pasado para salvar el mundo.",
    streamUrl:
      "https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel-fmp4.ism/.m3u8",
    streamType: "hls",
  },
  {
    id: "vod_apple_4k_60",
    title: "Cinema 4K / 2K 60fps Showcase",
    year: 2024,
    duration: "10 min",
    genre: "4K / 2K 60fps",
    resolution: "4K / 2K 60fps",
    fps: 60,
    poster:
      "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=600&q=80",
    synopsis:
      "Demostración cinematográfica adaptativa en alta definición hasta 4K y 2K a 60 cuadros por segundo con soporte multi-bitrate.",
    streamUrl:
      "https://devstreaming-cdn.apple.com/videos/streaming/examples/adv_dv_atmos/main.m3u8",
    streamType: "hls",
  },
  {
    id: "vod_bbb_dark_truths",
    title: "Big Buck Bunny: The Dark Truths",
    year: 2013,
    duration: "10 min",
    genre: "Animación",
    resolution: "1080p 60fps",
    fps: 60,
    poster:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c5/Big_buck_bunny_poster_big.jpg/500px-Big_buck_bunny_poster_big.jpg",
    synopsis:
      "Un conejo gigante y pacífico decide idear un ingenioso plan de venganza cuando tres roedores traviesos arruinan su tranquilo bosque.",
    streamUrl:
      "https://storage.googleapis.com/shaka-demo-assets/bbb-dark-truths-hls/hls.m3u8",
    streamType: "hls",
  },
  {
    id: "vod_angel_one",
    title: "Angel One — Sci-Fi Classic",
    year: 2020,
    duration: "1 min",
    genre: "Ciencia Ficción",
    resolution: "1080p HD",
    fps: 60,
    poster:
      "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=600&q=80",
    synopsis:
      "Producción de ciencia ficción espacial con múltiples pistas de audio y conmutación adaptativa de bitrate en HLS.",
    streamUrl:
      "https://storage.googleapis.com/shaka-demo-assets/angel-one-hls/hls.m3u8",
    streamType: "hls",
  },
  {
    id: "vod_bbb_mux",
    title: "Big Buck Bunny (Edición Remasterizada)",
    year: 2014,
    duration: "10 min",
    genre: "Animación",
    resolution: "1080p HD",
    fps: 60,
    poster:
      "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=600&q=80",
    synopsis:
      "Edición optimizada para streaming adaptativo del clásico animado de código abierto de Blender Foundation.",
    streamUrl: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
    streamType: "hls",
  },
  {
    id: "vod_60fps_reference",
    title: "Ultra Smooth 60fps Reference",
    year: 2023,
    duration: "30 min",
    genre: "4K / 2K 60fps",
    resolution: "2K / 60fps",
    fps: 60,
    poster:
      "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=600&q=80",
    synopsis:
      "Stream de referencia fMP4 a 60fps reales ideal para probar fluidez en PC, Android y Amazon Fire TV Stick.",
    streamUrl:
      "https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8",
    streamType: "hls",
  },
];
