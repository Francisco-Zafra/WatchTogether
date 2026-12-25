import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Estado, Heredero, Item, Tipo } from '../lib/tipos'
import { nombreDe, useApp, useUsuarios } from '../lib/almacen'
import { cerrarAviso } from '../lib/acciones'
import { abrir, irPestaña, useCapa, usePestaña } from '../lib/nav'
import { chipsDe, ESTADOS_POR_PESTAÑA, DURACIONES, NOTAS, ORDENES, ordenar, pasaFiltros, SIN_FILTROS, TEMPS, type Filtros, type Orden } from '../lib/filtros'
import { avisosDe, dejadaEn, emitidas, herederoDe, HEREDEROS, nombreHeredero, NOMBRE_ESTADO, personasQueVieron, proximo, temporadaNueva, vistasEmitidas, type Aviso } from '../lib/series'
import { año, durChip, duracion, plano, unir } from '../lib/formato'
import { Avatar, Chip, Fallo, Grupo, Hoja, HojaOpciones, navegarPestañas, Nota, Poster } from '../ui/base'
import { Calendario, Cartas, Claqueta, Engranaje, Equis, Estrella, Filtro, Lupa, Mas, Ojo, Ordenar, Tele } from '../ui/iconos'
import { css } from '../ui/css'

const PESTAÑAS: [Estado, string][] = [['pendiente', 'Pendientes'], ['viendo', 'Viendo'], ['vista', 'Vistas'], ['futuro', 'A futuro'], ['herederos', 'Herederos']]
const PESTAÑAS_PELI = PESTAÑAS.filter(([estado]) => estado !== 'viendo')

export function Principal() {
  const tipo = usePestaña()
  // Cada lado recuerda su pestaña, sus filtros y su orden.
  return <>
    <Lista key="movie" tipo="movie" visible={tipo === 'movie'} />
    <Lista key="tv" tipo="tv" visible={tipo === 'tv'} />
    <Barra tipo={tipo} />
  </>
}

