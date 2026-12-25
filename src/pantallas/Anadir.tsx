import { useEffect, useRef, useState } from 'react'
import type { Destino, Heredero, Tipo, Titulo } from '../lib/tipos'
import { avisar, useApp } from '../lib/almacen'
import { añadir } from '../lib/acciones'
import { cerrar } from '../lib/nav'
import { idPersonal } from '../lib/lista'
import { buscar, detalle, type Resultado } from '../lib/tmdb'
import { año, duracion, nota as fNota, unir } from '../lib/formato'
import { emitidas, HEREDEROS } from '../lib/series'
import { Chip, Fallo, Hoja, navegarPestañas, NOMBRE_TIPO, Poster } from '../ui/base'
import { Entrada, Equis, Estrella, Lapiz, Lupa, Mas, Visto } from '../ui/iconos'
import { css } from '../ui/css'

const detalles = new Map<string, Promise<Titulo>>()
interface Borrador { texto: string; filtro: Tipo | null; elegido: string | null; nota: string; destino: Destino; heredero: Heredero }
const SIN_TITULO = { elegido: null, nota: '', destino: 'compartida', heredero: 'indefinido' } as const
const SIN_BORRADOR: Borrador = { texto: '', filtro: null, ...SIN_TITULO }
function pedirDetalle(r: Resultado) {
  let p = detalles.get(r.id)
  if (!p) { p = detalle(r.tipo, r.tmdbId); detalles.set(r.id, p); p.catch(() => detalles.delete(r.id)) }
  return p
}

export function Anadir() {
  const uid = useApp(e => e.cuenta?.uid), clave = `borrador-anadir-${uid}`
  const [borrador, setBorrador] = useState<Borrador>(() => {
    try { return { ...SIN_BORRADOR, ...JSON.parse(sessionStorage.getItem(clave) ?? '{}') } } catch { return SIN_BORRADOR }
  })
  const { texto, filtro, elegido, nota, destino, heredero } = borrador
  const [res, setRes] = useState<Resultado[] | null>(null), [estado, setEstado] = useState<'quieto' | 'buscando' | 'fallo'>('quieto')
  const campo = useRef<HTMLInputElement>(null)
  useEffect(() => { sessionStorage.setItem(clave, JSON.stringify(borrador)) }, [clave, borrador])
  const cambiarTexto = (nuevo: string) => setBorrador(b => ({ ...b, ...SIN_TITULO, texto: nuevo }))

  useEffect(() => {
    const q = texto.trim(), c = new AbortController()
    if (q.length < 2) { setRes(null); setEstado('quieto'); return }
    setEstado('buscando')
    const t = setTimeout(() => {
      buscar(q, c.signal).then(r => { setRes(r); setEstado('quieto') }, e => { if (!c.signal.aborted) { console.error(e); setEstado('fallo') } })
    }, 300)
    return () => { clearTimeout(t); c.abort() }
  }, [texto])

  const lista = res?.filter(r => !filtro || r.tipo === filtro)
  return (
    <Hoja cerrar={cerrar} etiqueta="Añadir a la cartelera" estilo="top:calc(var(--sat) + 10px);max-height:none">
      <div style={css('flex:none;padding:18px 20px 0;display:flex;flex-direction:column;gap:16px')}>
        <div style={css('display:flex;align-items:center;justify-content:space-between')}>
          <h1 className="deco" style={css('margin:0;font-size:26px;color:#f4ecdc')}>Añadir a la cartelera</h1>
          <button aria-label="Cerrar" onClick={cerrar} style={css('flex:none;width:44px;height:44px;border:0;padding:0;background:none;display:grid;place-items:center;color:#ddd2bf;cursor:pointer')}>
            <span style={css('width:32px;height:32px;border-radius:50%;display:grid;place-items:center;background:rgba(244,236,220,.08)')}><Equis t={16} g={2.2} /></span>
          </button>
        </div>
        <label className="field" style={css('height:46px;padding:0 4px 0 14px')}>
          <span className="sr">Buscar en TMDB</span><Lupa />
          <input ref={campo} data-foco-inicial value={texto} onChange={e => cambiarTexto(e.target.value)} enterKeyHint="search" autoComplete="off" />
          {texto && <button aria-label="Borrar búsqueda" onClick={() => { cambiarTexto(''); campo.current?.focus() }} style={css('flex:none;width:40px;height:40px;border:0;padding:0;background:none;display:grid;place-items:center;color:#b5a893;cursor:pointer')}>
            <span style={css('width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:rgba(244,236,220,.12)')}><Equis t={12} g={2.4} /></span>
          </button>}
        </label>
        <div role="tablist" aria-label="Tipo de título" onKeyDown={navegarPestañas} style={css('display:flex;gap:22px')}>
          {([[null, 'Todo'], ['movie', 'Pelis'], ['tv', 'Series']] as const).map(([v, n]) => (
            <button key={n} className={`tab tap${filtro === v ? ' on' : ''}`} role="tab" aria-selected={filtro === v} tabIndex={filtro === v ? 0 : -1} onClick={() => setBorrador(b => ({ ...b, filtro: v }))}>{n}</button>
          ))}
        </div>
      </div>
      <div className="scroll-hoja" style={css('flex:1;padding:8px 10px calc(var(--sab) + 24px);display:flex;flex-direction:column;gap:16px')}>
        {estado === 'fallo' ? <Fallo texto="No se ha podido buscar" />
          : !res && estado === 'buscando' ? [0, 1, 2, 3].map(n => (
            <div key={n} style={css('display:flex;gap:14px;align-items:center;padding:0 10px')}>
              <div className="fantasma" style={css('width:56px;height:84px;border-radius:4px')} /><div className="fantasma" style={css('height:16px;flex:1;border-radius:4px')} />
            </div>))
          : lista?.length === 0 ? <Fallo texto="Sin resultados" />
          : lista?.map(r => <Fila key={r.id} r={r} abierto={elegido === r.id} nota={nota} destino={destino} heredero={heredero}
            elegir={() => setBorrador(b => b.elegido === r.id ? b : { ...b, ...SIN_TITULO, elegido: r.id })}
            editar={cambio => setBorrador(b => ({ ...b, ...cambio }))}
            acabar={() => setBorrador(b => b.elegido === r.id ? { ...b, ...SIN_TITULO } : b)} />)}
      </div>
    </Hoja>
  )
}

