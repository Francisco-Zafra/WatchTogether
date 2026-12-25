import type { Ajustes, Destino, FiltrosAtajo, Item, Sesion, Tipo, TipoSesion, Titulo } from './tipos'
import { intentar, leer, yo } from './almacen'
import { nube } from './nube'
import { barajar, barajarPor, estrenado } from './formato'
import { pasaAtajos, pasaTitulo, SIN_ATAJO } from './filtros'
import { apartada, vistaSolo } from './series'
import { vistosPersonales } from './lista'
import { guardarItem, nuevoItem, verJuntos } from './acciones'
import { descubrir, detalle, idDe, recomendaciones, type Resultado } from './tmdb'
import { idsGenero } from './generos'

/** Tope del mazo en los swipes que combinan la lista y las sorpresas. */
export const MAX_CARTAS = 24
/** "Random": mazo solo de sorpresas. No es un atajo editable, así que va aparte. */
export const RANDOM = 'random', CARTAS_RANDOM = 25
const CADUCA = 3 * 3600_000
export const vigente = (s: Sesion) => Date.now() - s.creadaEn < CADUCA

const SEMILLAS = 12
type Candidata = Resultado & { parecidaA: string | null; veces: number }
/** Nota de TMDB, rebajada hacia 6,5 si la ha votado poca gente: un 10 con tres votos no es un 10. */
export const notaFiable = (r: { nota: number; votos: number }) => (r.nota * r.votos + 6.5 * 200) / (r.votos + 200)
/** Un 8,5 sale mucho más que un 6,5, y más aún si se parece a varios títulos vuestros. */
export const pesoCandidata = (r: { nota: number; votos: number; veces: number }) => Math.max(.5, notaFiable(r) - 5) ** 3 * r.veces
/** De lo vuestro manda lo que mejor habéis valorado. Lo que aún no tiene estrellas cuenta como un 3. */
function pesoSemilla(i: Item) {
  const v = Object.values(i.valoraciones)
  return (v.length ? v.reduce((a, b) => a + b) / v.length : 3) ** 2
}

export type Sorpresa = Titulo & { parecidaA: string | null }
export const sinParecida = ({ parecidaA: _, ...t }: Sorpresa): Titulo => t

export const filtrosDe = (a: Ajustes, ids: string[], extra: FiltrosAtajo | null) =>
  [...a.atajos.filter(x => ids.includes(x.id)).map(x => x.filtros), ...(extra ? [extra] : [])]
export const candidatas = (items: Item[], tipo: TipoSesion, f: FiltrosAtajo[]) => items.filter(i => pasaAtajos(i, tipo, f))

/** Progreso al cargar sugerencias por tandas: títulos probados y páginas consultadas. */
export interface Rastro { pagina: Record<Tipo, number>; fin: Record<Tipo, boolean>; probadas: Set<string> }
export const rastroNuevo = (): Rastro => ({ pagina: { movie: 1, tv: 1 }, fin: { movie: false, tv: false }, probadas: new Set() })

