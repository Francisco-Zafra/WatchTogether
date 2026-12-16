import { useRef, useState, type ReactNode } from 'react'
import type { Atajo, EstadoSerieFiltro, FiltrosAtajo, IconoAtajo } from '../lib/tipos'
import { avisar, guardarAjustes, ponerReducir, useApp, useUsuarios, useYo, yo } from '../lib/almacen'
import { nube } from '../lib/nube'
import { abrir, cerrar } from '../lib/nav'
import { ATAJOS, DURACIONES, DUR_EPISODIO, NOTAS, resumen } from '../lib/filtros'
import { GENEROS } from '../lib/generos'
import { durChip, inicial } from '../lib/formato'
import { recortarFoto } from '../lib/foto'
import { Avatar, Chip, Grupo, HojaOpciones } from '../ui/base'
import * as I from '../ui/iconos'
import { css } from '../ui/css'

const luz = (o: string) => <div className="halo"><div style={css(`position:absolute;left:-40px;top:-140px;width:480px;height:360px;background:radial-gradient(closest-side,rgba(224,182,90,${o}),rgba(224,182,90,0))`)} /></div>
const CAJITA = 'flex:none;width:32px;height:32px;border-radius:9px;display:grid;place-items:center;background:rgba(224,182,90,.16);color:#f1cd77'
const FILA = 'position:relative;min-height:54px;padding:0 14px;gap:14px;justify-content:flex-start;'
const raya = <span aria-hidden="true" style={css('position:absolute;left:58px;right:0;bottom:0;height:1px;background:rgba(244,236,220,.07)')} />
const Volver = ({ a }: { a: string }) => <button onClick={cerrar} style={css("align-self:flex-start;display:inline-flex;align-items:center;gap:2px;min-height:44px;padding:0 8px 0 0;border:0;background:none;color:#f1cd77;cursor:pointer;font:500 16px 'Inter',sans-serif")}><I.Izquierda />{a}</button>

function Marco({ children, volver, titulo, luzO = '.12', pie }: { children: ReactNode; volver?: string; titulo: ReactNode; luzO?: string; pie?: ReactNode }) {
  return (
    <div className="scr capa funde">
      <div className="scroll">
        {luz(luzO)}
        <header className="cab" style={{ ...css('position:relative;padding:54px 12px 0;display:flex;flex-direction:column;gap:6px'), ['--t' as string]: '10px' }}>
          {volver ? <Volver a={volver} /> : <button className="ib" aria-label="Volver" onClick={cerrar} style={css('background:none')}><I.Izquierda /></button>}
          {typeof titulo === 'string' ? <h1 className="deco" style={css('margin:0;padding:0 8px;font-size:38px;color:#f4ecdc')}>{titulo}</h1> : titulo}
        </header>
        {children}
      </div>
      {pie}
    </div>
  )
}
const Bloque = ({ titulo, children }: { titulo?: string; children: ReactNode }) => (
  <section style={css('display:flex;flex-direction:column;gap:8px')}>
    {titulo && <h2 className="lbl" style={css('font-size:13px;padding-left:14px')}>{titulo}</h2>}
    <div style={css('border-radius:16px;background:rgba(244,236,220,.045);overflow:hidden')}>{children}</div>
  </section>
)