function Lista({ tipo, visible }: { tipo: Tipo; visible: boolean }) {
  const items = useApp(e => e.items), sinRed = useApp(e => e.sinRed)
  const [pestaña, setPestaña] = useState<Estado>('pendiente')
  const [filtrosGuardados, setFiltrosGuardados] = useState(SIN_FILTROS)
  const pestañas = tipo === 'movie' ? PESTAÑAS_PELI : PESTAÑAS, estados = ESTADOS_POR_PESTAÑA[pestaña]
  const filtros = useMemo(() => ({
    ...filtrosGuardados,
    vistaSoloPor: pestaña === 'vista' ? filtrosGuardados.vistaSoloPor : null,
    estados: filtrosGuardados.estados.filter(e => estados.some(([v]) => v === e)),
  }), [pestaña, filtrosGuardados, estados])
  const cambiarFiltros = (nuevos: Filtros) => setFiltrosGuardados(previos => ({
    ...nuevos,
    vistaSoloPor: pestaña === 'vista' ? nuevos.vistaSoloPor : previos.vistaSoloPor,
    estados: [...previos.estados.filter(e => !estados.some(([v]) => v === e)), ...nuevos.estados],
  }))
  const [orden, setOrden] = useState<Orden>(() => (localStorage.getItem(`orden_${tipo}`) as Orden | null) ?? 'Recientes')
  const [hoja, setHoja] = useState<'filtros' | 'orden' | null>(null)
  const todos = useMemo(() => items?.filter(i => i.tipo === tipo) ?? null, [items, tipo])
  // Buscando, los filtros esperan y los números de las pestañas cuentan lo encontrado.
  const [texto, setTexto] = useState<string | null>(null), q = plano(texto?.trim() ?? '')
  const mios = useMemo(() => todos && q ? todos.filter(i => plano(i.titulo).includes(q) || plano(i.tituloOriginal).includes(q)) : todos, [todos, q])
  // Si lo que buscas está en otra pestaña, te lleva.
  useEffect(() => { if (q && mios?.length && !mios.some(i => i.estado === pestaña)) setPestaña(pestañas.find(([e]) => mios.some(i => i.estado === e))![0]) }, [q])
  const [heredero, setHeredero] = useState<Heredero | null>(null), deEdad = pestaña === 'herederos' && !q ? heredero : null
  const enPestaña = useMemo(() => mios?.filter(i => i.estado === pestaña && (!deEdad || herederoDe(i) === deEdad)) ?? null, [mios, pestaña, deEdad])
  const lista = useMemo(() => enPestaña && ordenar(q ? enPestaña : enPestaña.filter(i => pasaFiltros(i, filtros)), orden), [enPestaña, filtros, orden, q])
  const chips = chipsDe(filtros, nombreDe)
  const serie = tipo === 'tv', color = serie ? '224,182,90,.14' : '200,40,60,.16'

  return (
    <div className="scr capa" style={{ display: visible ? undefined : 'none' }}>
      <div className="scroll funde">
        {todos?.length !== 0 && <div className="halo"><div style={css(`position:absolute;left:-80px;top:-120px;width:560px;height:380px;background:radial-gradient(closest-side,rgba(${color}),rgba(${color.replace(/,[^,]*$/, ',0')}));pointer-events:none`)} /></div>}
        <header className="cab" style={css('position:relative;z-index:2;padding:58px 20px 0;display:flex;flex-direction:column;gap:6px')}>
          <div style={css('display:flex;align-items:flex-end;justify-content:space-between')}>
            <div style={css('display:flex;flex-direction:column;gap:2px')}>
              <span className="eyebrow">En cartel</span>
              <h1 className="deco" style={css('margin:0;font-size:40px;line-height:1;color:#f4ecdc;text-shadow:0 0 24px rgba(224,182,90,.25)')}>{serie ? 'Series' : 'Pelis'}</h1>
            </div>
            <div style={css('display:flex;gap:10px')}>
              <button className="ib red" aria-label="Añadir" onClick={() => abrir({ p: 'anadir' })}><Mas /></button>
              <button className="ib" aria-label="Ajustes" onClick={() => abrir({ p: 'ajustes' })}><Engranaje /></button>
            </div>
          </div>
          <div role="tablist" className="fila" aria-label="Estado" onKeyDown={navegarPestañas} style={css(`display:flex;gap:${tipo === 'tv' ? 'clamp(9px,calc(22vw - 70px),26px)' : '26px'};margin:8px -20px 0;padding:0 20px;scroll-padding:0 20px;white-space:nowrap`)}>
            {pestañas.map(([e, n]) => (
              <button key={e} className={`tab tap${e === pestaña ? ' on' : ''}`} role="tab" aria-selected={e === pestaña} tabIndex={e === pestaña ? 0 : -1} style={css('flex:none')} onClick={ev => { setPestaña(e); ev.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' }) }}>
                {n}<small>{mios?.filter(i => i.estado === e).length ?? ''}</small>
              </button>
            ))}
          </div>
        </header>
        {sinRed && <p role="status" style={css("position:relative;z-index:2;margin:0;padding:8px 20px 0;font:500 12px 'Inter',sans-serif;color:#b5a893")}>Sin conexión · datos guardados</p>}
        <Avisos />
        {lista === null ? <Fantasmas /> : todos!.length === 0 ? <Vacio boton /> : <>
          {pestaña === 'herederos' && !q && <div role="group" aria-label="Para qué edad" className="fila" style={css('position:relative;z-index:2;gap:8px;padding:14px 20px 6px;margin-bottom:-6px')}>
            {([[null, 'Todas'], ...HEREDEROS] as [Heredero | null, string][]).map(([v, n]) => <Chip key={n} simple on={heredero === v} onClick={() => setHeredero(v)}>{n}<small>{todos!.filter(i => i.estado === 'herederos' && (!v || herederoDe(i) === v)).length}</small></Chip>)}
          </div>}
          <div style={css('position:relative;z-index:2;display:flex;align-items:center;gap:8px;padding:14px 20px 0')}>
            {texto !== null ? <Buscador texto={texto} cambiar={setTexto} cerrar={() => setTexto(null)} /> : <div className="fila" style={css('flex:1;gap:8px;min-width:0;margin:-6px 0;padding:6px 0')}>
              <button className="chip" aria-label="Buscar en la lista" onClick={() => setTexto('')} style={css('padding:0 9px')}><Lupa t={16} /></button>
              <button className={`chip${chips.length ? ' on' : ''}`} onClick={() => setHoja('filtros')}><Filtro />Filtros
                {chips.length > 0 && <span style={css("min-width:20px;height:20px;padding:0 6px;border-radius:10px;background:#e0b65a;color:#1a1208;font:700 11px/20px 'Inter',sans-serif;text-align:center")}>{chips.length}</span>}
              </button>
              {chips.map(c => <button key={c.texto} className="chip on" aria-label={`Quitar ${c.texto}`} onClick={() => cambiarFiltros(c.quitar)}>{c.texto}<Equis t={13} g={2.4} /></button>)}
            </div>}
            <button className="chip" aria-label={`Ordenar: ${orden}`} onClick={() => setHoja('orden')} style={css('background:none;padding:0 2px;color:#ddd2bf')}><Ordenar />{orden}</button>
          </div>
          {lista.length === 0 ? q ? <Fallo texto="Sin resultados" /> : <Vacio /> : (
            <main key={pestaña} className="funde" style={css('position:relative;z-index:1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px 16px;padding:18px 20px calc(var(--sab) + 140px)')}>
              {lista.map(i => <Tarjeta key={i.id} i={i} />)}
            </main>
          )}
        </>}
      </div>
      {hoja === 'filtros' && <HojaFiltros tipo={tipo} pestaña={pestaña} base={enPestaña!} filtros={filtros} cambiar={cambiarFiltros} cerrar={() => setHoja(null)} />}
      {hoja === 'orden' && <HojaOpciones titulo="Ordenar" valor={orden} cerrar={() => setHoja(null)} opciones={ORDENES[tipo].map(v => ({ v, texto: v }))}
        elegir={v => { setOrden(v); localStorage.setItem(`orden_${tipo}`, v) }} />}
    </div>
  )
}

function Buscador({ texto, cambiar, cerrar }: { texto: string; cambiar: (t: string) => void; cerrar: () => void }) {
  useCapa(cerrar)
  return (
    <label className="field" style={css('flex:1;min-width:0;height:46px;margin:-6px 0;padding:0 4px 0 14px')}>
      <span className="sr">Buscar en la lista</span><Lupa />
      <input autoFocus value={texto} onChange={e => cambiar(e.target.value)} enterKeyHint="search" autoComplete="off" onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }} />
      <button aria-label="Cerrar búsqueda" onClick={cerrar} style={css('flex:none;width:40px;height:40px;border:0;padding:0;background:none;display:grid;place-items:center;color:#b5a893;cursor:pointer')}>
        <span style={css('width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:rgba(244,236,220,.12)')}><Equis t={12} g={2.4} /></span>
      </button>
    </label>
  )
}

