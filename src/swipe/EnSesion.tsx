import { useEffect, useMemo, useRef, useState } from 'react'
import type { Sesion, Titulo, Votos } from '../lib/tipos'
import { useApp, useOtro } from '../lib/almacen'
import { nube } from '../lib/nube'
import { marcarVista } from '../lib/acciones'
import { abrir, usePila } from '../lib/nav'
import { elegir, guardarSorpresa, pasarA, porRecuperar, sinParecida, unirse, vigente, votar } from '../lib/sesion'
import { Equis } from '../ui/iconos'
import { css } from '../ui/css'
import { Avatar, HojaOpciones } from '../ui/base'
import { HojaVista } from '../ui/HojaVista'
import { Mesa, type DatosCarta } from './Carta'
import { Casi, Esperando, FinMatches, Match } from './Finales'
import { Sala } from './Sala'

export function EnSesion({ id, alCerrar }: { id: string; alCerrar: () => void }) {
  const yo = useApp(e => e.cuenta!.uid), otro = useOtro(), items = useApp(e => e.items)
  const [s, setS] = useState<Sesion | null>(null), [mios, setMios] = useState<Votos | null>(null), [suyos, setSuyos] = useState<Votos | null>(null)
  const otroUid = otro?.uid

  useEffect(() => nube.doc(`sesiones/${id}`, d => setS(d && ({ ...d, id } as Sesion))), [id])
  useEffect(() => nube.doc(`sesiones/${id}/votos/${yo}`, (d, deCache) => { if (d || !deCache) setMios((d ?? {}) as Votos) }), [id, yo])
  useEffect(() => otroUid ? nube.doc(`sesiones/${id}/votos/${otroUid}`, (d, deCache) => { if (d || !deCache) setSuyos((d ?? {}) as Votos) }) : undefined, [id, otroUid])

  // Salir (botón, gesto o "atrás") cierra la sala para los dos.
  const viva = useRef(false)
  viva.current = !!s && s.estado !== 'terminada'
  useEffect(() => () => { if (viva.current) pasarA(id, 'terminada') }, [id])
  useEffect(() => {
    if (s?.estado !== 'terminada') return
    alCerrar()
    if (s.elegida) abrir({ p: 'ficha', id: s.elegida, suelto: s.sorpresas[s.elegida] })
  }, [s?.estado])

  // Cuenta atrás: empieza cuando están los dos.
  const [cuenta, setCuenta] = useState<number | null>(null), [contada, setContada] = useState(false)
  const juntos = !!s && Object.values(s.participantes).filter(p => p.listo).length >= 2
  useEffect(() => { if (s?.estado === 'esperando' && juntos && s.creadaPor === yo) pasarA(id, 'cuentaAtras') }, [s?.estado, juntos])
  useEffect(() => { if (s?.estado === 'cuentaAtras' && cuenta === null) setCuenta(3) }, [s?.estado])
  useEffect(() => {
    if (cuenta === null || contada) return
    const t = setTimeout(() => {
      if (cuenta > 1) { setCuenta(cuenta - 1); return }
      setContada(true)
      if (s?.estado === 'cuentaAtras') pasarA(id, 'jugando')
    }, 1000)
    return () => clearTimeout(t)
  }, [cuenta, contada])

  // "Meterle prisa": vibra y se agitan los avatares.
  const prisa = (otroUid && s?.prisa[otroUid]) || 0, prisaVista = useRef<number | null>(null), [toque, setToque] = useState(0)
  useEffect(() => {
    if (!s) return
    if (prisaVista.current !== null && prisa > prisaVista.current) { navigator.vibrate?.([80, 60, 80]); setToque(prisa) }
    prisaVista.current = prisa
  }, [prisa, !!s])

  const titulo = (c: string): Titulo | undefined => items?.find(i => i.id === c) ?? s?.sorpresas[c]
  const cartas = useMemo<DatosCarta[]>(() => {
    if (!s) return []
    const orden = s.ordenPorUsuario?.[yo] ?? s.mazo.map((_, n) => n)
    return orden.map(n => s.mazo[n]).flatMap(c => {
      const item = items?.find(i => i.id === c), sorpresa = s.sorpresas[c], t = item ?? sorpresa
      // Sigue marcada como sugerencia aunque ya esté en la lista: si no, se sabría que el otro dijo que sí.
      return t ? [{ id: c, t, item, sorpresa }] : []
    })
  }, [s, items, yo])

  const matches = useMemo(() => mios && suyos ? Object.keys(mios).filter(c => mios[c] && suyos[c]) : null, [mios, suyos])
  // Al volver a una sesión a medias no se repiten los matches que ya salieron.
  const [seguidos, setSeguidos] = useState<string[] | null>(null)
  useEffect(() => { if (matches && seguidos === null) setSeguidos(matches) }, [matches])

  // Sí a una sorpresa: se pregunta si la guardáis. Con match, la pregunta espera a "Seguir buscando".
  const [porGuardar, setPorGuardar] = useState<string | null>(null)
  // "Ya la he visto": va a tu cuenta, y en la sesión vale como un paso.
  const [viendo, setViendo] = useState<string | null>(null), [devuelta, setDevuelta] = useState(0)

  if (!s || s.estado === 'terminada') return <div className="scr capa" />
  if (s.estado === 'esperando' || (s.estado === 'cuentaAtras' && !contada) || (cuenta !== null && !contada)) return <div className="capa funde"><Sala s={s} cuenta={cuenta} /></div>
  if (!mios || !suyos || !matches || !seguidos || !otro || !items) return <div className="scr capa" />

  const nuevo = matches.find(m => !seguidos.includes(m)), tNuevo = nuevo && titulo(nuevo)
  if (nuevo && tNuevo && !viendo) return <Match key={nuevo} t={tNuevo} esta={() => elegir(s, nuevo, matches)} seguir={() => setSeguidos([...seguidos, nuevo])} />

  const pregunta = porGuardar && items.every(i => i.id !== porGuardar || porRecuperar(i)) && (
    <HojaOpciones titulo={`¿Añadir ${s.sorpresas[porGuardar].titulo} a Pendientes?`} cerrar={() => setPorGuardar(null)}
      opciones={[{ v: 'si', texto: 'Añadir' }, { v: 'no', texto: 'Ahora no' }]} elegir={v => { if (v === 'si') guardarSorpresa(s, porGuardar) }} />
  )
  const pos = cartas.findIndex(c => mios[c.id] === undefined)
  if (pos >= 0) return (
    <div className="capa funde">
      <Mesa cartas={cartas} pos={pos} toque={toque} devuelta={devuelta} votar={(c, lado) => {
        if (lado === 'arriba') { setViendo(c); return }
        votar(id, c, lado === 'der'); if (lado === 'der' && s.sorpresas[c]) setPorGuardar(c)
      }} />
      {viendo && <HojaVista t={s.sorpresas[viendo]} cerrar={() => { setViendo(null); setDevuelta(devuelta + 1) }}
        guardar={async (nota, temps) => {
          if (!await marcarVista(sinParecida(s.sorpresas[viendo]), nota, temps)) throw new Error('No se pudo registrar la ficha')
          votar(id, viendo, false); setViendo(null)
        }} />}
      {pregunta}
    </div>
  )
  const lleva = cartas.filter(c => suyos[c.id] !== undefined).length
  return (
    <div className="capa funde">
      {lleva < cartas.length ? <Esperando s={s} otro={otro} lleva={lleva} />
        : matches.length ? <FinMatches key={s.ronda} s={s} matches={matches} titulo={titulo} />
        : <Casi s={s} votos={{ [yo]: mios, [otro.uid]: suyos }} titulo={titulo} />}
      {pregunta}
    </div>
  )
}