export function Ajustes() {
  const a = useApp(e => e.ajustes), usuarios = useUsuarios(), mi = useYo(), reducir = useApp(e => e.reducir)
  const [hoja, setHoja] = useState<'sorpresas' | 'orden' | null>(null)
  const fila = (icono: ReactNode, texto: string, valor: string | number, f: () => void, ultima = false) => (
    <button className="row" onClick={f} style={css(FILA)}><span style={css(CAJITA)}>{icono}</span><span style={css('flex:1')}>{texto}</span><span className="v">{valor}<I.Derecha /></span>{!ultima && raya}</button>
  )
  const interruptor = (icono: ReactNode, texto: string, v: boolean, f: (v: boolean) => void, ultima = false) => (
    <div className="row" style={css(FILA + 'cursor:default')}><span style={css(CAJITA)}>{icono}</span><span style={css('flex:1')}>{texto}</span><button className="sw tap" role="switch" aria-checked={v} aria-label={texto} onClick={() => f(!v)} />{!ultima && raya}</div>
  )
  return (
    <Marco titulo="Ajustes">
      <main style={css('position:relative;padding:18px 16px calc(var(--sab) + 40px);display:flex;flex-direction:column;gap:24px')}>
        <button className="row" onClick={() => abrir({ p: 'perfil' })} style={css('min-height:76px;padding:0 14px;gap:14px;border-radius:18px;background:radial-gradient(140% 160% at 0% 0%,rgba(224,182,90,.16),rgba(244,236,220,.045) 60%);justify-content:flex-start')}>
          <span style={css('display:flex;flex:none')}>{usuarios.map((u, n) => <span key={u.uid} style={n ? css('margin-left:-12px;border-radius:50%;box-shadow:0 0 0 3px #1b1514') : undefined}><Avatar u={u} t={46} f={19} /></span>)}</span>
          <span style={css('flex:1;min-width:0;display:flex;flex-direction:column;gap:3px')}><span style={css("font:600 17px 'Inter',sans-serif")}>{usuarios.map(u => u.nombre).join(' y ')}</span><span style={css("font:400 13px 'Inter',sans-serif;color:#b5a893")}>Entras como {mi?.nombre} · Google</span></span>
          <span style={css('color:#8f8473')}><I.Derecha t={18} /></span>
        </button>
        <Bloque titulo="Swipe">
          {fila(<I.Lapiz t={18} />, 'Atajos', a.atajos.length, () => abrir({ p: 'atajos' }))}
          {fila(<I.Bombilla />, 'Sorpresas de TMDB', a.sorpresas, () => setHoja('sorpresas'))}
          {fila(<I.Ordenar t={18} />, 'Orden de las cartas', a.mismoOrden ? 'El mismo' : 'Barajado', () => setHoja('orden'), true)}
        </Bloque>
        <Bloque titulo="Pantalla">
          {interruptor(<I.Brillo />, 'Efectos de cine', a.efectosCine, v => guardarAjustes({ efectosCine: v }))}
          {interruptor(<I.Quieto />, 'Reducir movimiento', reducir, ponerReducir, true)}
        </Bloque>
        <Bloque>
          <button className="row" onClick={() => { cerrar(); void nube.salir() }} style={css(FILA + 'color:#ff8c8c')}><span style={css(CAJITA + ';background:rgba(200,40,60,.2);color:#ff8c8c')}><I.Salir /></span><span>Cerrar sesión</span></button>
        </Bloque>
        <footer style={css("display:flex;flex-direction:column;align-items:center;gap:6px;padding:4px 12px 0;text-align:center;font:400 12px/1.5 'Inter',sans-serif;color:#9a8f7d")}>
          <p style={css('margin:0')}>Datos: TMDB y JustWatch. Esta app usa la API de TMDB, pero TMDB no la respalda ni la certifica.</p>
          <p style={css('margin:0')}>WatchTogether 1.0</p>
        </footer>
      </main>
      {hoja === 'sorpresas' && <HojaOpciones titulo="Sorpresas de TMDB" valor={a.sorpresas} cerrar={() => setHoja(null)} opciones={[0, 3, 5, 8, 10].map(v => ({ v, texto: String(v) }))} elegir={v => guardarAjustes({ sorpresas: v })} />}
      {hoja === 'orden' && <HojaOpciones titulo="Orden de las cartas" valor={a.mismoOrden ? 'm' : 'b'} cerrar={() => setHoja(null)} opciones={[{ v: 'm', texto: 'El mismo' }, { v: 'b', texto: 'Barajado' }]} elegir={v => guardarAjustes({ mismoOrden: v === 'm' })} />}
    </Marco>
  )
}