/** En Vistas, el cartel dice quién la ha visto y vuestra nota media. */
function Quien({ i }: { i: Item }) {
  const usuarios = useUsuarios(), vistos = personasQueVieron(i), quien = usuarios.filter(u => vistos.includes(u.uid)), dos = quien.length > 1
  const v = Object.entries(i.valoraciones).filter(([uid]) => !i.personalDe || uid === i.personalDe).map(([, nota]) => nota)
  return (
    <div style={css("position:absolute;left:0;right:0;top:0;height:34px;padding:0 10px;display:flex;align-items:center;justify-content:space-between;border-radius:6px 6px 0 0;background:linear-gradient(180deg,rgba(12,9,9,.92),rgba(12,9,9,.6));font:600 12px 'Inter',sans-serif;color:#f4ecdc")}>
      <span style={css('display:inline-flex;align-items:center;gap:6px')}><span style={css(`display:flex;color:${dos ? '#f1cd77' : '#ddd2bf'}`)}><Ojo t={15} /></span>{dos ? 'Los dos' : quien[0] && `Solo ${quien[0].nombre}`}</span>
      {v.length > 0 && <span style={css('display:inline-flex;align-items:center;gap:3px;color:#f1cd77')}><Estrella />{String(v.reduce((a, b) => a + b) / v.length)}</span>}
    </div>
  )
}

