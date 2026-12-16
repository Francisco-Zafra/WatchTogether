import { useSyncExternalStore } from 'react'
import type { Ajustes, Item, Sesion, Usuario } from './tipos'
import { nube, type Cuenta } from './nube'
import { AJUSTES } from './filtros'
import { detalle, ponerToken, tokenListo } from './tmdb'
import { datosVerdes, DIA } from './formato'
import { alDiaDe, estadoPorTemporadas } from './series'
import { cartelera, idPersonal, listaPersonal, rutaItem } from './lista'

export interface EstadoApp {
  fase: 'cargando' | 'fuera' | 'sinAcceso' | 'dentro'
  cuenta: Cuenta | null
  correoRechazado: string
  usuarios: Usuario[]
  /** null mientras llegan. */
  items: Item[] | null
  ajustes: Ajustes
  cerrados: Set<string> | null
  activas: Sesion[]
  sinRed: boolean
  reducir: boolean
  mensaje: string | null
}

let estado: EstadoApp = {
  fase: 'cargando', cuenta: null, correoRechazado: '', usuarios: [], items: null, ajustes: AJUSTES, cerrados: null, activas: [],
  sinRed: !navigator.onLine, reducir: localStorage.getItem('reducir') === '1', mensaje: null,
}
const oyentes = new Set<() => void>()
export const leer = () => estado
export function fijar(p: Partial<EstadoApp>) { estado = { ...estado, ...p }; oyentes.forEach(o => o()) }
const suscribir = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f) } }
export function useApp<T>(elegir: (e: EstadoApp) => T): T { return useSyncExternalStore(suscribir, () => elegir(estado)) }

// ---------- Personas ----------
const ORDEN = { dorado: 0, rojo: 1 }
export const yo = () => estado.cuenta!.uid
/** Los dos, siempre dorado primero. */
export const useUsuarios = () => useApp(e => e.usuarios)
export const useYo = () => useApp(e => e.usuarios.find(u => u.uid === e.cuenta?.uid))
export const useOtro = () => useApp(e => e.usuarios.find(u => u.uid !== e.cuenta?.uid))
export const nombreDe = (uid: string) => estado.usuarios.find(u => u.uid === uid)?.nombre ?? ''

// ---------- Avisos cortos ----------
let reloj = 0
export function avisar(mensaje: string) {
  fijar({ mensaje }); clearTimeout(reloj)
  reloj = window.setTimeout(() => fijar({ mensaje: null }), 3500)
}
/** Para escrituras que se lanzan y siguen: si fallan, que se sepa. */
export const intentar = (p: Promise<unknown>) => { p.catch(e => { console.error(e); avisar('No se ha podido guardar') }) }

// ---------- Arranque ----------
let cortar: (() => void)[] = []
function soltar() { cortar.forEach(f => f()); cortar = [] }

const limpio = { usuarios: [], items: null, ajustes: AJUSTES, cerrados: null, activas: [] }

export function arrancar() {
  addEventListener('online', () => fijar({ sinRed: false }))
  addEventListener('offline', () => fijar({ sinRed: true }))
  nube.alCambiarCuenta(c => {
    soltar()
    if (!c) { fijar({ ...limpio, cuenta: null, fase: estado.fase === 'sinAcceso' ? 'sinAcceso' : 'fuera' }); return }
    fijar({ ...limpio, cuenta: c, fase: 'cargando' })
    conectar(c)
  })
}

