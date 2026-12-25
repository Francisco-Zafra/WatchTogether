import { useEffect, useRef, useSyncExternalStore } from 'react'
import type { FiltrosAtajo, TipoSesion, Titulo } from './tipos'

/** Pantallas por encima de la principal. El botón "atrás" de Android cierra la de arriba. */
export type Pantalla =
  | { p: 'anadir' } | { p: 'ficha'; id: string; suelto?: Titulo } | { p: 'valorar'; id: string }
  | { p: 'ajustes' } | { p: 'perfil' } | { p: 'atajos' } | { p: 'atajo'; id: string }
  | { p: 'swipe' } | { p: 'sesion'; id: string } | { p: 'solo'; tipo: TipoSesion; filtros: FiltrosAtajo[] }

let pila: Pantalla[] = []
let pestaña: 'movie' | 'tv' = 'movie'
const oyentes = new Set<() => void>()
const avisar = () => oyentes.forEach(o => o())
const sub = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f) } }
export const usePila = () => useSyncExternalStore(sub, () => pila)
export const usePestaña = () => useSyncExternalStore(sub, () => pestaña)
export const irPestaña = (t: 'movie' | 'tv') => { pestaña = t; avisar() }

// Cada capa abierta (pantalla, hoja o bocadillo) es una entrada en el historial.
const capas: { cerrar: () => void }[] = []
let hondura = 0, programado = false, esperando = false
function sincronizar() {
  programado = false
  if (esperando) return
  while (hondura < capas.length) history.pushState({ hondura: ++hondura }, '')
  if (hondura > capas.length) { esperando = true; history.go(capas.length - hondura) }
}
const programar = () => { if (!programado) { programado = true; setTimeout(sincronizar) } }
history.replaceState({ hondura: 0 }, '')
addEventListener('popstate', e => {
  hondura = (e.state as { hondura?: number } | null)?.hondura ?? 0
  if (esperando) { esperando = false; programar(); return }
  while (capas.length > hondura) capas.pop()!.cerrar()
})
let ultimaClave = 0
function abrirCapa(cerrar: () => void) { const c = { cerrar, clave: ++ultimaClave }; capas.push(c); programar(); return c }
function quitarCapa(c: { cerrar: () => void }) { const n = capas.indexOf(c); if (n >= 0) { capas.splice(n, 1); programar() } }

const capaDe = new Map<Pantalla, ReturnType<typeof abrirCapa>>()
const claves = new WeakMap<Pantalla, number>()
export const clavePantalla = (x: Pantalla) => claves.get(x)!
export function abrir(x: Pantalla) {
  // La sesión la puede haber abierto ya `Invitacion`: dos a la vez se pisan, y cerrar una la termina para los dos.
  if (x.p === 'sesion' && pila.some(y => y.p === 'sesion' && y.id === x.id)) return
  pila = [...pila, x]
  const c = abrirCapa(() => { pila = pila.filter(y => y !== x); capaDe.delete(x); avisar() })
  capaDe.set(x, c); claves.set(x, c.clave)
  avisar()
}
export function cerrarPantalla(x: Pantalla) {
  const c = capaDe.get(x)
  if (!c) return
  pila = pila.filter(y => y !== x); quitarCapa(c); capaDe.delete(x); avisar()
}
export function cerrar() { const x = pila.at(-1); if (x) cerrarPantalla(x) }
export function cerrarTodo() { while (pila.length) cerrar() }

/** Para hojas y bocadillos: "atrás" los cierra. */
export function useCapa(alCerrar: () => void) {
  const f = useRef(alCerrar); f.current = alCerrar
  useEffect(() => { const c = abrirCapa(() => f.current()); return () => quitarCapa(c) }, [])
}