function Tarjeta({ i }: { i: Item }) {
  const usuarios = useUsuarios(), de = usuarios.find(u => u.uid === i.añadidaPor)
  const av = <Avatar u={de} t={22} f={11} />
  if (i.tipo === 'movie') return (
    <button className="tile" onClick={() => abrir({ p: 'ficha', id: i.id })}>
      <Cartel i={i}>{i.duracion && <span className="tag">{duracion(i.duracion)}</span>}</Cartel>
      <div className="tmeta"><div style={css('min-width:0')}><div className="tt">{i.titulo}</div><div className="ty">{unir(año(i.fecha), i.generos[0])}</div></div>{av}</div>
    </button>
  )
  const n = temporadaNueva(i), total = emitidas(i).length, vistas = vistasEmitidas(i), p = i.estado === 'vista' ? null : proximo(i), dejada = i.estadoSerie === 'abandonada'
  return (
    <button className="tile" onClick={() => abrir({ p: 'ficha', id: i.id })}>
      <Cartel i={i} apagada={dejada}>
        {n ? <span className="tag new">Nueva T{n}</span>
          : <span className="tag" style={dejada ? css('background:rgba(244,236,220,.16);color:#ddd2bf') : undefined}>{i.estado === 'futuro' ? 'A futuro' : i.estado === 'herederos' ? 'Herederos' : NOMBRE_ESTADO[i.estadoSerie!]}</span>}
      </Cartel>
      <div className="tmeta"><div className="tt" style={css('min-width:0')}>{i.titulo}</div>{av}</div>
      {total > 0 && <div style={css('display:flex;align-items:center;gap:10px;margin-top:-2px')}>
        <div className="prog" aria-label={`${vistas} de ${total} temporadas vistas`}>{emitidas(i).map(t => <i key={t.numero} className={i.temporadasVistas.includes(t.numero) ? 'on' : ''} />)}</div>
        <span style={css("font:600 12px 'Inter',sans-serif;color:#b5a893")}>T{vistas}/{total}</span>
      </div>}
      {p && <div style={css("display:flex;align-items:center;gap:6px;font:600 12px 'Inter',sans-serif;color:#f1cd77")}><Calendario />{p.corto}</div>}
      {dejada && <div style={css("font:600 12px 'Inter',sans-serif;color:#b5a893")}>La dejasteis en T{dejadaEn(i)}</div>}
    </button>
  )
}
const Cartel = ({ i, children, apagada }: { i: Item; children: ReactNode; apagada?: boolean }) => (
  <div style={css('position:relative')}>
    <Poster t={i} w="100%" h="auto" estilo={`aspect-ratio:167/250;${apagada ? 'filter:grayscale(.7) brightness(.75)' : ''}`} />
    {i.estado === 'vista' && !apagada ? <Quien i={i} /> : <div style={css('position:absolute;left:8px;top:8px;display:flex;gap:5px')}>{i.nota > 0 && <Nota n={i.nota} />}{children}</div>}
    {i.personalDe && <span className="tag gold" style={css('position:absolute;left:8px;bottom:8px')}>Para mí</span>}
    {i.estado === 'herederos' && <span className="tag gold" style={css('position:absolute;left:8px;bottom:8px')}>{nombreHeredero(i)}</span>}
  </div>
)

// ---------- Banner ----------
function Avisos() {
  const items = useApp(e => e.items), cerrados = useApp(e => e.cerrados)
  const avisos = useMemo(() => items && cerrados ? avisosDe(items, cerrados) : [], [items, cerrados])
  const [n, setN] = useState(0)
  const x0 = useRef<number | null>(null), movido = useRef(false)
  if (!avisos.length) return null
  const k = Math.min(n, avisos.length - 1), a: Aviso = avisos[k]
  const pasar = (d: number) => { movido.current = true; setN((k + d + avisos.length) % avisos.length) }
  return (
    <div style={css('position:relative;z-index:2;padding:8px 16px 0')}>
      <div key={a.id} className="banner banner-entra" role="status" style={css('touch-action:pan-y')}
        onPointerDown={e => { x0.current = e.clientX; movido.current = false }}
        onPointerMove={e => { if (x0.current !== null && avisos.length > 1 && Math.abs(e.clientX - x0.current) > 40) { pasar(e.clientX < x0.current ? 1 : -1); x0.current = null } }}
        onPointerUp={() => { x0.current = null }} onPointerCancel={() => { x0.current = null }}
        onClick={() => { if (!movido.current) abrir({ p: 'ficha', id: a.item.id }) }}>
        <Poster t={a.item} w={34} h={51} r={4} />
        <div style={css('flex:1;min-width:0;display:flex;flex-direction:column;gap:3px')}>
          <span style={css("font:700 11px 'Inter',sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#f1cd77")}>{a.arriba}</span>
          <span style={css("font:600 14px/1.3 'Inter',sans-serif;color:#f4ecdc")}>{a.texto}</span>
        </div>
        <span style={css("font:500 11px 'Inter',sans-serif;color:#b5a893;white-space:nowrap")}>{k + 1} de {avisos.length}</span>
        <button className="ib tap" aria-label="Cerrar aviso" style={css('background:none;width:40px;height:40px;color:#ddd2bf')} onClick={e => { e.stopPropagation(); cerrarAviso(a.id) }}><Equis /></button>
      </div>
    </div>
  )
}

