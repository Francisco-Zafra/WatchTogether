/*
 * Nube local para desarrollar sin Firebase: IndexedDB y avisos entre pestañas.
 * `npm run dev:local`: igual, pero con TMDB de verdad (token en .env.tmdb.local) y la lista vacía.
 * ?como=elena entra como Elena en esa pestaña · ?login deja fuera · ?vacio sin títulos · ?reiniciar vuelve a empezar.
 */
import type { Cuenta, Datos, Fila, Nube } from '../lib/nube'
import type { Item, Tipo } from '../lib/tipos'
import { aTitulo } from '../lib/tmdb'
import { ficha, ID, OTRAS, responder } from './catalogo'

const q = new URLSearchParams(location.search), REAL = import.meta.env.MODE === 'tmdb', CLAVE = REAL ? 'local-nube' : 'demo-nube', DIA = 86400_000
if (q.has('como')) sessionStorage.setItem('como', q.get('como')!)
const como = sessionStorage.getItem('como') ?? 'fran'
const CUENTAS: Record<string, Cuenta> = {
  fran: { uid: 'fran', nombre: 'Fran', correo: 'fran@ejemplo.com', foto: null },
  elena: { uid: 'elena', nombre: 'Elena', correo: 'elena@ejemplo.com', foto: null },
  otro: { uid: 'otro', nombre: 'Otro', correo: 'otro@ejemplo.com', foto: null },
}

const TOKEN = REAL ? String(import.meta.env.VITE_TMDB_TOKEN ?? '').trim() : 'demo'
if (!TOKEN) alert('Falta el token: crea .env.tmdb.local con VITE_TMDB_TOKEN=... y reinicia npm run dev:local')

const deVerdad = window.fetch.bind(window)
if (!REAL) window.fetch = async (e, o) => {
  const u = new URL(e instanceof Request ? e.url : String(e), location.href)
  if (u.host !== 'api.themoviedb.org') return deVerdad(e, o)
  const r = responder(u)
  return new Response(JSON.stringify(r ?? {}), { status: r ? 200 : 404 })
}

type BD = Record<string, Datos>
function inicial(): BD {
  const bd: BD = {
    'usuarios/fran': { nombre: 'Fran', fotoUrl: null, color: 'dorado' }, 'usuarios/elena': { nombre: 'Elena', fotoUrl: null, color: 'rojo' },
  }
  if (REAL || q.has('vacio')) return bd
  let hace = 0
  const dos = <T,>(v: T) => ({ fran: v, elena: v })
  const meter = (id: string, quien: string, x: Partial<Item> = {}) => {
    const tipo = id.split('_')[0] as Tipo
    bd['items/' + id] = {
      ...aTitulo(ficha(id), tipo), estado: 'pendiente', estadoSerie: tipo === 'tv' ? 'pendiente' : null, origen: 'backlog', añadidaPor: quien,
      añadidaEn: Date.now() - ++hace * DIA, notas: {}, vistaEn: null, valoraciones: {}, temporadasPor: {}, vistaPor: x.vistaEn && x.estadoSerie !== 'abandonada' ? dos(x.vistaEn) : {}, ...x,
    }
  }
  const serie = (estadoSerie: Item['estadoSerie'], fran: number[], elena = fran) => ({ estado: 'viendo' as const, estadoSerie, temporadasPor: { fran, elena } })
  meter(ID.bahia, 'elena', { notas: { elena: { texto: 'Me la recomendó mi primo. Dice que el final te deja tieso.', fecha: Date.now() - 13 * DIA }, fran: { texto: 'Con mantita y el móvil lejos.', fecha: Date.now() - 11 * DIA } } })
  meter(ID.neon, 'fran'); meter(ID.orbita, 'elena'); meter(ID.lisboa, 'fran')
  meter(ID.valdes, 'fran', serie('viendo', [1, 2, 3, 4])); meter(ID.frontera, 'elena', serie('al_dia', [1, 2])); meter(ID.brillantes, 'fran', serie('viendo', [1, 2, 3], [1])); meter(ID.archivo, 'elena', serie('viendo', [1]))
  meter(ID.verano, 'elena', { estado: 'viendo' })
  meter(ID.postales, 'fran', { estado: 'vista', vistaEn: Date.now() - 20 * DIA, valoraciones: { fran: 4, elena: 5 } })
  meter(ID.final, 'elena', { estado: 'vista', estadoSerie: 'terminada', temporadasPor: dos([1, 2, 3]), vistaEn: Date.now() - 40 * DIA, valoraciones: { fran: 5, elena: 4 } })
  meter(ID.bosque, 'fran', { estado: 'vista', estadoSerie: 'abandonada', temporadasPor: dos([1]), vistaEn: Date.now() - 60 * DIA })
  const solo = (quien: string, dias: number, nota?: number) => ({ estado: 'vista' as const, vistaEn: Date.now() - dias * DIA, vistaPor: { [quien]: Date.now() - dias * DIA }, valoraciones: nota ? { [quien]: nota } : {} })
  OTRAS.slice(0, 12).forEach((id, n) => meter(id, n % 2 ? 'fran' : 'elena', n === 3 ? solo('fran', 14, 4) : n === 4 ? solo('elena', 30) : {}))
  return bd
}

