import type { Ajustes, Atajo, Estado, FiltrosAtajo, Item, Tipo, TipoSesion, Titulo } from './tipos'
import { apartada, avance, personasQueVieron, proximo, temporadaNueva, emitidas } from './series'
import { durChip, duracion, estrenado, unir } from './formato'

// ---------- Pantalla principal ----------
export type EstadoHoja = 'al_dia' | 'a_medias' | 'nueva' | 'terminada' | 'abandonada'
export type Temps = '1-2' | '3-5' | 'mas'
export interface Filtros { generos: string[]; durMax: number | null; notaMin: number | null; por: string | null; vistaSoloPor: string | null; estados: EstadoHoja[]; temps: Temps[] }
export const SIN_FILTROS: Filtros = { generos: [], durMax: null, notaMin: null, por: null, vistaSoloPor: null, estados: [], temps: [] }

export const DURACIONES = [105, 120, 150]
export const NOTAS = [6, 7, 7.5, 8]
export const ESTADOS_POR_PESTAÑA: Record<Estado, [EstadoHoja, string][]> = {
  pendiente: [],
  futuro: [],
  herederos: [],
  viendo: [['al_dia', 'Al día'], ['a_medias', 'A medias'], ['nueva', 'Nueva temporada']],
  vista: [['terminada', 'Terminada'], ['abandonada', 'Abandonada']],
}
const ESTADOS_HOJA = Object.values(ESTADOS_POR_PESTAÑA).flat()
export const TEMPS: [Temps, string][] = [['1-2', '1-2'], ['3-5', '3-5'], ['mas', 'Más']]

export function pasaFiltros(i: Item, f: Filtros): boolean {
  if (f.generos.length && !f.generos.some(g => i.generos.includes(g))) return false
  if (f.notaMin !== null && i.nota < f.notaMin) return false
  if (f.por && i.añadidaPor !== f.por) return false
  if (f.vistaSoloPor) {
    const vistas = personasQueVieron(i)
    if (i.estado !== 'vista' || i.estadoSerie === 'abandonada' || vistas.length !== 1 || vistas[0] !== f.vistaSoloPor) return false
  }
  if (i.tipo === 'movie') return f.durMax === null || (i.duracion !== null && i.duracion < f.durMax)
  if (f.estados.length) {
    const a = avance(i), n = temporadaNueva(i) !== null
    if (!f.estados.some(e => e === 'nueva' ? n : e === a || e === i.estadoSerie)) return false
  }
  const t = emitidas(i).length
  return !f.temps.length || f.temps.some(r => r === '1-2' ? t <= 2 : r === '3-5' ? t >= 3 && t <= 5 : t > 5)
}

/** Un chip por filtro activo, con la forma de quitarlo. */
export function chipsDe(f: Filtros, nombre: (uid: string) => string): { texto: string; quitar: Filtros }[] {
  return [
    ...f.generos.map(g => ({ texto: g, quitar: { ...f, generos: f.generos.filter(x => x !== g) } })),
    ...(f.durMax ? [{ texto: `< ${durChip(f.durMax)}`, quitar: { ...f, durMax: null } }] : []),
    ...f.estados.map(e => ({ texto: ESTADOS_HOJA.find(x => x[0] === e)![1], quitar: { ...f, estados: f.estados.filter(x => x !== e) } })),
    ...f.temps.map(t => ({ texto: `${t === 'mas' ? '+5' : t} temp.`, quitar: { ...f, temps: f.temps.filter(x => x !== t) } })),
    ...(f.notaMin ? [{ texto: `${f.notaMin}+`, quitar: { ...f, notaMin: null } }] : []),
    ...(f.por ? [{ texto: nombre(f.por), quitar: { ...f, por: null } }] : []),
    ...(f.vistaSoloPor ? [{ texto: `Solo ${nombre(f.vistaSoloPor)}`, quitar: { ...f, vistaSoloPor: null } }] : []),
  ]
}