// ---------- Filtros ----------
function HojaFiltros({ tipo, pestaña, base, filtros: f, cambiar, cerrar }: { tipo: Tipo; pestaña: Estado; base: Item[]; filtros: Filtros; cambiar: (f: Filtros) => void; cerrar: () => void }) {
  const usuarios = useUsuarios()
  // Solo los géneros que hay en esta pestaña, de más a menos frecuente.
  const generos = useMemo(() => {
    const n = new Map<string, number>(f.generos.map(g => [g, 0]))
    base.forEach(i => i.generos.forEach(g => n.set(g, (n.get(g) ?? 0) + 1)))
    return [...n].sort((a, b) => b[1] - a[1]).map(x => x[0])
  }, [base]) // eslint-disable-line
  const total = base.filter(i => pasaFiltros(i, f)).length
  const alternar = <T,>(l: T[], v: T) => l.includes(v) ? l.filter(x => x !== v) : [...l, v]
  const cosa = tipo === 'tv' ? (total === 1 ? 'serie' : 'series') : (total === 1 ? 'peli' : 'pelis')
  return (
    <Hoja cerrar={cerrar} etiqueta="Filtros" estilo="min-height:min(634px,calc(100% - var(--sat) - 10px))">
      <div style={css('padding:16px 20px 0;display:flex;align-items:center;justify-content:space-between')}>
        <h1 className="deco" style={css('margin:0;font-size:26px;color:#f4ecdc')}>Filtros</h1>
        <button className="btn text tap" onClick={() => cambiar(SIN_FILTROS)} style={css('height:40px;padding:0 4px;font-size:14px;color:#b5a893')}>Limpiar</button>
      </div>
      <div className="scroll-hoja" style={css('flex:1;padding:20px 20px 24px;display:flex;flex-direction:column;gap:24px')}>
        <Grupo titulo="Género">{generos.map(g => <Chip key={g} on={f.generos.includes(g)} onClick={() => cambiar({ ...f, generos: alternar(f.generos, g) })}>{g}</Chip>)}</Grupo>
        {tipo === 'movie' ? (
          <Grupo titulo="Duración">
            {DURACIONES.map(d => <Chip key={d} simple on={f.durMax === d} onClick={() => cambiar({ ...f, durMax: d })}>{`< ${durChip(d)}`}</Chip>)}
            <Chip simple on={f.durMax === null} onClick={() => cambiar({ ...f, durMax: null })}>Da igual</Chip>
          </Grupo>
        ) : <>
          {ESTADOS_POR_PESTAÑA[pestaña].length > 0 && <Grupo titulo="Estado">{ESTADOS_POR_PESTAÑA[pestaña].map(([v, n]) => <Chip key={v} on={f.estados.includes(v)} onClick={() => cambiar({ ...f, estados: alternar(f.estados, v) })}>{n}</Chip>)}</Grupo>}
          <Grupo titulo="Temporadas">{TEMPS.map(([v, n]) => <Chip key={v} on={f.temps.includes(v)} onClick={() => cambiar({ ...f, temps: alternar(f.temps, v) })}>{n}</Chip>)}</Grupo>
        </>}
        <Grupo titulo="Nota">
          {NOTAS.map(n => <Chip key={n} simple on={f.notaMin === n} onClick={() => cambiar({ ...f, notaMin: n })}>{n}+</Chip>)}
          <Chip simple on={f.notaMin === null} onClick={() => cambiar({ ...f, notaMin: null })}>Da igual</Chip>
        </Grupo>
        <Grupo titulo="Añadida por">
          <Chip simple on={f.por === null} onClick={() => cambiar({ ...f, por: null })}>Los dos</Chip>
          {usuarios.map(u => <Chip key={u.uid} simple on={f.por === u.uid} onClick={() => cambiar({ ...f, por: u.uid })}>{u.nombre}</Chip>)}
        </Grupo>
        {pestaña === 'vista' && <Grupo titulo="Visto por">
          {usuarios.map(u => <Chip key={u.uid} simple on={f.vistaSoloPor === u.uid} onClick={() => cambiar({ ...f, vistaSoloPor: u.uid })}>Solo {u.nombre}</Chip>)}
          <Chip simple on={f.vistaSoloPor === null} onClick={() => cambiar({ ...f, vistaSoloPor: null })}>Da igual</Chip>
        </Grupo>}
      </div>
      <div style={css('flex:none;padding:0 20px calc(var(--sab) + 34px)')}><span className="glow g"><button className="btn gold" onClick={cerrar} style={css('height:56px')}>Ver {total} {cosa}</button></span></div>
    </Hoja>
  )
}

