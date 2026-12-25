import type { Estado, EstadoSerie, EstadoSerieFiltro, Heredero, Item, Titulo } from './tipos'
import { aFecha, diaCorto, diaLargo, diasHasta, diaSemana } from './formato'

/** Temporadas ya estrenadas, en orden. */
export const emitidas = (t: Titulo) =>
  t.temporadas.filter(x => x.fecha !== null && diasHasta(x.fecha) <= 0).sort((a, b) => a.numero - b.numero)

export const vistasEmitidas = (i: Item) => emitidas(i).filter(t => i.temporadasVistas.includes(t.numero)).length
export const siguienteTemporada = (i: Item) => emitidas(i).find(t => !i.temporadasVistas.includes(t.numero))?.numero ?? null

/** Quien ha empezado la serie. El estado común sale solo de ellos: si la ve uno, el otro no la frena. */
export const participantes = (i: Item) => {
  const e = emitidas(i), usuarios = i.personalDe ? [i.personalDe] : Object.keys(i.temporadasPor)
  return usuarios.filter(u => e.some(t => i.temporadasPor[u]?.includes(t.numero)))
}
const enteraPor = (i: Item, por: Record<string, number[]>, u: string) => { const e = emitidas(i); return e.length > 0 && e.every(t => por[u]?.includes(t.numero)) }
/** La primera que le falta a alguno: por ahí se sigue cuando la veis juntos. */
export const siguienteJuntos = (i: Item) => { const p = participantes(i); return emitidas(i).find(t => p.some(u => !i.temporadasPor[u].includes(t.numero)))?.numero ?? null }
/** Uno la ha visto entera y el otro nada: se puede volver a poner en Pendientes para verla juntos. */
export function vistaSolo(i: Item): string | null {
  const p = i.tipo === 'movie' ? personasQueVieron(i) : participantes(i)
  return p.length === 1 && (i.tipo === 'movie' || enteraPor(i, i.temporadasPor, p[0])) ? p[0] : null
}
export const personasQueVieron = (i: Item) => Object.keys(i.vistaPor).filter(uid => i.vistaPor[uid] && (!i.personalDe || uid === i.personalDe))
/** De quién son las estrellas al valorar. */
export function quienValora(i: Item, todos: string[]): string[] {
  if (i.personalDe) return [i.personalDe]
  const p = i.estado === 'vista' && i.estadoSerie !== 'abandonada' ? Object.keys(i.vistaPor) : i.tipo === 'tv' ? participantes(i) : []
  return p.length ? p : todos
}
/** Rellena lo que no tienen los títulos guardados antes de separar lo de cada uno: entonces todo era de los dos. */
export function alDiaDe(d: Item, yo: string, todos: string[]): Item {
  const para = <T,>(v: T) => Object.fromEntries(todos.map(u => [u, v]))
  const temporadasPor = d.temporadasPor ?? (d.temporadasVistas?.length ? para(d.temporadasVistas) : {})
  const vistaPor = d.vistaPor ?? (d.estado === 'vista' && d.estadoSerie !== 'abandonada' && d.vistaEn ? para(d.vistaEn) : {})
  const estado = d.tipo === 'movie' && d.estado === 'viendo' ? 'pendiente' : d.estado
  return { ...d, estado, temporadasPor, vistaPor, temporadasVistas: temporadasPor[yo] ?? [] }
}

const acabada = (t: Titulo) => t.estadoTmdb === 'Ended' || t.estadoTmdb === 'Canceled'

/** La última temporada es "nueva" si habíais visto todas las anteriores y salió hace poco. */
export function temporadaNueva(i: Item): number | null {
  if (i.tipo !== 'tv' || i.estado !== 'viendo') return null
  const e = emitidas(i), ultima = e.at(-1)
  if (!ultima || e.length < 2 || i.temporadasVistas.includes(ultima.numero)) return null
  if (!e.slice(0, -1).every(t => i.temporadasVistas.includes(t.numero))) return null
  return diasHasta(ultima.fecha!) >= -180 ? ultima.numero : null
}

/** Guardada fuera de Pendientes: ni entra en el swipe ni se recupera desde él. */
export const apartada = (i: Item) => i.estado === 'futuro' || i.estado === 'herederos'
export const HEREDEROS: [Heredero, string][] = [['niño', 'Niño'], ['adolescente', 'Adolescente'], ['indefinido', 'Indef.']]
export const herederoDe = (i: Item): Heredero => i.heredero ?? 'indefinido'
export const nombreHeredero = (i: Item) => HEREDEROS.find(([v]) => v === herederoDe(i))![1]