export type Orden = 'Recientes' | 'Estreno' | 'Nota' | 'Duración' | 'A-Z'
export const ORDENES: Record<Tipo, Orden[]> = { movie: ['Recientes', 'Nota', 'Duración', 'A-Z'], tv: ['Recientes', 'Estreno', 'Nota', 'Duración', 'A-Z'] }
export function ordenar(items: Item[], o: Orden): Item[] {
  const dur = (i: Item) => (i.tipo === 'movie' ? i.duracion : i.duracionEpisodio) ?? 9999
  const reciente = (i: Item) => i.estado === 'vista' ? i.vistaEn ?? i.añadidaEn : i.añadidaEn
  // Estreno: primero las que tienen temporada nueva, luego por episodio más próximo.
  const estreno = (i: Item) => temporadaNueva(i) ? '0' : proximo(i)?.fecha ?? '9'
  return [...items].sort((a, b) =>
    o === 'Nota' ? b.nota - a.nota
    : o === 'Duración' ? dur(a) - dur(b)
    : o === 'A-Z' ? a.titulo.localeCompare(b.titulo, 'es')
    : o === 'Estreno' ? estreno(a).localeCompare(estreno(b)) || reciente(b) - reciente(a)
    : reciente(b) - reciente(a))
}

// ---------- Atajos del swipe ----------
export const SIN_ATAJO: FiltrosAtajo = { generosIn: [], generosOut: [], durMaxPeli: null, durMaxEpisodio: null, notaMin: null, estadosSerie: [] }
export const DUR_EPISODIO = [30, 45]
const base: FiltrosAtajo = { ...SIN_ATAJO, estadosSerie: ['sin_empezar', 'a_medias'] }
export const ATAJOS: Atajo[] = [
  { id: 'siempre', nombre: 'Lo de siempre', icono: 'mazo', porDefecto: true, filtros: { ...base, durMaxPeli: 150, notaMin: 6 } },
  { id: 'ligero', nombre: 'Ligero', icono: 'brillo', porDefecto: false, filtros: { ...base, generosIn: ['Comedia', 'Animación', 'Familia'], generosOut: ['Drama', 'Suspense', 'Terror', 'Bélica'] } },
  { id: 'joyitas', nombre: 'Joyitas', icono: 'estrella', porDefecto: false, filtros: { ...base, notaMin: 7.5 } },
]
export const AJUSTES: Ajustes = { sorpresas: 5, mismoOrden: true, efectosCine: true, atajos: ATAJOS }

/** Filtros que no dependen de si ya está en el backlog (valen también para sorpresas). */
export function pasaTitulo(t: Titulo, f: FiltrosAtajo): boolean {
  if (f.generosIn.length && !f.generosIn.some(g => t.generos.includes(g))) return false
  if (f.generosOut.some(g => t.generos.includes(g))) return false
  if (f.notaMin !== null && t.nota < f.notaMin) return false
  // Sin duración conocida no se puede prometer que sea corta.
  if (t.tipo === 'movie') return f.durMaxPeli === null || (t.duracion !== null && t.duracion < f.durMaxPeli)
  return f.durMaxEpisodio === null || (t.duracionEpisodio !== null && t.duracionEpisodio <= f.durMaxEpisodio)
}
/** Los atajos combinados se suman: la carta tiene que cumplirlos todos. */
export function pasaAtajos(i: Item, tipo: TipoSesion, filtros: FiltrosAtajo[]): boolean {
  if (i.personalDe) return false
  if (tipo !== 'ambos' && i.tipo !== tipo) return false
  if (i.estado === 'vista' || apartada(i) || !estrenado(i)) return false
  const a = i.tipo === 'tv' ? avance(i) : null
  return filtros.every(f => pasaTitulo(i, f) && (i.tipo === 'movie' || !f.estadosSerie.length || (a !== null && f.estadosSerie.includes(a))))
}

const enLista = (l: string[]) => l.map((g, n) => n ? g.toLowerCase() : g).join(', ')
export function resumen(a: Atajo): string {
  const f = a.filtros
  return unir(
    a.porDefecto && 'Las dos',
    f.generosIn.length > 0 && enLista(f.generosIn),
    f.durMaxPeli && (a.porDefecto ? `máx. ${duracion(f.durMaxPeli)}` : `Pelis < ${durChip(f.durMaxPeli)}`),
    f.durMaxEpisodio && `episodios ≤ ${f.durMaxEpisodio} min`,
    f.notaMin && `${a.porDefecto ? 'nota' : 'Nota'} ${f.notaMin}+`,
  ) || 'Las dos'
}
export function resumenCorto(a: Atajo): string {
  const f = a.filtros
  if (a.porDefecto) return 'Tus filtros'
  if (f.generosIn.length) return enLista(f.generosIn.slice(0, 2))
  if (f.durMaxPeli) return `< ${durChip(f.durMaxPeli)}`
  if (f.durMaxEpisodio) return `≤ ${f.durMaxEpisodio} min`
  if (f.notaMin) return `Nota ${f.notaMin}+`
  return 'Las dos'
}
