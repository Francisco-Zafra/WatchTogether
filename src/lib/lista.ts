import type { Item } from './tipos'
import { idDe } from './tmdb'

export const listaPersonal = (uid: string) => `usuarios/${uid}/items`
export const idPersonal = (id: string) => `mio_${id}`
export const rutaItem = (i: Item) => `${i.personalDe ? listaPersonal(i.personalDe) : 'items'}/${idDe(i)}`

/** Si un título está en las dos listas sale la ficha compartida, con lo que tú ya habías apuntado en la tuya. */
export function cartelera(compartidos: Item[], personales: Item[]): Item[] {
  const compartidosPorId = new Set(compartidos.map(idDe)), personalesPorId = new Map(personales.map(i => [idDe(i), i]))
  return [...compartidos.map(i => conLoTuyo(i, personalesPorId.get(idDe(i)))), ...personales.filter(i => !compartidosPorId.has(idDe(i)))]
}
/** Solo rellena si en la compartida aún no hay nada tuyo: lo que cambies allí manda. */
function conLoTuyo(i: Item, mia?: Item): Item {
  const uid = mia?.personalDe
  if (!mia || !uid || i.vistaPor[uid] || i.temporadasPor[uid] || i.valoraciones[uid]) return i
  const poner = <T,>(a: Record<string, T>, v: T | undefined) => v === undefined ? a : { ...a, [uid]: v }
  return {
    ...i, temporadasVistas: mia.temporadasVistas, temporadasPor: poner(i.temporadasPor, mia.temporadasPor[uid]),
    vistaPor: poner(i.vistaPor, mia.vistaPor[uid]), valoraciones: poner(i.valoraciones, mia.valoraciones[uid]),
  }
}
/** Lo que ya has visto por tu cuenta: no se sugiere en pareja. */
export const vistosPersonales = (items: Item[]) =>
  items.filter(i => i.personalDe && (i.vistaPor[i.personalDe] || i.temporadasPor[i.personalDe]?.length)).map(idDe)

/** Recupera el historial de una ficha personal anterior al mover la compartida a esa lista. */
export function combinarHistorial(actual: Item, anterior: Item): Partial<Item> {
  const notas = { ...anterior.notas }
  for (const [uid, nota] of Object.entries(actual.notas)) {
    if (!notas[uid] || notas[uid].fecha <= nota.fecha) notas[uid] = nota
  }
  const temporadasPor = { ...anterior.temporadasPor }
  for (const [uid, temporadas] of Object.entries(actual.temporadasPor)) {
    temporadasPor[uid] = [...new Set([...(temporadasPor[uid] ?? []), ...temporadas])].sort((a, b) => a - b)
  }
  return { notas, temporadasPor, vistaPor: { ...anterior.vistaPor, ...actual.vistaPor }, valoraciones: { ...anterior.valoraciones, ...actual.valoraciones } }
}