function conectar(c: Cuenta) {
  cortar.push(nube.col('usuarios', (filas, deCache) => {
    const usuarios = (filas.map(f => ({ ...f, uid: f.id })) as unknown as Usuario[]).sort((a, b) => ORDEN[a.color] - ORDEN[b.color])
    if (!usuarios.some(u => u.uid === c.uid)) {
      // Primera vez. Desde la caché no se sabe si de verdad falta: se espera al servidor.
      if (!deCache) intentar(nube.poner(`usuarios/${c.uid}`, { nombre: c.nombre, fotoUrl: c.foto, color: usuarios.some(u => u.color === 'dorado') ? 'rojo' : 'dorado' }))
      return
    }
    const primera = estado.fase !== 'dentro'
    fijar({ usuarios, fase: 'dentro' })
    if (primera) conectarResto(c)
  }, codigo => {
    // Quien decide si puedes entrar son las reglas, no una lista en el código.
    if (codigo !== 'permission-denied') return
    fijar({ fase: 'sinAcceso', correoRechazado: c.correo })
    void nube.salir()
  }))
}

function conectarResto(c: Cuenta) {
  let compartidos: Item[] | null = null, personales: Item[] | null = null
  const actualizarItems = () => {
    if (!compartidos || !personales) return
    const todos = estado.usuarios.map(u => u.uid)
    fijar({ items: cartelera(compartidos.map(i => alDiaDe(i, c.uid, todos)), personales.map(i => alDiaDe(i, c.uid, [c.uid]))) })
    void refrescarSeries()
  }
  cortar.push(
    nube.doc('config/tmdb', d => { if (d?.token) { ponerToken(String(d.token).trim()); void refrescarSeries() } }),
    nube.doc('ajustes/compartidos', d => {
      const a = { ...AJUSTES, ...d } as Ajustes
      // "Algo cortito" se quitó: fuera también de lo ya guardado.
      fijar({ ajustes: { ...a, atajos: a.atajos.filter(x => x.id !== 'cortito') } })
    }),
    nube.col('items', filas => { compartidos = filas as unknown as Item[]; actualizarItems() }),
    nube.col(listaPersonal(c.uid), filas => {
      personales = (filas as unknown as Item[]).map(i => ({ ...i, id: idPersonal(i.id), personalDe: c.uid }))
      actualizarItems()
    }, codigo => { console.warn('No se pudo cargar la lista personal', codigo); personales = []; actualizarItems() }),
    nube.col(`avisos/${c.uid}/cerrados`, filas => fijar({ cerrados: new Set(filas.map(f => f.id)) })),
    nube.col('sesiones', filas => fijar({ activas: filas as unknown as Sesion[] }), undefined, ['estado', ['esperando', 'cuentaAtras', 'jugando']]),
  )
}

// ---------- Refresco de datos de TMDB ----------
const enMarcha = new Set<string>()
export async function refrescar(i: Item, caduca: number) {
  if (Date.now() - i.actualizadoEn < caduca || enMarcha.has(i.id) || estado.sinRed) return
  enMarcha.add(i.id)
  try {
    const t = await detalle(i.tipo, i.tmdbId)
    const cambio: Record<string, unknown> = { ...t }
    // Temporada nueva: de "al día" vuelve sola a "viendo".
    if (i.estadoSerie === 'al_dia') cambio.estadoSerie = estadoPorTemporadas({ ...i, ...t }, i.temporadasPor).estadoSerie
    await nube.actualizar(rutaItem(i), cambio)
  } catch (e) { console.warn('No se pudo refrescar', i.titulo, e) }
  // Si ha fallado no se reintenta hasta la próxima vez que se abra la app.
}

let hecho = false
/** Una vez por apertura: a diario, las series en curso (por los avisos) y lo que está por estrenar (para que entre en el swipe al salir). */
async function refrescarSeries() {
  // (el token y los items llegan por separado)
  if (hecho || !estado.items || !tokenListo()) return
  hecho = true
  for (const i of estado.items.filter(x => (x.tipo === 'tv' && x.estado === 'viendo') || (x.estado !== 'vista' && datosVerdes(x)))) await refrescar(i, DIA)
}

// ---------- Ajustes ----------
export const guardarAjustes = (p: Partial<Ajustes>) => intentar(nube.mezclar('ajustes/compartidos', p))
export function ponerReducir(v: boolean) { localStorage.setItem('reducir', v ? '1' : '0'); fijar({ reducir: v }) }
