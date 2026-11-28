export interface TmdbGenreItem {
  id: number;
  name: string;
}

export const TMDB_MOVIE_GENRES: TmdbGenreItem[] = [
  { id: 28, name: "Acción" },
  { id: 12, name: "Aventura" },
  { id: 16, name: "Animación" },
  { id: 35, name: "Comedia" },
  { id: 80, name: "Crimen" },
  { id: 99, name: "Documental" },
  { id: 18, name: "Drama" },
  { id: 10751, name: "Familia" },
  { id: 14, name: "Fantasía" },
  { id: 36, name: "Historia" },
  { id: 27, name: "Terror" },
  { id: 10402, name: "Música" },
  { id: 9648, name: "Misterio" },
  { id: 10749, name: "Romance" },
  { id: 878, name: "Ciencia Ficción" },
  { id: 53, name: "Suspenso" },
  { id: 10752, name: "Bélica" },
  { id: 37, name: "Western" },
];

export const TMDB_GENRE_MAP: Record<number, string> = Object.fromEntries(
  TMDB_MOVIE_GENRES.map((g) => [g.id, g.name])
);

export function getGenreNameById(id: number): string {
  return TMDB_GENRE_MAP[id] ?? "Cine";
}