// ---------- Vacío y carga ----------
function Vacio({ boton }: { boton?: boolean }) {
  return (
    <main style={css(`position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;text-align:center;padding:${boton ? 96 : 60}px 36px 140px;gap:18px`)}>
      <div style={css('position:relative')}>
        <div style={css('position:absolute;left:128px;top:12px;width:220px;height:120px;background:linear-gradient(90deg,rgba(244,236,220,.05),rgba(244,236,220,0));clip-path:polygon(0 40%,100% 0,100% 100%,0 60%)')} />
        <svg width="150" height="120" viewBox="0 0 150 120" fill="none" stroke="#6f6556" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="45" cy="30" r="20" /><circle cx="45" cy="30" r="5" /><circle cx="92" cy="30" r="16" /><circle cx="92" cy="30" r="4" />
          <path d="M45 10v-0M33 24l7 4M57 24l-7 4M45 50v-6" /><rect x="24" y="54" width="86" height="38" rx="6" />
          <path d="M110 64l18-8v34l-18-8" /><path d="M38 92l-8 20M96 92l8 20M67 92v20" /><circle cx="44" cy="73" r="3" /><path d="M58 73h34" />
        </svg>
      </div>
      <h2 className="deco" style={css('margin:10px 0 0;font-size:32px;line-height:1.1;color:#f4ecdc')}>La sala está vacía</h2>
      {boton && <span className="glow r" style={css('margin-top:12px')}><button className="btn red" onClick={() => abrir({ p: 'anadir' })} style={css('margin-top:12px')}><Mas t={20} />Añadir la primera</button></span>}
    </main>
  )
}
const Fantasmas = () => (
  <main aria-busy="true" aria-label="Cargando" style={css('display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px 16px;padding:66px 20px 140px')}>
    {[0, 1, 2, 3].map(n => <div key={n} style={css('display:flex;flex-direction:column;gap:10px')}>
      <div className="fantasma" style={css('aspect-ratio:167/250;border-radius:6px')} /><div className="fantasma" style={css('height:14px;width:75%;border-radius:4px')} /><div className="fantasma" style={css('height:12px;width:50%;border-radius:4px')} />
    </div>)}
  </main>
)

function Barra({ tipo }: { tipo: Tipo }) {
  const Lado = ({ t, n, children }: { t: Tipo; n: string; children: ReactNode }) => (
    <button className={`navi${tipo === t ? ' on' : ''}`} aria-current={tipo === t ? 'page' : undefined} onClick={() => irPestaña(t)} style={css('border:0;background:none;padding:0;cursor:pointer')}>{children}<span>{n}</span></button>
  )
  return (
    <nav className="nav" aria-label="Principal" style={css('padding-bottom:calc(var(--sab) + 28px);height:calc(var(--sab) + 116px);pointer-events:none')}>
      <span style={css('pointer-events:auto')}><Lado t="movie" n="Pelis"><Claqueta /></Lado></span>
      <button className="swipe" aria-label="Empezar swipe" onClick={() => abrir({ p: 'swipe' })} style={css('border:0;background:none;padding:0;cursor:pointer;pointer-events:auto')}>
        <span className="tw"><span className="ticket" style={css('width:92px;height:62px')}><Cartas /></span></span><span className="swl">Swipe</span>
      </button>
      <span style={css('pointer-events:auto')}><Lado t="tv" n="Series"><Tele /></Lado></span>
    </nav>
  )
}