// ---------- Perfil ----------
export function Perfil() {
  const mi = useYo()!, cuenta = useApp(e => e.cuenta)
  const [nombre, setNombre] = useState(mi.nombre), [hoja, setHoja] = useState(false), [ocupado, setOcupado] = useState(false)
  /** undefined: sin tocar · null: inicial · texto: la de Google · Blob: foto nueva */
  const [foto, setFoto] = useState<undefined | null | string>(undefined)
  const vista = foto === undefined ? mi.fotoUrl : foto
  const camara = useRef<HTMLInputElement>(null), galeria = useRef<HTMLInputElement>(null)
  const leer = async (f: File | undefined) => { if (f) try { setFoto(await recortarFoto(f)) } catch (e) { console.error(e); avisar('No se ha podido abrir la foto') } }
  const guardar = async () => {
    setOcupado(true)
    try {
      await nube.actualizar(`usuarios/${yo()}`, { nombre: nombre.trim(), ...(foto === undefined ? {} : { fotoUrl: foto }) })
      cerrar()
    } catch (e) { console.error(e); avisar('No se ha podido guardar') } finally { setOcupado(false) }
  }
  const dorado = mi.color === 'dorado'
  return (
    <Marco volver="Ajustes" titulo="Tu perfil" luzO=".14" pie={
      <div style={css('position:absolute;left:20px;right:20px;bottom:calc(var(--sab) + 34px);display:flex;flex-direction:column')}><span className="glow g"><button className="btn gold" disabled={!nombre.trim() || ocupado} onClick={() => void guardar()} style={css('height:56px')}>Guardar</button></span></div>}>
      <main style={css('position:relative;padding:30px 20px 120px;display:flex;flex-direction:column;align-items:center;gap:30px')}>
        <div style={css('display:flex;flex-direction:column;align-items:center;gap:12px')}>
          <button aria-label="Cambiar foto" onClick={() => setHoja(true)} style={css('position:relative;border:0;padding:0;background:none;cursor:pointer;border-radius:50%;filter:drop-shadow(0 0 24px rgba(224,182,90,.35))')}>
            <span style={css(`display:grid;place-items:center;width:128px;height:128px;border-radius:50%;overflow:hidden;background:${dorado ? '#e0b65a' : '#c8283c'};color:${dorado ? '#1a1208' : '#fff'};font:700 54px 'Inter',sans-serif`)}>
              {vista ? <img src={vista} alt="" referrerPolicy="no-referrer" style={css('width:100%;height:100%;object-fit:cover')} /> : inicial(nombre)}
            </span>
            <span style={css('position:absolute;right:2px;bottom:2px;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:#1b1514;color:#f1cd77;box-shadow:0 0 0 3px #0c0909,inset 0 0 0 1.5px rgba(224,182,90,.5)')}><I.Camara /></span>
          </button>
          <button className="btn text" onClick={() => setHoja(true)} style={css('height:40px;font-size:14px;color:#f1cd77')}>Cambiar foto</button>
        </div>
        <section style={css('align-self:stretch;display:flex;flex-direction:column;gap:10px')}>
          <label htmlFor="nombre" className="lbl" style={css('font-size:13px;padding-left:14px')}>Nombre</label>
          <div className="field" style={css('border-radius:16px;background:rgba(244,236,220,.06)')}><input id="nombre" maxLength={20} value={nombre} onChange={e => setNombre(e.target.value)} /></div>
        </section>
        <section style={css('align-self:stretch;display:flex;flex-direction:column;gap:8px')}>
          <h2 className="lbl" style={css('font-size:13px;padding-left:14px')}>Cuenta</h2>
          <div className="row" style={css('min-height:54px;padding:0 16px;border-radius:16px;background:rgba(244,236,220,.045);cursor:default')}><span>Google</span><span className="v">Conectada</span></div>
        </section>
        <input ref={camara} hidden type="file" accept="image/*" capture="user" onChange={e => void leer(e.target.files?.[0])} />
        <input ref={galeria} hidden type="file" accept="image/*" onChange={e => void leer(e.target.files?.[0])} />
      </main>
      {hoja && <HojaOpciones titulo="Cambiar foto" cerrar={() => setHoja(false)} opciones={[
        { v: 'camara', texto: 'Hacer foto' }, { v: 'galeria', texto: 'Elegir de la galería' },
        ...(cuenta?.foto ? [{ v: 'google', texto: 'Usar la de Google' }] : []), { v: 'quitar', texto: 'Quitar foto', rojo: true }]}
        elegir={v => v === 'camara' ? camara.current!.click() : v === 'galeria' ? galeria.current!.click() : setFoto(v === 'google' ? cuenta!.foto! : null)} />}
    </Marco>
  )
}

