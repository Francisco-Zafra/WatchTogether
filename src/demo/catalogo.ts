/* Catálogo inventado con la forma de las respuestas de TMDB. Solo entra en `npm run demo`. */
type Json = any
const G: Record<string, number> = { Drama: 18, Suspense: 53, 'Ciencia ficción': 878, Comedia: 35, Misterio: 9648, Crimen: 80, Aventura: 12, Animación: 16, Terror: 27, Romance: 10749, Documental: 99, SciFi: 10765 }
const dia = (n: number) => new Date(Date.now() + n * 86400_000).toISOString().slice(0, 10)

function cartel(titulo: string, fondo: string, tinta: string) {
  const [a, b = a] = fondo.split(',')
  const lineas = titulo.split(' ').reduce<string[]>((l, p) => { const u = l.at(-1); if (u && (u + ' ' + p).length < 11) l[l.length - 1] = u + ' ' + p; else l.push(p); return l }, [])
  return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="200" height="300" fill="url(#g)"/><circle cx="100" cy="105" r="44" fill="${tinta}" opacity=".5"/><g font-family="Arial" font-weight="700" font-size="25" fill="${tinta}" text-anchor="middle">${lineas.map((x, i) => `<text x="100" y="${205 + i * 28}">${x}</text>`).join('')}</g></svg>`)
}

let n = 100
const CAT = new Map<string, Json>()
interface Extra { temps?: number[]; prox?: [number, number, number]; fin?: boolean; min?: number; sinopsis?: string; ultima?: number }
function t(tipo: 'movie' | 'tv', titulo: string, año: number, nota: number, generos: string, min: number, fondo: string, tinta: string, x: Extra = {}) {
  const id = n++, peli = tipo === 'movie', ids = generos.split(',').map(g => G[g]), fecha = `${año}-03-14`
  const gente = ['Marta Ruiz', 'Iván Soler', 'Carmen Otero', 'Luis Prado', 'Nora Vidal']
  CAT.set(`${tipo}_${id}`, {
    id, media_type: tipo, [peli ? 'title' : 'name']: titulo, [peli ? 'original_title' : 'original_name']: titulo,
    [peli ? 'release_date' : 'first_air_date']: fecha, poster_path: cartel(titulo, fondo, tinta), backdrop_path: null, vote_average: nota, genre_ids: ids, genres: ids.map(i => ({ id: i })),
    overview: x.sinopsis ?? 'Nada es lo que parece en una historia que empieza con una llamada a deshora y termina muy lejos de casa.',
    runtime: peli ? min : undefined, episode_run_time: peli ? undefined : [min], status: peli ? 'Released' : x.fin ? 'Ended' : 'Returning Series',
    seasons: x.temps?.map((e, i, l) => ({ season_number: i + 1, episode_count: e, air_date: i === l.length - 1 && x.ultima !== undefined ? dia(x.ultima) : `${año + i}-03-14` })),
    next_episode_to_air: x.prox && { season_number: x.prox[0], episode_number: x.prox[1], air_date: dia(x.prox[2]) },
    credits: { crew: [{ name: 'Inés Arteaga', job: 'Director', gender: 1 }], cast: gente.map((name, i) => ({ name, character: ['Lucía', 'Andrés', 'Teresa', 'El alcalde', 'Vera'][i] })) },
    created_by: [{ name: 'Inés Arteaga', gender: 1 }], videos: { results: [{ key: 'demo', site: 'YouTube', type: 'Trailer', iso_639_1: 'es' }] },
    'watch/providers': { results: { ES: { flatrate: [{ provider_name: 'Netflix' }], rent: [{ provider_name: 'Movistar Plus+' }] } } },
    release_dates: { results: [{ iso_3166_1: 'ES', release_dates: [{ certification: '16' }] }] }, content_ratings: { results: [{ iso_3166_1: 'ES', rating: '16' }] },
  })
  return `${tipo}_${id}`
}
const BAHIA = 'Un farero jubilado vuelve al pueblo donde desapareció su hermano hace treinta años. Cada marea baja deja a la vista algo que alguien preferiría no recordar, y el pueblo entero parece saber más de lo que cuenta.'
export const ID = {
  bahia: t('movie', 'La Última Bahía', 2019, 7.6, 'Drama,Misterio', 128, '#f3b36c,#b84a35', '#fff1dc', { sinopsis: BAHIA }),
  neon: t('movie', 'Neón Sur', 2023, 7.1, 'Suspense', 112, '#1a0b2e,#3b1140', '#ff6ec7'),
  orbita: t('movie', 'Órbita Lenta', 2024, 8, 'Ciencia ficción', 141, '#30366a,#0a0a16', '#dfe3ff'),
  lisboa: t('movie', 'El Panadero de Lisboa', 2017, 6.9, 'Comedia', 96, '#f1dcc0,#e6c69a', '#7a3b1c'),
  verano: t('movie', 'Verano en Marte', 2021, 7.3, 'Comedia,Aventura', 104, '#ef7a3d,#7c2a1a', '#ffe9cf'),
  valdes: t('tv', 'Casa Valdés', 2018, 8.4, 'Drama,Misterio', 50, '#3d2618,#120a06', '#f0c988', { temps: [8, 8, 10, 8, 8], prox: [5, 2, 10], ultima: -1 }),
  frontera: t('tv', 'Frontera Norte', 2020, 8.1, 'Drama,Crimen', 45, '#b9c6be,#5b6a61', '#15201a', { temps: [8, 8], prox: [3, 1, 88] }),
  brillantes: t('tv', 'Los Brillantes', 2019, 7.7, 'Comedia', 28, '#0f3a2e,#08211a', '#f2d377', { temps: [10, 10, 10, 10] }),
  archivo: t('tv', 'Archivo 9', 2022, 7.3, 'Crimen,SciFi', 52, '#d9d2c3,#b6ac98', '#8f1d1d', { temps: [6, 6] }),
  marea: t('tv', 'Marea Alta', 2022, 7.8, 'Drama', 48, '#2a5370,#0b1824', '#cfe6f2', { temps: [8, 8] }),
  bosque: t('tv', 'Bosque Adentro', 2016, 7, 'Misterio', 42, '#203324,#0b130d', '#b9d6a8', { temps: [8, 8, 6], fin: true }),
  final: t('tv', 'Punto Final', 2015, 8.6, 'Crimen', 55, '#701c1c,#1c0606', '#ffd9b0', { temps: [7, 13, 13], fin: true }),
  postales: t('movie', 'Postales de Invierno', 2020, 7.4, 'Romance', 101, '#b7cfe0,#5c7f9c', '#14293a'),
}
const COLORES = [['#5b2a86,#180a2b', '#f5d76e'], ['#14505c,#07202a', '#ffb26b'], ['#8a2d3b,#2a0a12', '#ffe3c2'], ['#e3c26b,#a2702a', '#2c1606'], ['#233b7a,#0a1230', '#ff8f8f'], ['#3c6b3f,#10240f', '#f6efc2']]
const MAS = ['Doce Campanadas', 'El Eco de Ana', 'Motel Saturno', 'Tres Noches en Oporto', 'La Casa Torcida', 'Aguas Negras', 'Plan de Domingo', 'Los Nadadores', 'Cielo de Cobre', 'El Último Tren a Soria', 'Cuaderno Rojo', 'Perro Verde', 'La Hora Azul', 'Mil Grullas', 'Ruido Blanco Roto', 'El Inquilino del Quinto', 'Sal y Limón', 'Línea Cero', 'La Quiniela', 'Nieve en Julio', 'El Club de los Viernes', 'Polvo de Estrellas Viejas', 'Un Tal Benítez', 'La Siesta', 'Faro Rojo', 'Abril sin Ti']
const GENEROS = ['Comedia', 'Drama', 'Suspense', 'Aventura', 'Crimen', 'Animación', 'Terror', 'Romance']
MAS.push(...MAS.map(x => x + ' II'))
export const OTRAS = MAS.map((x, i) => i % 3 === 2
  ? t('tv', x, 2012 + i % 12, 6.5 + i % 5 * .4, GENEROS[i % 8], 30 + i, COLORES[i % 6][0], COLORES[i % 6][1], { temps: [8, 8, 8].slice(0, 1 + i % 3) })
  : t('movie', x, 2005 + i % 20, 6.2 + i % 7 * .4, GENEROS[i % 8], 88 + i * 3, COLORES[i % 6][0], COLORES[i % 6][1]))

export const ficha = (id: string): Json => CAT.get(id)

/** Responde como api.themoviedb.org. */
export function responder(url: URL): Json {
  const r = url.pathname.replace('/3/', '').split('/'), q = url.searchParams
  const lista = (l: Json[]) => ({ results: l })
  if (r[0] === 'search') {
    const limpia = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, ''), b = limpia(q.get('query') ?? '')
    return lista([...CAT.values()].filter(x => limpia(x.title ?? x.name).includes(b)))
  }
  if (r[0] === 'discover') return lista([...CAT.values()].filter(x => x.media_type === r[1] && x.vote_average >= +(q.get('vote_average.gte') ?? 0)))
  if (r[2] === 'recommendations') return lista(OTRAS.slice(12).map(ficha).filter(x => x.media_type === r[0]))
  return CAT.get(`${r[0]}_${r[1]}`)
}