const ALMACEN = 'datos', CARTELERA = 'cartelera'
const base = new Promise<IDBDatabase>((resolve, reject) => {
  const p = indexedDB.open(CLAVE, 1)
  p.onupgradeneeded = () => p.result.createObjectStore(ALMACEN)
  p.onsuccess = () => resolve(p.result)
  p.onerror = () => reject(p.error)
})
const canal = new BroadcastChannel(CLAVE)
const oyentes = new Set<() => void>()
const avisar = () => oyentes.forEach(f => f())
canal.onmessage = avisar

/** La lectura y la escritura comparten una transacción para evitar que una pestaña pise a otra. */
async function transaccion<T>(modo: IDBTransactionMode, f: (datos: BD | undefined, almacen: IDBObjectStore) => T): Promise<T> {
  const db = await base
  return new Promise((resolve, reject) => {
    const tx = db.transaction(ALMACEN, modo), almacen = tx.objectStore(ALMACEN), p = almacen.get(CARTELERA)
    let res: T
    tx.oncomplete = () => resolve(res)
    tx.onabort = () => reject(tx.error ?? new Error('Transacción cancelada'))
    p.onsuccess = () => {
      try { res = f(p.result, almacen) } catch (e) { reject(e); tx.abort() }
    }
  })
}
const listo = transaccion('readwrite', (datos, almacen) => {
  const reiniciar = q.has('reiniciar') || q.has('vacio')
  if (datos && !reiniciar) return false
  const anterior = localStorage.getItem(CLAVE), nuevos: BD = !reiniciar && anterior ? JSON.parse(anterior) : inicial()
  delete nuevos['config/tmdb']
  almacen.put(nuevos, CARTELERA)
  return true
}).then(cambio => { localStorage.removeItem(CLAVE); if (cambio) canal.postMessage(null) })

async function escribir<T>(f: (b: BD) => T): Promise<T> {
  await listo
  const res = await transaccion('readwrite', (datos, almacen) => {
    const b = datos!, resultado = f(b)
    almacen.put(b, CARTELERA)
    return resultado
  })
  avisar(); canal.postMessage(null)
  return res
}
function escuchar<T>(leer: (b: BD) => T, cb: (x: T) => void, error?: (codigo: string) => void) {
  let antes: string | undefined
  const f = () => {
    void listo.then(() => transaccion('readonly', datos => leer(datos!))).then(x => {
      const s = JSON.stringify(x)
      if (oyentes.has(f) && s !== antes) { antes = s; cb(x) }
    }).catch(e => { console.error(e); if (oyentes.has(f)) error?.('unavailable') })
  }
  oyentes.add(f); f()
  return () => { oyentes.delete(f) }
}
const fundir = (a: Datos, b: Datos): Datos => { const r = { ...a }; for (const [k, v] of Object.entries(b)) r[k] = v && typeof v === 'object' && !Array.isArray(v) && r[k] && typeof r[k] === 'object' ? fundir(r[k] as Datos, v as Datos) : v; return r }

