import type { Item } from './tipos'
import { idDe } from './tmdb'

export const listaPersonal = (uid: string) => `usuarios/${uid}/items`
export const idPersonal = (id: string) => `mio_${id}`
export const rutaItem = (i: Item) => `${i.personalDe ? listaPersonal(i.personalDe) : 'items'}/${idDe(i)}`

/** Si un título está en la lista compartida, esa es la ficha que aparece en cartelera. */
export function cartelera(compartidos: Item[], personales: Item[]): Item[] {
  const compartidosPorId = new Set(compartidos.map(idDe))
  return [...compartidos, ...personales.filter(i => !compartidosPorId.has(idDe(i)))]
}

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