export const pestañaDe = (e: EstadoSerie): Estado =>
  e === 'pendiente' ? 'pendiente' : e === 'terminada' || e === 'abandonada' ? 'vista' : 'viendo'

/** Estado que le toca a una serie al cambiar sus temporadas vistas. Terminada solo se alcanza valorando. */
export function estadoPorTemporadas(i: Item, por: Record<string, number[]>): { estadoSerie: EstadoSerie; completa: boolean } {
  if (i.estadoSerie === 'abandonada') return { estadoSerie: 'abandonada', completa: false }
  const p = participantes({ ...i, temporadasPor: por })
  if (p.length && p.every(u => enteraPor(i, por, u))) return { estadoSerie: 'al_dia', completa: acabada(i) }
  return { estadoSerie: p.length || i.estadoSerie !== 'pendiente' ? 'viendo' : 'pendiente', completa: false }
}

const sumar = (i: Item, quien: string[], n: number[]) =>
  ({ ...i.temporadasPor, ...Object.fromEntries(quien.map(u => [u, [...new Set([...(i.temporadasPor[u] ?? []), ...n])].sort((a, b) => a - b)])) })
const todasDe = (i: Item) => emitidas(i).map(t => t.numero)

export function cambioTemporada(i: Item, n: number, vista: boolean, quien: string[]): { cambio: Partial<Item>; completa: boolean } {
  const temporadasPor = vista ? sumar(i, quien, [n]) : { ...i.temporadasPor, ...Object.fromEntries(quien.map(u => [u, (i.temporadasPor[u] ?? []).filter(x => x !== n)])) }
  const { estadoSerie, completa } = estadoPorTemporadas(i, temporadasPor)
  return { completa, cambio: {
    temporadasPor, estadoSerie, estado: pestañaDe(estadoSerie),
    vistaPor: Object.fromEntries(Object.entries(i.vistaPor).filter(([u]) => (i.personalDe && u !== i.personalDe) || enteraPor(i, temporadasPor, u))),
    ...(estadoSerie === 'abandonada' ? {} : { vistaEn: null }),
  } }
}

/** Terminada o vista, con sus estrellas. La fecha no pisa la de quien ya la había visto por su cuenta, salvo que la estés corrigiendo. */
export function cambioVista(i: Item, valoraciones: Record<string, number>, fecha: number, quien: string[]): Partial<Item> {
  const corrige = i.estado === 'vista'
  return {
    estado: 'vista', valoraciones, vistaEn: fecha, vistaPor: { ...i.vistaPor, ...Object.fromEntries(quien.map(u => [u, corrige ? fecha : i.vistaPor[u] ?? fecha])) },
    ...(i.tipo === 'tv' ? { estadoSerie: 'terminada', temporadasPor: sumar(i, quien, todasDe(i)) } : {}),
  }
}

/** Uno la ha visto por su cuenta. Si ya estaba en Pendientes sigue ahí: el otro aún la quiere ver. */
export function cambioVistaPor(i: Item, uid: string, nota: number | null, temporadas: number[], todos: string[], nueva: boolean): Partial<Item> {
  const ahora = Date.now(), { [uid]: _, ...otras } = i.valoraciones, valoraciones = nota ? { ...otras, [uid]: nota } : otras
  if (i.tipo === 'movie') {
    const vistaPor = { ...i.vistaPor, [uid]: i.vistaPor[uid] ?? ahora }, vista = nueva || i.estado === 'vista' || todos.every(u => vistaPor[u])
    return { valoraciones, vistaPor, ...(vista ? { estado: 'vista', vistaEn: i.vistaEn ?? ahora } : {}) }
  }
  const temporadasPor = { ...i.temporadasPor, [uid]: temporadas }, { estadoSerie, completa } = estadoPorTemporadas(i, temporadasPor)
  const vistaPor = { ...i.vistaPor }
  if (completa) participantes({ ...i, temporadasPor }).forEach(u => { vistaPor[u] ??= ahora })
  if (!nueva && (i.estado === 'pendiente' || apartada(i)) && !todos.every(u => temporadasPor[u]?.length)) return { valoraciones, temporadasPor, vistaPor }
  return { valoraciones, temporadasPor, vistaPor, ...(completa ? { estadoSerie: 'terminada', estado: 'vista', vistaEn: ahora } : { estadoSerie, estado: pestañaDe(estadoSerie) }) }
}
/** Vuelve a Pendientes sin olvidar quién la ha visto. Desde el swipe cuenta como una nueva adición. */
export const cambioVerJuntos = (i: Item, añadidaPor?: string): Partial<Item> => ({
  estado: 'pendiente', vistaEn: null,
  ...(i.tipo === 'tv' ? { estadoSerie: 'pendiente' as const } : {}),
  ...(añadidaPor ? { añadidaPor, añadidaEn: Date.now() } : {}),
})

