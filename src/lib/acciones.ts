import type { Destino, EstadoSerie, Item, Titulo } from './tipos'
import { nube } from './nube'
import { intentar, leer, yo } from './almacen'
import { idDe } from './tmdb'
import { combinarHistorial, idPersonal, listaPersonal, rutaItem } from './lista'
import { alDiaDe, cambioEstadoSerie, cambioTemporada, cambioVerJuntos, cambioVista, cambioVistaPor, quienValora } from './series'

const todos = (i: Item) => i.personalDe ? [i.personalDe] : leer().usuarios.map(u => u.uid)
const cambiar = (i: Item, p: object) => intentar(nube.actualizar(rutaItem(i), p as Record<string, unknown>))

export function nuevoItem(t: Titulo, origen: Item['origen'], nota = '', destino: Destino = 'compartida'): Item {
  const ahora = Date.now()
  const id = idDe(t), personalDe = destino === 'personal' ? yo() : undefined
  return {
    ...t, personalDe, id: personalDe ? idPersonal(id) : id, estado: 'pendiente', estadoSerie: t.tipo === 'tv' ? 'pendiente' : null, origen,
    añadidaPor: yo(), añadidaEn: ahora, notas: nota.trim() ? { [yo()]: { texto: nota.trim(), fecha: ahora } } : {},
    temporadasPor: {}, temporadasVistas: [], vistaPor: {}, vistaEn: null, valoraciones: {},
  }
}
function datosItem(i: Item) {
  const { id: _, personalDe: __, temporadasVistas: ___, ...datos } = i
  return datos
}
export function guardarItem(i: Item, rutaEnConflicto = i.personalDe ? `items/${idDe(i)}` : undefined) {
  return nube.editar(rutaItem(i), actual => actual ? null : datosItem(i), rutaEnConflicto)
}
export function añadir(t: Titulo, nota: string, destino: Destino = 'compartida') {
  const i = nuevoItem(t, 'backlog', nota, destino)
  return destino === 'personal' ? guardarItem(i) : guardarItem(i, `${listaPersonal(yo())}/${idDe(t)}`)
}
export const borrar = (i: Item) => intentar(nube.borrar(rutaItem(i)))
export function moverDeLista(i: Item) {
  const uid = yo(), cuenta = leer().usuarios.map(u => u.uid), id = idDe(i)
  if (i.personalDe) return nube.mover(rutaItem(i), `items/${id}`, (datos, anterior) => anterior ? null : datos)
  return nube.mover(rutaItem(i), `${listaPersonal(uid)}/${id}`, (datos, anterior) => {
    const actual = alDiaDe({ ...datos, id } as Item, uid, cuenta)
    const { id: _, temporadasVistas: __, ...ficha } = actual
    return {
      ...ficha, añadidaPor: uid,
      ...(anterior ? combinarHistorial(actual, alDiaDe({ ...anterior, id } as Item, uid, [uid])) : {}),
    }
  })
}

export function escribirNota(i: Item, texto: string) {
  cambiar(i, { [`notas.${yo()}`]: texto.trim() ? { texto: texto.trim(), fecha: Date.now() } : undefined })
}

export function estadoPeli(i: Item, estado: 'pendiente' | 'viendo') {
  const vistaPor = i.personalDe ? Object.fromEntries(Object.entries(i.vistaPor).filter(([uid]) => uid !== i.personalDe)) : {}
  cambiar(i, { estado, vistaEn: null, ...(i.estado === 'vista' ? { vistaPor } : {}) })
}
export const estadoSerie = (i: Item, e: EstadoSerie) => cambiar(i, cambioEstadoSerie(i, e, todos(i)))

/** Devuelve true si con esto la serie queda vista entera y toca valorar. */
export function marcarTemporada(i: Item, n: number, vista: boolean, quien: string[]): boolean {
  const { cambio, completa } = cambioTemporada(i, n, vista, quien)
  cambiar(i, cambio)
  return completa
}
export const guardarVista = (i: Item, valoraciones: Record<string, number>, vistaEn: number) => cambiar(i, cambioVista(i, valoraciones, vistaEn, quienValora(i, todos(i))))

/** En solitario, una sugerencia vista se guarda en el historial personal. */
export function marcarVista(t: Titulo | Item, nota: number | null, temporadas: number[], { quien = yo(), destino = 'compartida' }: { quien?: string; destino?: Destino } = {}) {
  const existente = 'id' in t, ficha = existente ? t : nuevoItem(t, 'sugerencia', '', destino)
  const uid = yo(), usuarios = todos(ficha)
  const compartida = !existente && ficha.personalDe ? `items/${idDe(t)}` : undefined
  return nube.editar(rutaItem(ficha), actual => {
    if (existente && !actual) return null
    if (!actual) return datosItem({ ...ficha, ...cambioVistaPor(ficha, quien, nota, temporadas, usuarios, true) })
    const i = alDiaDe({ ...actual, id: ficha.id, personalDe: ficha.personalDe } as Item, uid, usuarios)
    return cambioVistaPor(i, quien, nota, temporadas, usuarios, false)
  }, compartida)
}
export const verJuntos = (i: Item, añadidaPor?: string) => cambiar(i, cambioVerJuntos(i, añadidaPor))
export const cerrarAviso = (id: string) => intentar(nube.poner(`avisos/${yo()}/cerrados/${id}`, { cerradoEn: Date.now() }))
