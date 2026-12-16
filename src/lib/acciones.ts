import type { EstadoSerie, Item, Titulo } from './tipos'
import { nube } from './nube'
import { intentar, leer, yo } from './almacen'
import { idDe } from './tmdb'
import { cambioEstadoSerie, cambioTemporada, cambioVerJuntos, cambioVista, cambioVistaPor, quienValora } from './series'

const todos = () => leer().usuarios.map(u => u.uid)
const cambiar = (id: string, p: object) => intentar(nube.actualizar(`items/${id}`, p as Record<string, unknown>))

export function nuevoItem(t: Titulo, origen: Item['origen'], nota = ''): Item {
  const ahora = Date.now()
  return {
    ...t, id: idDe(t), estado: 'pendiente', estadoSerie: t.tipo === 'tv' ? 'pendiente' : null, origen,
    añadidaPor: yo(), añadidaEn: ahora, notas: nota.trim() ? { [yo()]: { texto: nota.trim(), fecha: ahora } } : {},
    temporadasPor: {}, temporadasVistas: [], vistaPor: {}, vistaEn: null, valoraciones: {},
  }
}
export function guardarItem({ id, temporadasVistas: _, ...datos }: Item) { intentar(nube.poner(`items/${id}`, datos)) }
export const añadir = (t: Titulo, nota: string) => guardarItem(nuevoItem(t, 'backlog', nota))
export const borrar = (id: string) => intentar(nube.borrar(`items/${id}`))

export function escribirNota(id: string, texto: string) {
  cambiar(id, { [`notas.${yo()}`]: texto.trim() ? { texto: texto.trim(), fecha: Date.now() } : undefined })
}

export const estadoPeli = (i: Item, estado: 'pendiente' | 'viendo') => cambiar(i.id, { estado, vistaEn: null, ...(i.estado === 'vista' ? { vistaPor: {} } : {}) })
export const estadoSerie = (i: Item, e: EstadoSerie) => cambiar(i.id, cambioEstadoSerie(i, e, todos()))

/** Devuelve true si con esto la serie queda vista entera y toca valorar. */
export function marcarTemporada(i: Item, n: number, vista: boolean, quien: string[]): boolean {
  const { cambio, completa } = cambioTemporada(i, n, vista, quien)
  cambiar(i.id, cambio)
  return completa
}
export const guardarVista = (i: Item, valoraciones: Record<string, number>, vistaEn: number) => cambiar(i.id, cambioVista(i, valoraciones, vistaEn, quienValora(i, todos())))

/** "Ya la he visto": vale para una sugerencia que aún no está en la lista y para lo que ya está. */
export function marcarVista(t: Titulo, nota: number | null, temporadas: number[], quien = yo()) {
  const i = leer().items?.find(x => x.id === idDe(t))
  if (i) cambiar(i.id, cambioVistaPor(i, quien, nota, temporadas, todos(), false))
  else { const n = nuevoItem(t, 'sugerencia'); guardarItem({ ...n, ...cambioVistaPor(n, quien, nota, temporadas, todos(), true) }) }
}
export const verJuntos = (i: Item, añadidaPor?: string) => cambiar(i.id, cambioVerJuntos(i, añadidaPor))
export const cerrarAviso = (id: string) => intentar(nube.poner(`avisos/${yo()}/cerrados/${id}`, { cerradoEn: Date.now() }))