/** Al dejar un título a uno solo, su estado sale de lo que haya visto esa persona. */
export function cambioParaUno(i: Item, uid: string): Partial<Item> {
  if (i.estado === 'pendiente') return {}
  if (apartada(i)) return { estado: 'pendiente' }
  const vistaEn = i.vistaPor[uid] ?? null
  if (i.tipo === 'movie') return { estado: vistaEn ? 'vista' : 'pendiente', vistaEn }
  if (i.estadoSerie === 'terminada' && vistaEn) return { vistaEn }
  const { estadoSerie } = estadoPorTemporadas({ ...i, personalDe: uid, estadoSerie: 'pendiente' }, i.temporadasPor)
  return { estadoSerie, estado: pestañaDe(estadoSerie), vistaEn: null }
}

export const cambioAFuturo = (i: Item): Partial<Item> => ({ ...cambioVerJuntos(i), estado: 'futuro' })
export const cambioAHerederos = (i: Item, heredero: Heredero): Partial<Item> => ({ ...cambioVerJuntos(i), estado: 'herederos', heredero })

export function cambioEstadoSerie(i: Item, e: EstadoSerie, todos: string[]): Partial<Item> {
  const completa = e === 'al_dia' || e === 'terminada'
  return {
    estadoSerie: e, estado: pestañaDe(e),
    ...(completa ? { temporadasPor: sumar(i, participantes(i).length ? participantes(i) : todos, todasDe(i)) } : {}),
    vistaEn: e === 'abandonada' ? Date.now() : e === 'terminada' ? i.vistaEn : null,
  }
}

export const NOMBRE_ESTADO: Record<EstadoSerie, string> = {
  pendiente: 'Pendiente', viendo: 'Viendo', al_dia: 'Al día', terminada: 'Terminada', abandonada: 'Abandonada',
}
export const dejadaEn = (i: Item) => Math.max(1, ...Object.values(i.temporadasPor).flat())

/** El mismo lenguaje que usan los filtros: sin empezar, a medias o al día. */
export function avance(i: Item): EstadoSerieFiltro | null {
  if (i.estadoSerie === 'pendiente') return 'sin_empezar'
  if (i.estadoSerie === 'viendo') return 'a_medias'
  return i.estadoSerie === 'al_dia' ? 'al_dia' : null
}

export const codigoEpisodio = (t: number, e: number) => `T${t}E${String(e).padStart(2, '0')}`
export function proximo(t: Titulo) {
  const p = t.proximoEpisodio
  if (!p || diasHasta(p.fecha) < 0) return null
  return { ...p, corto: `${codigoEpisodio(p.temporada, p.episodio)} · ${diaCorto(aFecha(p.fecha))}` }
}

export interface Aviso { id: string; item: Item; arriba: string; texto: string }
/** La semana previa al estreno de una temporada y cuando sale. */
export function avisosDe(items: Item[], cerrados: Set<string>): Aviso[] {
  const res: Aviso[] = []
  for (const i of items) {
    if (i.tipo !== 'tv' || i.estado !== 'viendo') continue
    const n = temporadaNueva(i)
    if (n && diasHasta(emitidas(i).at(-1)!.fecha!) >= -30)
      res.push({ id: `${i.id}_T${n}_sale`, item: i, arriba: 'Ya está aquí', texto: `¡Ha salido la T${n} de ${i.titulo}!` })
    const p = proximo(i)
    if (p && p.episodio === 1 && diasHasta(p.fecha) >= 1 && diasHasta(p.fecha) <= 7) {
      const d = aFecha(p.fecha)
      res.push({ id: `${i.id}_T${p.temporada}_previo`, item: i, arriba: `Estreno el ${diaSemana(d)}`, texto: `${i.titulo} T${p.temporada} llega el ${diaLargo(d)}` })
    }
  }
  return res.filter(a => !cerrados.has(a.id))
}
