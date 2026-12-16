/**
 * Géneros reales de TMDB con un solo nombre para pelis y series.
 * Las series usan categorías combinadas (p. ej. "Sci-Fi & Fantasy"), que aquí se abren en sus géneros.
 */
const PELI: Record<number, string> = {
  28: 'Acción', 12: 'Aventura', 16: 'Animación', 35: 'Comedia', 80: 'Crimen', 99: 'Documental', 18: 'Drama',
  10751: 'Familia', 14: 'Fantasía', 36: 'Historia', 27: 'Terror', 10402: 'Música', 9648: 'Misterio',
  10749: 'Romance', 878: 'Ciencia ficción', 10770: 'Película de TV', 53: 'Suspense', 10752: 'Bélica', 37: 'Western',
}
const SERIE: Record<number, string[]> = {
  10759: ['Acción', 'Aventura'], 10762: ['Infantil'], 10763: ['Noticias'], 10764: ['Reality'],
  10765: ['Ciencia ficción', 'Fantasía'], 10766: ['Telenovela'], 10767: ['Talk show'], 10768: ['Bélica'],
}

export function nombresGeneros(ids: number[]): string[] {
  const res = ids.flatMap(id => SERIE[id] ?? (PELI[id] ? [PELI[id]] : []))
  return [...new Set(res)]
}

/** Para el editor de atajos: todos los que pueden tocar en un swipe. */
export const GENEROS = [
  'Comedia', 'Animación', 'Familia', 'Aventura', 'Romance', 'Fantasía', 'Drama', 'Suspense', 'Terror', 'Bélica',
  'Documental', 'Acción', 'Ciencia ficción', 'Crimen', 'Misterio', 'Historia', 'Música', 'Western', 'Infantil', 'Reality',
]

/** Para discover, que filtra por id. */
export function idsGenero(nombre: string, tipo: 'movie' | 'tv'): number[] {
  if (tipo === 'tv') {
    const combinado = Object.entries(SERIE).filter(([, n]) => n.includes(nombre)).map(([id]) => +id)
    if (combinado.length) return combinado
    if (['Romance', 'Terror', 'Suspense', 'Historia', 'Música'].includes(nombre)) return []
  }
  return Object.entries(PELI).filter(([, n]) => n === nombre).map(([id]) => +id)
}