const CIRCULO = 'border-radius:50%;display:grid;place-items:center;'
function Fila({ r, abierto, nota, destino, heredero, elegir, editar, acabar }: {
  r: Resultado; abierto: boolean; nota: string; destino: Destino; heredero: Heredero; elegir: () => void; editar: (cambio: Partial<Pick<Borrador, 'nota' | 'destino' | 'heredero'>>) => void; acabar: () => void
}) {
  const items = useApp(e => e.items)
  const compartida = items?.some(i => i.id === r.id), personal = items?.some(i => i.id === idPersonal(r.id))
  const ya = compartida || personal
  const [t, setT] = useState<Titulo | null>(null), [fallo, setFallo] = useState(false), [ocupado, setOcupado] = useState(false)
  const caja = useRef<HTMLDivElement>(null)
  // Duración y temporadas solo vienen en el detalle: se pide cuando la fila se ve.
  useEffect(() => {
    let vivo = true
    const o = new IntersectionObserver(e => { if (e[0].isIntersecting) { o.disconnect(); pedirDetalle(r).then(x => { if (vivo) setT(x) }, () => {}) } })
    o.observe(caja.current!); return () => { vivo = false; o.disconnect() }
  }, [r])
  const dura = t && (r.tipo === 'movie' ? duracion(t.duracion) : `${emitidas(t).length || t.temporadas.length} temp.`)
  const activo = abierto && !ya, serie = r.tipo === 'tv'
  const guardar = async () => {
    if (ocupado || ya || !items) return
    setOcupado(true); setFallo(false)
    try {
      if (!await añadir(await pedirDetalle(r), nota, destino, heredero)) avisar('Ya está en cartel')
      acabar()
    }
    catch { setFallo(true) } finally { setOcupado(false) }
  }
  return (
    <div ref={caja} style={css(activo ? 'background:radial-gradient(140% 120% at 0% 0%,rgba(200,40,60,.18),rgba(200,40,60,0) 70%);border-radius:16px;padding:10px;display:flex;flex-direction:column;gap:12px' : 'padding:0 10px;display:flex;flex-direction:column;gap:12px')}>
      <div style={css('display:flex;gap:14px;align-items:center')} onClick={() => { if (!ya) elegir() }}>
        <Poster t={r} w={56} h={84} r={4} />
        <div style={css('flex:1;min-width:0;display:flex;flex-direction:column;gap:5px')}>
          <span style={css(`align-self:flex-start;font:700 10px 'Inter',sans-serif;letter-spacing:.12em;text-transform:uppercase;padding:4px 7px;border-radius:4px;${serie ? 'background:rgba(224,182,90,.18);color:#f1cd77' : 'background:rgba(244,236,220,.1);color:#ddd2bf'}`)}>{NOMBRE_TIPO[r.tipo]}</span>
          <span style={css("font:600 16px 'Inter',sans-serif;color:#f4ecdc")}>{r.titulo}</span>
          <span style={css("display:flex;align-items:center;gap:5px;font:500 13px 'Inter',sans-serif;color:#b5a893")}>
            {unir(año(r.fecha), dura)}{r.nota > 0 && <>{(r.fecha || dura) && ' · '}<Estrella />{fNota(r.nota)}</>}
          </span>
          {ya && <span style={css("font:600 13px 'Inter',sans-serif;color:#f1cd77")}>{compartida ? 'En la lista compartida' : 'En tu lista personal'}</span>}
          {fallo && <span role="alert" style={css("font:600 13px 'Inter',sans-serif;color:#ff9b9b")}>No se ha podido añadir</span>}
        </div>
        {ya ? <span style={css('flex:none;width:44px;display:grid;place-items:center;color:#e0b65a')}><Entrada /></span>
          : activo ? <span aria-hidden="true" style={css('flex:none;width:44px;height:44px;display:grid;place-items:center')}><span style={css(CIRCULO + 'width:28px;height:28px;background:#c8283c;color:#fff')}><Visto t={15} g={2.8} /></span></span>
          : <button aria-label={`Añadir ${r.titulo}`} style={css('flex:none;width:44px;height:44px;border:0;padding:0;background:none;display:grid;place-items:center;cursor:pointer;color:#ddd2bf')}><span style={css(CIRCULO + 'width:32px;height:32px;background:rgba(244,236,220,.08)')}><Mas t={16} /></span></button>}
      </div>
      {activo && (
        <form onSubmit={e => { e.preventDefault(); void guardar() }} style={css('padding:2px 0 0;display:flex;flex-direction:column;gap:8px')}>
          <div role="group" aria-label="Lista" style={css('display:flex;flex-wrap:wrap;gap:8px')}>
            <Chip simple on={destino === 'compartida'} onClick={() => editar({ destino: 'compartida' })}>Para los dos</Chip>
            <Chip simple on={destino === 'personal'} onClick={() => editar({ destino: 'personal' })}>Para mí</Chip>
            <Chip simple on={destino === 'futuro'} onClick={() => editar({ destino: 'futuro' })}>A futuro</Chip>
            <Chip simple on={destino === 'herederos'} onClick={() => editar({ destino: 'herederos' })}>Herederos</Chip>
          </div>
          {destino === 'herederos' && <div role="group" aria-label="Para qué edad" style={css('display:flex;flex-wrap:wrap;gap:8px')}>
            {HEREDEROS.map(([v, n]) => <Chip key={v} simple on={heredero === v} onClick={() => editar({ heredero: v })}>{n}</Chip>)}
          </div>}
          <label className="field" style={css('height:44px;padding:0 5px 0 14px;gap:8px')}>
            <span className="sr">Nota opcional</span><Lapiz t={16} g={1.8} />
            <input value={nota} maxLength={280} placeholder="Nota opcional" onChange={e => editar({ nota: e.target.value })} style={css('font-size:15px')} />
            <button type="submit" disabled={ocupado || !items} className="tap" style={css("flex:none;height:34px;padding:0 14px;border:0;border-radius:17px;background:#a3162b;color:#fff;font:600 14px 'Inter',sans-serif;cursor:pointer")}>Añadir</button>
          </label>
        </form>
      )}
    </div>
  )
}