// ---------- Atajos ----------
const ICONO: Record<IconoAtajo, ReactNode> = { mazo: <I.Mazo />, brillo: <I.Brillo />, estrella: <I.EstrellaLinea /> }
const ALTO = 64
export function Atajos() {
  const guardados = useApp(e => e.ajustes.atajos)
  const [arr, setArr] = useState<{ id: string; dy: number; lista: Atajo[] } | null>(null)
  const y0 = useRef(0), lista = arr?.lista ?? guardados
  return (
    <Marco volver="Ajustes" titulo="Atajos">
      <main style={css('position:relative;padding:22px 16px 40px;display:flex;flex-direction:column;gap:10px')}>
        <div style={css('border-radius:16px;background:rgba(244,236,220,.045);overflow:hidden')}>
          {lista.map((a, n) => (
            <div key={a.id} style={{ ...css('position:relative;display:flex;align-items:center;min-height:64px;padding-right:4px'), ...(arr?.id === a.id ? { transform: `translateY(${arr.dy}px)`, zIndex: 2, background: '#2a201c', borderRadius: 12 } : {}) }}>
              <button onClick={() => abrir({ p: 'atajo', id: a.id })} style={css('flex:1;min-width:0;display:flex;align-items:center;gap:14px;min-height:64px;padding:0 0 0 14px;border:0;background:none;color:#f4ecdc;text-align:left;cursor:pointer')}>
                <span style={css(CAJITA)}>{ICONO[a.icono]}</span>
                <span style={css('flex:1;min-width:0;display:flex;flex-direction:column;gap:3px')}>
                  <span style={css("display:flex;align-items:center;gap:8px;font:500 16px 'Inter',sans-serif")}>{a.nombre}{a.porDefecto && <span className="tag gold" style={css('height:18px;font-size:10px;padding:0 6px')}>Por defecto</span>}</span>
                  <span style={css("font:400 13px 'Inter',sans-serif;color:#b5a893;white-space:nowrap;overflow:hidden;text-overflow:ellipsis")}>{resumen(a)}</span>
                </span>
                <span style={css('color:#8f8473')}><I.Derecha /></span>
              </button>
              <span aria-label={`Mover ${a.nombre}`} role="button" tabIndex={0} data-arrastra style={css('width:44px;height:44px;display:grid;place-items:center;touch-action:none;cursor:grab')}
                onKeyDown={e => {
                  const m = e.key === 'ArrowUp' ? n - 1 : e.key === 'ArrowDown' ? n + 1 : -1
                  if (m < 0 || m >= lista.length) return
                  const l = [...lista]; l.splice(m, 0, l.splice(n, 1)[0]); guardarAjustes({ atajos: l })
                }}
                onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); y0.current = e.clientY; setArr({ id: a.id, dy: 0, lista }) }}
                onPointerMove={e => {
                  if (arr?.id !== a.id) return
                  let dy = e.clientY - y0.current; const l = [...arr.lista], de = l.findIndex(x => x.id === a.id), a2 = de + Math.sign(dy)
                  if (Math.abs(dy) > ALTO / 2 && l[a2]) { l.splice(a2, 0, l.splice(de, 1)[0]); y0.current += Math.sign(dy) * ALTO; dy -= Math.sign(dy) * ALTO }
                  setArr({ id: a.id, dy, lista: l })
                }}
                onPointerUp={() => { if (arr) guardarAjustes({ atajos: arr.lista }); setArr(null) }} onPointerCancel={() => setArr(null)}>
                <I.Mover color="#8f8473" />
              </span>
              {n < lista.length - 1 && raya}
            </div>
          ))}
        </div>
      </main>
    </Marco>
  )
}