/** Parecidas a lo que ya tenéis; si no llega, populares que cumplan los filtros. `rastro` permite continuar la búsqueda. */
export async function buscarSorpresas(n: number, tipo: TipoSesion, f: FiltrosAtajo[], items: Item[], excluir: string[] = [], rastro?: Rastro): Promise<Sorpresa[]> {
  if (n <= 0) return []
  const tipos: Tipo[] = tipo === 'ambos' ? ['movie', 'tv'] : [tipo]
  const fuera = new Set([...items.map(idDe), ...excluir, ...(rastro?.probadas ?? [])]), bolsa = new Map<string, Candidata>()
  const meter = (l: Resultado[], parecidaA: string | null) => l.forEach(r => {
    // Criba rápida con lo que trae la lista; la duración se mira luego en el detalle.
    const ya = bolsa.get(r.id)
    if (ya) { ya.veces++; return }
    if (fuera.has(r.id) || !r.poster || !estrenado(r)) return
    if (f.some(x => (x.generosIn.length && !x.generosIn.some(g => r.generos.includes(g))) || x.generosOut.some(g => r.generos.includes(g)) || (x.notaMin !== null && r.nota < x.notaMin))) return
    bolsa.set(r.id, { ...r, parecidaA, veces: 1 })
  })
  // Lo de Herederos es para los niños: no dice nada de lo que os apetece a vosotros.
  const gustan = (i: Item) => i.estado !== 'herederos' && i.estadoSerie !== 'abandonada' && (i.estado !== 'vista' || Object.values(i.valoraciones).some(v => v >= 4))
  // A lo vuestro solo se le miran los géneros: pedir un 8+ no quita de referencia una peli con un 7 que os encantó.
  const generos = f.map(x => ({ ...SIN_ATAJO, generosIn: x.generosIn, generosOut: x.generosOut }))
  const semillas = barajarPor(items.filter(i => tipos.includes(i.tipo) && gustan(i) && generos.every(x => pasaTitulo(i, x))), pesoSemilla).slice(0, SEMILLAS)
  const listas = await Promise.allSettled(semillas.map(i => recomendaciones(i.tipo, i.tmdbId)))
  listas.forEach((l, k) => { if (l.status === 'fulfilled') meter(l.value, semillas[k].titulo) })
  let elegibles = barajarPor([...bolsa.values()], pesoCandidata)

  const catalogo = async (t: Tipo, desde: number) => {
    let hay = 0
    // De tres en tres páginas: con filtros estrechos puede que solo exista la primera.
    const r = await Promise.allSettled([0, 1, 2].map(async k => {
      const en = [...new Set(f.flatMap(x => x.generosIn).flatMap(g => idsGenero(g, t)))], sin = [...new Set(f.flatMap(x => x.generosOut).flatMap(g => idsGenero(g, t)))]
      const nota = Math.max(6, ...f.map(x => x.notaMin ?? 0)), durs = f.map(x => t === 'movie' ? x.durMaxPeli : x.durMaxEpisodio).filter(x => x !== null)
      const l = await descubrir(t, {
        'vote_average.gte': nota, page: desde + k,
        ...(en.length ? { with_genres: en.join('|') } : {}), ...(sin.length ? { without_genres: sin.join(',') } : {}), ...(durs.length ? { 'with_runtime.lte': Math.min(...durs) } : {}),
      })
      hay += l.length; meter(l, null)
    }))
    const mal = r.find(x => x.status === 'rejected')
    if (mal && rastro) throw mal.reason
    return hay
  }
  const ampliar = async () => {
    elegibles.forEach(r => fuera.add(r.id)); bolsa.clear()
    if (!rastro) await Promise.all(tipos.map(t => catalogo(t, 1)))
    else await Promise.all(tipos.filter(t => !rastro.fin[t]).map(async t => {
      const hay = await catalogo(t, rastro.pagina[t])
      rastro.pagina[t] += 3; rastro.fin[t] = hay === 0 || rastro.pagina[t] > 498
    }))
    elegibles = [...elegibles, ...barajarPor([...bolsa.values()], pesoCandidata)]
  }
  const quedan = () => !!rastro && tipos.some(t => !rastro.fin[t])
  if (!rastro) { if (elegibles.length < n * 3) await ampliar() }
  else while (elegibles.length < n * 2 && quedan()) await ampliar()

  const res: Sorpresa[] = []
  for (let k = 0; k < (rastro ? elegibles.length : Math.min(elegibles.length, 40)) && res.length < n; k += n) {
    const candidatas = elegibles.slice(k, k + n)
    const tanda = await Promise.allSettled(candidatas.map(async r => ({ ...await detalle(r.tipo, r.tmdbId), parecidaA: r.parecidaA })))
    if (rastro) {
      const mal = tanda.find(x => x.status === 'rejected')
      if (mal && !tanda.some(x => x.status === 'fulfilled')) throw mal.reason
    }
    for (const [j, t] of tanda.entries()) {
      rastro?.probadas.add(candidatas[j].id)
      if (t.status === 'fulfilled' && f.every(x => pasaTitulo(t.value, x))) res.push(t.value)
      if (res.length === n) break
    }
    // Con filtro de duración puede caer la tanda entera: se sigue buscando antes de decir que no queda nada.
    if (!res.length && k + n >= elegibles.length && quedan()) await ampliar()
  }
  return res
}

const indice = (l: Sorpresa[]) => Object.fromEntries(l.map(s => [idDe(s), s]))
function ordenes(n: number) {
  const { ajustes, usuarios } = leer()
  return ajustes.mismoOrden ? null : Object.fromEntries(usuarios.map(u => [u.uid, barajar([...Array(n).keys()])]))
}