let alCambiar: (c: Cuenta | null) => void = () => {}
export const nubeDemo: Nube = {
  alCambiarCuenta: cb => { alCambiar = cb; setTimeout(() => cb(q.has('login') ? null : CUENTAS[como]), 200) },
  entrar: async () => alCambiar(CUENTAS[como]),
  salir: async () => alCambiar(null),
  doc: (ruta, cb, error) => escuchar(b => ruta === 'config/tmdb' ? { token: TOKEN } : b[ruta] ?? null, d => cb(d, false), error),
  col: (ruta, cb, error, donde) => {
    if (como === 'otro') { setTimeout(() => error?.('permission-denied')); return () => {} }
    return escuchar(b => Object.entries(b).filter(([k, d]) => k.startsWith(ruta + '/') && !k.slice(ruta.length + 1).includes('/') && (!donde || donde[1].includes(String(d[donde[0]]))))
      .map(([k, d]): Fila => ({ ...d, id: k.slice(ruta.length + 1) })), f => cb(f, false), error)
  },
  poner: (ruta, d) => escribir(b => { b[ruta] = { ...d } }),
  editar: (ruta, cambio, rutaEnConflicto) => escribir(b => {
    if (rutaEnConflicto && b[rutaEnConflicto]) return false
    const datos = cambio(b[ruta] ?? null)
    if (!datos) return false
    b[ruta] = { ...b[ruta], ...datos }
    return true
  }),
  mover: (origen, destino, combinar) => escribir(b => {
    if (!b[origen]) return false
    const movidos = combinar(b[origen], b[destino] ?? null)
    if (!movidos) return false
    b[destino] = movidos; delete b[origen]
    return true
  }),
  dejar: (origen, destino, combinar) => escribir(b => {
    if (!b[origen]) return false
    if (b[destino]) throw new Error('permission-denied')
    b[destino] = combinar(b[origen]); delete b[origen]
    return true
  }),
  mezclar: (ruta, d) => escribir(b => { b[ruta] = fundir(b[ruta] ?? {}, d as Datos) }),
  actualizar: (ruta, d) => escribir(b => {
    if (!b[ruta]) throw new Error('not-found')
    for (const [k, v] of Object.entries(d)) {
      const partes = k.split('.'), ultima = partes.pop()!
      let o = b[ruta]; for (const p of partes) o = (o[p] ??= {}) as Datos
      if (v === undefined) delete o[ultima]; else o[ultima] = v
    }
  }),
  borrar: ruta => escribir(b => { delete b[ruta] }),
}

/** Solo en dev:local: cambiar de persona en esta ventana o abrir a la otra al lado. */
if (REAL) {
  const otra = como === 'elena' ? 'fran' : 'elena', url = (quien: string) => `${location.pathname}?como=${quien}`
  const barra = document.createElement('div')
  barra.style.cssText = 'position:fixed;top:0;left:50%;transform:translateX(-50%);z-index:999;display:flex;gap:2px;padding:2px;border-radius:0 0 8px 8px;background:#000c;font:600 11px system-ui;white-space:nowrap'
  const boton = (texto: string, activo: boolean, f: () => void) => {
    const b = document.createElement('button')
    b.textContent = texto; b.onclick = f
    b.style.cssText = `border:0;border-radius:6px;padding:3px 9px;font:inherit;cursor:pointer;${activo ? 'background:#f1cd77;color:#1a1208' : 'background:#fff2;color:#fff'}`
    barra.append(b)
  }
  for (const c of [CUENTAS.fran, CUENTAS.elena]) boton(c.nombre, c.uid === como, () => { location.href = url(c.uid) })
  boton(`Abrir a ${CUENTAS[otra].nombre} al lado`, false, () => { window.open(url(otra), `wt-${otra}`, 'width=400,height=860') })
  document.body.append(barra)
  document.documentElement.style.setProperty('--sat', '28px')
  document.title = `${CUENTAS[como].nombre} · WatchTogether`
}