const ESTADOS: [EstadoSerieFiltro, string][] = [['sin_empezar', 'Sin empezar'], ['a_medias', 'A medias'], ['al_dia', 'Al día']]
export function EditorFiltros({ f, cambiar }: { f: FiltrosAtajo; cambiar: (f: FiltrosAtajo) => void }) {
  const alternar = <T,>(l: T[], v: T) => l.includes(v) ? l.filter(x => x !== v) : [...l, v]
  const genero = (lado: 'generosIn' | 'generosOut', otro: 'generosIn' | 'generosOut') => GENEROS.map(g => (
    // Un género no puede entrar y estar fuera a la vez.
    <Chip key={g} on={f[lado].includes(g)} fuera={lado === 'generosOut'} onClick={() => cambiar({ ...f, [lado]: alternar(f[lado], g), [otro]: f[otro].filter(x => x !== g) })}>{g}</Chip>))
  const uno = (campo: 'durMaxPeli' | 'durMaxEpisodio' | 'notaMin', ops: [number, string][]) => [...ops, [null, 'Da igual'] as const].map(([v, n]) => <Chip key={n} on={f[campo] === v} onClick={() => cambiar({ ...f, [campo]: v })}>{n}</Chip>)
  return <>
    <Grupo peq titulo="Géneros que entran">{genero('generosIn', 'generosOut')}</Grupo>
    <Grupo peq titulo="Géneros fuera">{genero('generosOut', 'generosIn')}</Grupo>
    <Grupo peq titulo="Duración de pelis">{uno('durMaxPeli', DURACIONES.map(d => [d, `< ${durChip(d)}`]))}</Grupo>
    <Grupo peq titulo="Duración de episodios">{uno('durMaxEpisodio', DUR_EPISODIO.map(d => [d, `≤ ${d} min`]))}</Grupo>
    <Grupo peq titulo="Nota mínima">{uno('notaMin', NOTAS.map(n => [n, `${n}+`]))}</Grupo>
    <Grupo peq titulo="Series">{ESTADOS.map(([v, n]) => <Chip key={v} on={f.estadosSerie.includes(v)} onClick={() => cambiar({ ...f, estadosSerie: alternar(f.estadosSerie, v) })}>{n}</Chip>)}</Grupo>
  </>
}

export function EditarAtajo({ id }: { id: string }) {
  const atajos = useApp(e => e.ajustes.atajos)
  const [a, setA] = useState(() => atajos.find(x => x.id === id)!)
  return (
    <Marco volver="Atajos" titulo={
      <label style={css('display:flex;align-items:center;gap:12px;padding:0 8px')}>
        <span style={css(CAJITA)}>{ICONO[a.icono]}</span><span className="sr">Nombre del atajo</span>
        <input value={a.nombre} maxLength={18} onChange={e => setA({ ...a, nombre: e.target.value })} style={css("flex:1;min-width:0;background:none;border:0;outline:0;padding:0;font-family:'Limelight',serif;font-size:38px;color:#f4ecdc")} />
        <span style={css('color:#8f8473')}><I.Lapiz t={18} /></span>
      </label>} pie={
      <div style={css('position:absolute;left:0;right:0;bottom:0;padding:40px 20px calc(var(--sab) + 34px);display:flex;flex-direction:column;gap:4px;background:linear-gradient(180deg,rgba(12,9,9,0),#0c0909 40%)')}>
        <span className="glow g"><button className="btn gold" disabled={!a.nombre.trim()} onClick={() => { guardarAjustes({ atajos: atajos.map(x => x.id === id ? { ...a, nombre: a.nombre.trim() } : x) }); cerrar() }} style={css('height:56px')}>Guardar</button></span>
        <button className="btn text" onClick={() => setA(ATAJOS.find(x => x.id === id)!)} style={css('height:44px;font-size:14px;color:#b5a893')}>Restablecer</button>
      </div>}>
      <main style={css('position:relative;padding:26px 20px calc(var(--sab) + 190px);display:flex;flex-direction:column;gap:28px')}><EditorFiltros f={a.filtros} cambiar={filtros => setA({ ...a, filtros })} /></main>
    </Marco>
  )
}
