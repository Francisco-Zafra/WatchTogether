import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import type { FiltrosAtajo, TipoSesion } from '../lib/tipos'
import { leer, useYo } from '../lib/almacen'
import { marcarVista } from '../lib/acciones'
import { cerrar } from '../lib/nav'
import { aPendientes, buscarSorpresas, descartar, misDescartes, rastroNuevo, sinParecida, type Sorpresa } from '../lib/sesion'
import { idDe, imagen } from '../lib/tmdb'
import { Avatar, Lienzo } from '../ui/base'
import { HojaVista } from '../ui/HojaVista'
import { Equis, Filtro, Mazo } from '../ui/iconos'
import { css } from '../ui/css'
import { Dorso, Mesa, type DatosCarta, type Lado } from './Carta'

const TANDA = 12, RESERVA = 6
/** Cierra el swipe y la pantalla de filtros que queda debajo. */
const salir = () => { cerrar(); cerrar() }

/** Swipe a solas con sugerencias de TMDB. No hay sesión ni se avisa a nadie: cada carta se guarda al momento. */
export function Solo({ tipo, filtros }: { tipo: TipoSesion; filtros: FiltrosAtajo[] }) {
  const [cartas, setCartas] = useState<DatosCarta[]>([]), [pos, setPos] = useState(0)
  const [estado, setEstado] = useState<'buscando' | 'quieto' | 'fin' | 'fallo'>('buscando')
  const [cuenta, setCuenta] = useState({ der: 0, arriba: 0, izq: 0 }), [viendo, setViendo] = useState<Sorpresa | null>(null), [devuelta, setDevuelta] = useState(0)
  const rastro = useRef(rastroNuevo()), descartes = useRef<string[] | null>(null), ocupado = useRef(false), vivo = useRef(true)
  useEffect(() => { vivo.current = true; return () => { vivo.current = false } }, [])

  const pedir = useCallback(async () => {
    if (ocupado.current) return
    ocupado.current = true; setEstado('buscando')
    try {
      descartes.current ??= await misDescartes()
      const nuevas = await buscarSorpresas(TANDA, tipo, filtros, leer().items ?? [], descartes.current, rastro.current)
      if (!vivo.current) return
      setCartas(l => [...l, ...nuevas.map(s => ({ id: idDe(s), t: s, sorpresa: s }))])
      setEstado(nuevas.length ? 'quieto' : 'fin')
    } catch (e) { console.error(e); if (vivo.current) setEstado('fallo') } finally { ocupado.current = false }
  }, [])
  const quedan = cartas.length - pos
  useEffect(() => { void pedir() }, [])
  useEffect(() => { if (quedan <= RESERVA && estado === 'quieto') void pedir() }, [quedan, estado])
  // Los pósters de las siguientes, listos antes de destaparlas.
  useEffect(() => { cartas.slice(pos + 1, pos + 4).forEach(c => { const src = imagen(c.t.poster, 'w780'); if (src) new Image().src = src }) }, [pos, cartas.length])

  const pasar = (lado: Lado) => { setCuenta(c => ({ ...c, [lado]: c[lado] + 1 })); setPos(p => p + 1) }
  const votar = (id: string, lado: Lado) => {
    const s = cartas[pos].sorpresa!
    if (lado === 'arriba') { setViendo(s); return }
    if (lado === 'der') aPendientes(s); else descartar(id)
    pasar(lado)
  }
  const cab = <Cabecera n={pos} />
  if (quedan > 0) return (
    <div className="capa funde">
      <Mesa solo cabecera={cab} cartas={cartas} pos={pos} votar={votar} devuelta={devuelta} />
      {viendo && <HojaVista t={viendo} cerrar={() => { setViendo(null); setDevuelta(d => d + 1) }}
        guardar={(nota, temps) => { marcarVista(sinParecida(viendo), nota, temps); setViendo(null); pasar('arriba') }} />}
    </div>
  )
  if (estado === 'fin') return <SinCartas cabecera={cab} cuenta={cuenta} />
  return (
    <Lienzo>
      {cab}
      <div role="status" aria-label={estado === 'fallo' ? undefined : 'Buscando'}>
        <Dorso x={44} y={140} giro={-7} o={.6} /><Dorso x={44} y={136} giro={-2.5} o={.85} />
        {estado === 'fallo' && <div style={css('position:absolute;left:24px;right:24px;bottom:calc(var(--sab) + 34px);z-index:6;display:flex;flex-direction:column;gap:14px;text-align:center')}>
          <p style={css("margin:0;font:400 15px/1.5 'Inter',sans-serif;color:#b5a893")}>No se ha podido buscar</p>
          <button className="btn ghost" onClick={() => void pedir()}>Reintentar</button>
        </div>}
      </div>
    </Lienzo>
  )
}

