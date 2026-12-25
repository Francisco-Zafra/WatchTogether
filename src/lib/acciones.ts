import type { Destino, EstadoSerie, Heredero, Item, Titulo } from './tipos'
import { nube } from './nube'
import { intentar, leer, yo } from './almacen'
import { idDe } from './tmdb'
import { combinarHistorial, idPersonal, listaPersonal, rutaItem } from './lista'
import { alDiaDe, apartada, cambioAFuturo, cambioAHerederos, cambioEstadoSerie, cambioParaUno, cambioTemporada, cambioVerJuntos, cambioVista, cambioVistaPor, quienValora } from './series'

const todos = (i: Item) => i.personalDe ? [i.personalDe] : leer().usuarios.map(u => u.uid)
const cambiar = (i: Item, p: object) => intentar(nube.actualizar(rutaItem(i), p as Record<string, unknown>))

export function nuevoItem(t: Titulo, origen: Item['origen'], nota = '', destino: Destino = 'compartida', heredero: Heredero = 'indefinido'): Item {
  const ahora = Date.now()
  const id = idDe(t), personalDe = destino === 'personal' ? yo() : undefined
  return {
    ...t, personalDe, id: personalDe ? idPersonal(id) : id, estado: destino === 'futuro' || destino === 'herederos' ? destino : 'pendiente', ...(destino === 'herederos' ? { heredero } : {}), estadoSerie: t.tipo === 'tv' ? 'pendiente' : null, origen,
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
export function añadir(t: Titulo, nota: string, destino: Destino = 'compartida', heredero?: Heredero) {
  const i = nuevoItem(t, 'backlog', nota, destino, heredero)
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
      ...ficha, añadidaPor: uid, ...(apartada(actual) ? { estado: 'pendiente' } : {}),
      ...(anterior ? combinarHistorial(actual, alDiaDe({ ...anterior, id } as Item, uid, [uid])) : {}),
    }
  })
}

/** "Para ti": sale de la compartida y queda en la lista personal del otro. */
export function dejarselaA(i: Item, uid: string) {
  const cuenta = leer().usuarios.map(u => u.uid), id = idDe(i)
  return nube.dejar(rutaItem(i), `${listaPersonal(uid)}/${id}`, datos => {
    const actual = alDiaDe({ ...datos, id } as Item, uid, cuenta)
    return { ...datosItem(actual), añadidaPor: uid, añadidaEn: Date.now(), ...cambioParaUno(actual, uid) }
  })
}

export function escribirNota(i: Item, texto: string) {
  cambiar(i, { [`notas.${yo()}`]: texto.trim() ? { texto: texto.trim(), fecha: Date.now() } : undefined })
}

export function dejarPeliPendiente(i: Item) {
  const vistaPor = i.personalDe ? Object.fromEntries(Object.entries(i.vistaPor).filter(([uid]) => uid !== i.personalDe)) : {}
  cambiar(i, { estado: 'pendiente', vistaEn: null, ...(i.estado === 'vista' ? { vistaPor } : {}) })
}
export const estadoSerie = (i: Item, e: EstadoSerie) => cambiar(i, cambioEstadoSerie(i, e, todos(i)))

/** Devuelve true si con esto la serie queda vista entera y toca valorar. */
export function marcarTemporada(i: Item, n: number, vista: boolean, quien: string[]): boolean {
  const { cambio, completa } = cambioTemporada(i, n, vista, quien)
  cambiar(i, cambio)
  return completa
}
export const guardarVista = (i: Item, valoraciones: Record<string, number>, vistaEn: number) => cambiar(i, cambioVista(i, valoraciones, vistaEn, quienValora(i, todos(i))))

/** "Ya la he visto": una sugerencia va a la lista compartida a nombre de quien la vio; una ficha se queda en la suya. */
export function marcarVista(t: Titulo | Item, nota: number | null, temporadas: number[], quien = yo()) {
  const existente = 'id' in t, ficha = existente ? t : nuevoItem(t, 'sugerencia')
  const uid = yo(), usuarios = todos(ficha)
  return nube.editar(rutaItem(ficha), actual => {
    if (existente && !actual) return null
    if (!actual) return datosItem({ ...ficha, ...cambioVistaPor(ficha, quien, nota, temporadas, usuarios, true) })
    const i = alDiaDe({ ...actual, id: ficha.id, personalDe: ficha.personalDe } as Item, uid, usuarios)
    return cambioVistaPor(i, quien, nota, temporadas, usuarios, false)
  })
}
export const aFuturo = (i: Item) => cambiar(i, cambioAFuturo(i))
export const aHerederos = (i: Item, heredero: Heredero) => cambiar(i, cambioAHerederos(i, heredero))
export const verJuntos = (i: Item, añadidaPor?: string) => cambiar(i, cambioVerJuntos(i, añadidaPor))
export const cerrarAviso = (id: string) => intentar(nube.poner(`avisos/${yo()}/cerrados/${id}`, { cerradoEn: Date.now() }))
