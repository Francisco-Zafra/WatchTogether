import type { Creador, Persona, Proveedor, Tipo, Titulo } from './tipos'
import { nombresGeneros } from './generos'

/* La respuesta de TMDB es enorme y solo se usan unos campos: se tipa la salida, no la entrada. */
type Json = any

let token = ''
export const ponerToken = (t: string) => { token = t }
export const tokenListo = () => token !== ''

async function pedir(ruta: string, params: Record<string, string | number> = {}, señal?: AbortSignal): Promise<Json> {
  const u = new URL('https://api.themoviedb.org/3/' + ruta)
  u.searchParams.set('language', 'es-ES')
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, String(v))
  const r = await fetch(u, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' }, signal: señal })
  if (!r.ok) throw new Error(`TMDB ${r.status}`)
  return r.json()
}

export const imagen = (ruta: string | null, ancho: 'w92' | 'w185' | 'w342' | 'w500' | 'w780') =>
  ruta && (ruta.startsWith('/') ? `https://image.tmdb.org/t/p/${ancho}${ruta}` : ruta)

export const idDe = (t: { tipo: Tipo; tmdbId: number }) => `${t.tipo}_${t.tmdbId}`

/** Resultado de búsqueda: lo justo para pintarlo mientras llegan los detalles. */
export interface Resultado { id: string; tipo: Tipo; tmdbId: number; titulo: string; poster: string | null; fecha: string | null; nota: number; votos: number; generos: string[] }
const aResultado = (j: Json, tipo: Tipo): Resultado => ({
  id: `${tipo}_${j.id}`, tipo, tmdbId: j.id, titulo: j.title ?? j.name, poster: j.poster_path ?? null,
  fecha: j.release_date || j.first_air_date || null, nota: j.vote_average ?? 0, votos: j.vote_count ?? 0, generos: nombresGeneros(j.genre_ids ?? []),
})

export async function buscar(texto: string, señal?: AbortSignal): Promise<Resultado[]> {
  const j = await pedir('search/multi', { query: texto, include_adult: 'false', region: 'ES' }, señal)
  return j.results.filter((r: Json) => r.media_type === 'movie' || r.media_type === 'tv').map((r: Json) => aResultado(r, r.media_type))
}
export async function recomendaciones(tipo: Tipo, id: number): Promise<Resultado[]> {
  return (await pedir(`${tipo}/${id}/recommendations`)).results.map((r: Json) => aResultado(r, tipo))
}
export async function descubrir(tipo: Tipo, params: Record<string, string | number>): Promise<Resultado[]> {
  const j = await pedir(`discover/${tipo}`, { include_adult: 'false', sort_by: 'popularity.desc', 'vote_count.gte': 200, ...params })
  return j.results.map((r: Json) => aResultado(r, tipo))
}

export async function detalle(tipo: Tipo, id: number): Promise<Titulo> {
  const j = await pedir(`${tipo}/${id}`, {
    append_to_response: `credits,videos,keywords,watch/providers,${tipo === 'movie' ? 'release_dates' : 'content_ratings'}`,
    include_video_language: 'es,en',
  })
  if (!j.overview) j.overview = (await pedir(`${tipo}/${id}`, { language: 'en-US' })).overview ?? ''
  return aTitulo(j, tipo)
}

export function aTitulo(j: Json, tipo: Tipo): Titulo {
  const peli = tipo === 'movie'
  const creador = (p: Json): Creador => ({ nombre: p.name, foto: p.profile_path ?? null, mujer: p.gender === 1 })
  const dir = j.credits?.crew?.find((p: Json) => p.job === 'Director')
  const edad = peli
    ? j.release_dates?.results?.find((r: Json) => r.iso_3166_1 === 'ES')?.release_dates?.find((r: Json) => r.certification)?.certification
    : j.content_ratings?.results?.find((r: Json) => r.iso_3166_1 === 'ES')?.rating
  const prox = j.next_episode_to_air
  return {
    tipo, tmdbId: j.id, titulo: j.title ?? j.name, tituloOriginal: j.original_title ?? j.original_name ?? '', sinopsis: j.overview ?? '',
    poster: j.poster_path ?? null, fondo: j.backdrop_path ?? null, fecha: j.release_date || j.first_air_date || null,
    nota: Math.round((j.vote_average ?? 0) * 10) / 10,
    generos: nombresGeneros((j.genres ?? []).map((g: Json) => g.id)),
    keywords: (j.keywords?.keywords ?? j.keywords?.results ?? []).map((k: Json) => k.name).slice(0, 20),
    director: peli && dir ? creador(dir) : null,
    creadores: peli ? [] : (j.created_by ?? []).slice(0, 2).map(creador),
    reparto: (j.credits?.cast ?? []).slice(0, 12).map((p: Json): Persona => ({ nombre: p.name, personaje: p.character ?? '', foto: p.profile_path ?? null })),
    trailerKey: trailer(j.videos?.results ?? []),
    edad: edad || null,
    proveedores: proveedores(j['watch/providers']?.results?.ES),
    duracion: peli ? j.runtime || null : null,
    duracionEpisodio: peli ? null : j.episode_run_time?.[0] ?? j.last_episode_to_air?.runtime ?? null,
    // La temporada 0 son los especiales.
    temporadas: peli ? [] : (j.seasons ?? []).filter((s: Json) => s.season_number > 0).map((s: Json) => ({
      numero: s.season_number, episodios: s.episode_count ?? 0, fecha: s.air_date || null, año: s.air_date ? +s.air_date.slice(0, 4) : null,
    })),
    estadoTmdb: peli ? null : j.status ?? null,
    proximoEpisodio: !peli && prox?.air_date ? { temporada: prox.season_number, episodio: prox.episode_number, fecha: prox.air_date } : null,
    actualizadoEn: Date.now(),
  }
}

function trailer(v: Json[]): string | null {
  const yt = v.filter(x => x.site === 'YouTube' && (x.type === 'Trailer' || x.type === 'Teaser'))
  const puntos = (x: Json) => (x.type === 'Trailer' ? 4 : 0) + (x.iso_639_1 === 'es' ? 2 : 0) + (x.official ? 1 : 0)
  return yt.sort((a, b) => puntos(b) - puntos(a))[0]?.key ?? null
}

function proveedores(es: Json): Proveedor[] {
  if (!es) return []
  const res: Proveedor[] = [], ya = new Set<string>()
  const meter = (l: Json[] | undefined, tipo: Proveedor['tipo']) => l?.forEach(p => {
    if (!ya.has(p.provider_name)) { ya.add(p.provider_name); res.push({ nombre: p.provider_name, tipo }) }
  })
  meter(es.flatrate, 'suscripcion'); meter(es.free, 'suscripcion'); meter(es.ads, 'suscripcion'); meter(es.rent, 'alquiler'); meter(es.buy, 'compra')
  return res
}