function Cabecera({ n }: { n: number }) {
  return (
    <header style={css('position:relative;z-index:6;padding:54px 16px 0;display:flex;align-items:center;justify-content:space-between;gap:10px')}>
      <button className="ib" aria-label="Terminar" onClick={salir}><Equis t={20} /></button>
      <span aria-label={`Llevas ${n} ${n === 1 ? 'carta' : 'cartas'}`} style={css("display:inline-flex;align-items:center;gap:8px;height:34px;padding:0 14px;border-radius:17px;background:#2a201c;font:600 14px 'Inter',sans-serif;color:#ddd2bf")}><span style={css('color:#e0b65a;display:flex')}><Mazo t={16} /></span>Llevas <span style={css('color:#f1cd77')}>{n}</span></span>
      <Avatar u={useYo()} t={32} f={15} />
    </header>
  )
}

function SinCartas({ cabecera, cuenta }: { cabecera: ReactNode; cuenta: Record<Lado, number> }) {
  return (
    <div className="capa funde"><Lienzo>
      <div aria-hidden="true" style={css('position:absolute;left:50%;top:290px;width:600px;height:600px;margin:-300px 0 0 -300px;background:radial-gradient(closest-side,rgba(255,236,190,.12),rgba(255,236,190,0))')} />
      {cabecera}
      <div role="img" aria-label="Fin" style={css('position:absolute;left:75px;top:150px;width:240px;height:180px;border-radius:4px;background:radial-gradient(70% 70% at 50% 50%,#d9cfbd,#a89c88 75%,#7d725f);box-shadow:0 0 0 10px #17110e,0 0 40px rgba(255,236,190,.2);display:grid;place-items:center;overflow:hidden')}>
        <span className="deco" style={css('font-size:74px;color:#1a120c;letter-spacing:.06em')}>FIN</span>
        <span style={css('position:absolute;left:60px;top:0;bottom:0;width:1px;background:rgba(255,255,255,.3)')} />
        <span style={css('position:absolute;inset:0;box-shadow:inset 0 0 36px rgba(40,25,10,.6)')} />
      </div>
      <div style={css('position:absolute;left:24px;right:24px;top:380px;text-align:center;display:flex;flex-direction:column;gap:8px')}>
        <h1 className="deco" style={css('margin:0;font-size:32px;color:#f4ecdc')}>No quedan más cartas</h1>
        <p style={css("margin:0;font:400 15px/1.5 'Inter',sans-serif;color:#b5a893")}>TMDB no tiene nada más con estos filtros.</p>
      </div>
      <div style={css('position:absolute;left:24px;right:24px;top:500px;display:flex;gap:8px')}>
        {([['der', 'a Pendientes'], ['arriba', cuenta.arriba === 1 ? 'ya vista' : 'ya vistas'], ['izq', cuenta.izq === 1 ? 'no te interesa' : 'no te interesan']] as const).map(([l, texto]) => (
          <div key={l} style={css('flex:1;display:flex;flex-direction:column;align-items:center;gap:4px')}><span className="deco" style={css('font-size:30px;color:#f1cd77')}>{cuenta[l]}</span><span style={css("font:500 12px 'Inter',sans-serif;color:#b5a893;text-align:center")}>{texto}</span></div>
        ))}
      </div>
      <div style={css('position:absolute;left:24px;right:24px;bottom:calc(var(--sab) + 34px);display:flex;flex-direction:column;gap:8px')}>
        <span className="glow g"><button className="btn gold" onClick={cerrar} style={css('height:56px')}><Filtro t={20} />Cambiar filtros</button></span>
        <button className="btn text" onClick={salir} style={css('height:44px;font-size:15px')}>Terminar</button>
      </div>
    </Lienzo></div>
  )
}