/** Aviso arriba cuando el otro empieza. Si recargas a mitad de una sesión tuya, vuelves a ella. */
export function Invitacion() {
  const activas = useApp(e => e.activas), yo = useApp(e => e.cuenta!.uid), otro = useOtro(), pila = usePila()
  const [cerradas, setCerradas] = useState<string[]>([]), retomadas = useRef(new Set<string>())
  const s = activas.filter(vigente).sort((a, b) => b.creadaEn - a.creadaEn)[0]
  const dentro = !!s?.participantes[yo], abierta = pila.some(x => x.p === 'sesion')
  useEffect(() => {
    if (!s) return
    if (abierta) retomadas.current.add(s.id)
    else if (dentro && !retomadas.current.has(s.id)) { retomadas.current.add(s.id); abrir({ p: 'sesion', id: s.id }) }
  }, [s?.id, dentro, abierta])
  useEffect(() => { if (s && !dentro) navigator.vibrate?.(80) }, [s?.id])
  if (!s || dentro || abierta || !otro || cerradas.includes(s.id)) return null
  return (
    <div style={css('position:absolute;left:12px;right:12px;top:calc(var(--sat) + 10px);z-index:80')}>
      <div className="banner banner-entra" role="alert" style={css('background:radial-gradient(130% 160% at 0% 0%,rgba(224,182,90,.24),rgba(224,182,90,.05) 55%,rgba(224,182,90,0) 80%),#2a201c;box-shadow:0 0 0 1px rgba(224,182,90,.25),0 20px 40px rgba(0,0,0,.7)')}>
        <button type="button" aria-label={`Unirme al swipe de ${otro.nombre}`} onClick={() => { unirse(s.id); abrir({ p: 'sesion', id: s.id }) }}
          style={css("display:flex;flex:1;align-items:center;gap:12px;min-height:44px;padding:0;border:0;background:none;text-align:left;cursor:pointer;font:600 14px/1.3 'Inter',sans-serif;color:#f4ecdc")}>
          <Avatar u={otro} t={40} f={18} />
          <span>{otro.nombre} ha empezado un swipe. ¿Te unes?</span>
        </button>
        <button className="ib tap" aria-label="Cerrar aviso" onClick={() => setCerradas([...cerradas, s.id])} style={css('background:none;width:44px;height:44px;color:#b5a893')}><Equis /></button>
      </div>
    </div>
  )
}