export async function crearSesion(tipo: TipoSesion, atajos: string[], filtrosExtra: FiltrosAtajo | null): Promise<string | null> {
  const { ajustes, items, activas } = leer(), f = filtrosDe(ajustes, atajos, filtrosExtra)
  const compartidas = items?.filter(i => !i.personalDe) ?? []
  const random = atajos.includes(RANDOM)
  const sorpresas = await buscarSorpresas(random ? CARTAS_RANDOM : ajustes.sorpresas, tipo, f, compartidas, vistosPersonales(items ?? [])).catch(e => { if (random) throw e; return [] })
  const propias = random ? [] : barajar(candidatas(compartidas, tipo, f)).slice(0, MAX_CARTAS - sorpresas.length)
  const mazo = barajar([...propias.map(i => i.id), ...sorpresas.map(idDe)])
  if (!mazo.length) return null
  activas.forEach(s => intentar(nube.actualizar(`sesiones/${s.id}`, { estado: 'terminada' })))
  const id = crypto.randomUUID(), ahora = Date.now()
  const s: Omit<Sesion, 'id'> = {
    creadaPor: yo(), creadaEn: ahora, estado: 'esperando', tipo, atajos, filtrosExtra, mazo, sorpresas: indice(sorpresas), ordenPorUsuario: ordenes(mazo.length),
    participantes: { [yo()]: { listo: true, unidoEn: ahora } }, ronda: 1, jugadas: [], elecciones: {}, prisa: {}, matches: [], elegida: null,
  }
  await nube.poner(`sesiones/${id}`, s)
  return id
}

const cambiar = (id: string, d: Record<string, unknown>) => intentar(nube.actualizar(`sesiones/${id}`, d))
export const unirse = (id: string) => cambiar(id, { [`participantes.${yo()}`]: { listo: true, unidoEn: Date.now() } })
export const pasarA = (id: string, estado: Sesion['estado']) => cambiar(id, { estado })
/** Mete una sorpresa en Pendientes, a nombre de quien la guarda. */
export function guardarSorpresa(s: Sesion, carta: string) {
  const sorpresa = s.sorpresas[carta]
  if (sorpresa) intentar(aPendientes(sorpresa))
}
/** Si el otro ya la tiene en Vistas solo a su nombre, vuelve a Pendientes para verla juntos. */
export async function aPendientes(s: Sorpresa, destino: Destino = 'compartida') {
  const titulo = sinParecida(s)
  if (destino === 'personal') return guardarItem(nuevoItem(titulo, 'sugerencia', '', destino))
  const i = leer().items?.find(x => x.id === idDe(titulo))
  if (!i) return guardarItem(nuevoItem(titulo, 'sugerencia'))
  if (!porRecuperar(i)) return false
  verJuntos(i, yo())
  return true
}
export const porRecuperar = (i: Item) => i.estado !== 'pendiente' && !apartada(i) && vistaSolo(i) !== null && vistaSolo(i) !== yo()

// ---------- En solitario ----------
/** Lo descartado a solas es de cada uno. Va bajo `avisos/{uid}`, la zona privada de las reglas. */
const DESCARTES = () => `avisos/${yo()}/swipe/descartes`
export const descartar = (id: string) => intentar(nube.mezclar(DESCARTES(), { [id]: Date.now() }))
export const misDescartes = () => new Promise<string[]>((si, no) => {
  const fin = nube.doc(DESCARTES(), (d, deCache) => { if (d || !deCache) { setTimeout(() => fin()); si(Object.keys(d ?? {})) } }, c => no(new Error(c)))
})
export const votar = (id: string, carta: string, si: boolean) => intentar(nube.mezclar(`sesiones/${id}/votos/${yo()}`, { [carta]: si }))
export const meterPrisa = (id: string) => cambiar(id, { [`prisa.${yo()}`]: Date.now() })
export const preferir = (id: string, carta: string) => cambiar(id, { [`elecciones.${yo()}`]: carta })

/** Cierra la sesión para los dos. */
export function elegir(s: Sesion, carta: string, matches: string[]) {
  guardarSorpresa(s, carta)
  cambiar(s.id, { estado: 'terminada', elegida: carta, matches })
}

export async function otraRonda(s: Sesion): Promise<boolean> {
  if (s.atajos.includes(RANDOM)) return false
  const { ajustes, items } = leer(), jugadas = [...s.jugadas, ...s.mazo]
  const nuevas = await buscarSorpresas(10, s.tipo, filtrosDe(ajustes, s.atajos, s.filtrosExtra), items?.filter(i => !i.personalDe) ?? [], [...jugadas, ...vistosPersonales(items ?? [])])
  if (!nuevas.length) return false
  await nube.actualizar(`sesiones/${s.id}`, {
    mazo: nuevas.map(idDe), sorpresas: { ...s.sorpresas, ...indice(nuevas) }, ordenPorUsuario: ordenes(nuevas.length), jugadas, ronda: s.ronda + 1, elecciones: {},
  })
  return true
}
