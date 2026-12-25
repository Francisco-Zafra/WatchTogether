import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { Estado, EstadoSerie, Item, Proveedor, Titulo } from '../lib/tipos'
import { avisar, intentar, nombreDe, refrescar, useApp, useOtro, useUsuarios, yo } from '../lib/almacen'
import { aFuturo, aHerederos, añadir, borrar, dejarPeliPendiente, dejarselaA, escribirNota, estadoSerie, marcarTemporada, marcarVista, moverDeLista, verJuntos } from '../lib/acciones'
import { abrir } from '../lib/nav'
import { imagen } from '../lib/tmdb'
import { aFecha, año, DIA, diaCorto, diasHasta, diaSemana, duracion, inicial, iniciales, nota as fNota, unir, tamTitulo } from '../lib/formato'
import { apartada, codigoEpisodio, emitidas, herederoDe, HEREDEROS, nombreHeredero, NOMBRE_ESTADO, proximo, siguienteTemporada, temporadaNueva, vistaSolo } from '../lib/series'
import { Avatar, Bocadillo, HojaOpciones, Poster, useDeslizarCerrar } from '../ui/base'
import { HojaVista } from '../ui/HojaVista'
import { Abajo, Calendario, Derecha, Entrada, Estrella, Globo, Lapiz, Lugar, Mas, Mazo, Ojo, Papelera, Play, Puntos, Visto } from '../ui/iconos'
import { css } from '../ui/css'

export const verTrailer = (clave: string) => window.open(`https://www.youtube.com/watch?v=${clave}`, '_blank', 'noopener')

export function Fondo({ t, alto = 470 }: { t: Titulo; alto?: number }) {
  return (
    <div aria-hidden="true" style={css(`position:absolute;left:0;right:0;top:0;height:${alto}px;overflow:hidden`)}>
      {(t.fondo ?? t.poster) && <img src={imagen(t.fondo ?? t.poster, 'w780')!} alt="" style={css('width:100%;height:100%;object-fit:cover;object-position:50% 20%;filter:saturate(1.05);display:block')} />}
      <div style={css('position:absolute;inset:0;background:linear-gradient(180deg,rgba(12,9,9,.45) 0%,rgba(12,9,9,0) 22%,rgba(12,9,9,.35) 50%,rgba(12,9,9,.92) 82%,#0c0909 100%)')} />
    </div>
  )
}

const ENCENDIDO = 'box-shadow:0 0 0 1.5px #e0b65a,0 0 16px rgba(224,182,90,.4);color:#f1cd77;'
const REDONDO = 'background:rgba(12,9,9,.55);backdrop-filter:blur(8px);pointer-events:auto'
const ENLACE = "align-self:flex-start;border:0;background:none;padding:0;font:600 14px 'Inter',sans-serif;color:#f1cd77;cursor:pointer;"
const ESTADO_PELI = { pendiente: 'Pendiente', viendo: 'Viendo', vista: 'Vista', futuro: 'A futuro', herederos: 'Herederos' }

/** `suelto` sirve para mirar una sugerencia que aún no está en vuestra lista. */
export function Ficha({ id, suelto, alCerrar }: { id: string; suelto?: Titulo; alCerrar: () => void }) {
  const item = useApp(e => e.items?.find(i => i.id === id))
  const cargada = useApp(e => e.items !== null)
  const t: Titulo | undefined = item ?? suelto
  const caja = useRef<HTMLDivElement>(null)
  const [globo, setGlobo] = useState<'donde' | 'notas' | 'opciones' | null>(null), [hoja, setHoja] = useState<'estado' | 'heredero' | 'borrar' | 'privatizar' | 'paraTi' | null>(null), otro = useOtro()
  const [moviendo, setMoviendo] = useState(false)
  useDeslizarCerrar(caja, alCerrar)
  useEffect(() => { if (item) void refrescar(item, 7 * DIA) }, [id, !!item])
  // Si el otro la borra mientras la miras, se cierra sola.
  useEffect(() => { if (cargada && !t) alCerrar() }, [cargada, !t, alCerrar])
  if (!t) return <div ref={caja} />
  const serie = t.tipo === 'tv', n = item ? temporadaNueva(item) : null
  const estado = item && (serie && !apartada(item) ? NOMBRE_ESTADO[item.estadoSerie!] : ESTADO_PELI[item.estado])
  const estadoLargo = item?.estado === 'herederos' ? unir(estado, nombreHeredero(item)) : estado
  const solo = item ? vistaSolo(item) : null
  const temps = emitidas(t).length || t.temporadas.length
  const notas = item?.personalDe ? Number(!!item.notas[item.personalDe]) : Object.keys(item?.notas ?? {}).length
  const elegir = (accion: 'estado' | 'borrar' | 'privatizar' | 'paraTi') => { setGlobo(null); setHoja(accion) }
  const mover = async () => {
    if (!item || moviendo) return
    setGlobo(null); setMoviendo(true)
    try {
      const movido = await moverDeLista(item)
      avisar(movido ? item.personalDe ? 'Movida a Para los dos' : 'Movida a Para mí' : 'La lista ha cambiado. Vuelve a abrir la ficha')
    } catch { avisar('No se ha podido mover') } finally { setMoviendo(false) }
  }
  const aparte = item?.personalDe ? [] : (['futuro', 'herederos'] as const).map(v => ({ v, texto: ESTADO_PELI[v] }))
  const paraTi = async () => {
    if (!item || !otro || moviendo) return
    setMoviendo(true)
    try { avisar(await dejarselaA(item, otro.uid) ? `Ahora está en la lista de ${otro.nombre}` : 'La lista ha cambiado. Vuelve a abrir la ficha') }
    catch { avisar(`No se ha podido. Puede que ${otro.nombre} ya la tenga en su lista`) } finally { setMoviendo(false) }
  }

  return (
    <div ref={caja} className="scr capa sube">
      <div className="scroll">
        <Fondo t={t} />
        <section style={css('position:relative;z-index:2;padding:calc(var(--sat) + 246px) 20px 0;display:flex;gap:16px;align-items:flex-end')}>
          <Poster t={t} w={112} h={168} estilo="box-shadow:0 20px 40px rgba(0,0,0,.8),0 0 0 1px rgba(255,240,220,.08)" />
          <div style={css('display:flex;flex-direction:column;gap:8px;min-width:0;padding-bottom:4px')}>
            {serie && estado && <div style={css('display:flex;gap:6px')}><span className="tag" style={css('background:rgba(244,236,220,.12)')}>{estadoLargo}</span>{n && <span className="tag new">Nueva T{n}</span>}</div>}
            <h1 className="deco" style={css(`margin:0;font-size:${tamTitulo(t.titulo, 32, 222, 4)}px;line-height:1.02;color:#f4ecdc;text-wrap:balance;overflow-wrap:anywhere`)}>{t.titulo}</h1>
            <span style={css("font:500 14px 'Inter',sans-serif;color:#ddd2bf")}>{serie ? unir(año(t.fecha), `${temps} ${temps === 1 ? 'temporada' : 'temporadas'}`, t.generos[0]) : unir(año(t.fecha), duracion(t.duracion), item?.estado === 'vista' && solo ? `Vista por ${nombreDe(solo)}` : estadoLargo)}</span>
            {t.nota > 0 && <span style={css("display:flex;align-items:center;gap:6px;font:700 15px 'Inter',sans-serif;color:#f1cd77")}><Estrella t={15} />{fNota(t.nota)}<span style={css("font:500 12px 'Inter',sans-serif;color:#b5a893")}>TMDB</span></span>}
          </div>
        </section>
        <div style={css('position:relative;z-index:2;padding:22px 20px calc(var(--sab) + 140px);display:flex;flex-direction:column;gap:30px')}>
          <div style={css('position:relative;z-index:8;display:flex;flex-direction:column;gap:16px')}>
            {t.generos.length > 0 && <div style={css('display:flex;gap:8px;flex-wrap:wrap')}>{t.generos.map(g => <span key={g} style={css("font:500 13px 'Inter',sans-serif;color:#ddd2bf;padding:6px 12px;border-radius:15px;background:rgba(244,236,220,.07)")}>{g}</span>)}</div>}
            <div style={css('position:relative;display:flex;gap:10px;align-items:center')}>
              <span className="glow r" style={css('flex:1')}><button className="btn red" disabled={!t.trailerKey} onClick={() => verTrailer(t.trailerKey!)} style={css('flex:1;padding:0 10px;gap:6px')}><Play />Tráiler</button></span>
              <button className="btn ghost" disabled={!t.proveedores.length} aria-expanded={globo === 'donde'} onClick={() => setGlobo('donde')} style={css(`flex:1;padding:0 10px;gap:6px;white-space:nowrap;${globo === 'donde' ? ENCENDIDO : ''}`)}><Lugar />Dónde verla</button>
              {item && (
                <button aria-label={`Notas (${notas})`} aria-expanded={globo === 'notas'} onClick={() => setGlobo('notas')} style={css(`position:relative;flex:none;width:54px;height:54px;border-radius:50%;border:0;background:rgba(244,236,220,.08);color:#f4ecdc;display:grid;place-items:center;cursor:pointer;${globo === 'notas' ? ENCENDIDO : ''}`)}>
                  <Globo />{notas > 0 && <span style={css("position:absolute;right:-2px;top:-2px;min-width:20px;height:20px;padding:0 5px;border-radius:10px;background:#e0b65a;color:#1a1208;font:700 11px/20px 'Inter',sans-serif;text-align:center;box-shadow:0 0 0 3px #0c0909")}>{notas}</span>}
                </button>
              )}
              {globo === 'donde' && <DondeVerla p={t.proveedores} cerrar={() => setGlobo(null)} />}
              {globo === 'notas' && item && <Notas i={item} cerrar={() => setGlobo(null)} />}
            </div>
          </div>
          {item?.personalDe && <span className="tag gold" style={css('align-self:flex-start')}>Para mí</span>}
          {item && !item.personalDe && !serie && solo ? <QuienLaHaVisto i={item} /> : item?.estado === 'vista' && item.estadoSerie !== 'abandonada' && <Valoracion i={item} />}
          {serie && <Temporadas t={t} item={item} />}
          {t.sinopsis && <Sinopsis key={id} texto={t.sinopsis} />}
          <Reparto t={t} />
        </div>
      </div>
      <div style={css(`position:absolute;left:0;right:0;top:0;z-index:${globo === 'opciones' ? 12 : 5};padding:var(--sat) 16px 0;pointer-events:none`)}>
        <div className="grab" style={css('position:absolute;left:50%;margin-left:-20px;top:10px;margin-top:0;background:rgba(255,255,255,.55)')} />
        <div style={css('display:flex;justify-content:space-between;margin-top:5px')}>
          <button className="ib" aria-label="Cerrar ficha" onClick={alCerrar} style={css(REDONDO)}><Abajo t={22} /></button>
          {item && <div style={css('position:relative;pointer-events:auto')}>
            <button type="button" className="ib" aria-label="Opciones de la ficha" aria-haspopup="dialog" aria-expanded={globo === 'opciones'} disabled={moviendo}
              onClick={() => setGlobo(globo === 'opciones' ? null : 'opciones')} style={css(REDONDO)}><Puntos /></button>
            {globo === 'opciones' && <Bocadillo cerrar={() => setGlobo(null)} etiqueta="Opciones de la ficha" caja="right:0;top:56px;width:236px;padding:4px 12px" pico="right:14px">
              <button type="button" className="row" onClick={() => elegir('estado')} style={css('min-height:48px;justify-content:flex-start;gap:12px')}><Lapiz t={18} />Cambiar estado</button>
              <button type="button" className="row" onClick={() => item.personalDe ? void mover() : elegir('privatizar')} style={css('min-height:48px;justify-content:flex-start;gap:12px')}><Mazo t={18} />{item.personalDe ? 'Mover a Para los dos' : 'Mover a Para mí'}</button>
              {!item.personalDe && otro && <button type="button" className="row" onClick={() => elegir('paraTi')} style={css('min-height:48px;justify-content:flex-start;gap:12px')}><Entrada t={18} />Dejársela a {otro.nombre}</button>}
              <button type="button" className="row" onClick={() => elegir('borrar')} style={css('min-height:48px;justify-content:flex-start;gap:12px;color:#ff8c8c')}><Papelera t={18} />Eliminar</button>
            </Bocadillo>}
          </div>}
        </div>
      </div>
      <Pie t={t} item={item} estado={estado} elegirEstado={() => setHoja('estado')} />
      {hoja === 'privatizar' && <HojaOpciones titulo="¿Quitar de la lista compartida?" cerrar={() => setHoja(null)} opciones={[{ v: 'si', texto: 'Mover a Para mí' }, { v: 'no', texto: 'Cancelar' }]}
        elegir={v => { if (v === 'si') void mover() }} />}
      {hoja === 'paraTi' && otro && <HojaOpciones titulo={`¿Dejársela a ${otro.nombre}?`} detalle={`«${t.titulo}» saldrá de la lista compartida y solo la verá ${otro.nombre}.`} cerrar={() => setHoja(null)}
        opciones={[{ v: 'si', texto: `Dejársela a ${otro.nombre}` }, { v: 'no', texto: 'Cancelar' }]} elegir={v => { if (v === 'si') void paraTi() }} />}
      {hoja === 'borrar' && item && <HojaOpciones titulo={item.personalDe ? '¿Eliminar de tu lista personal?' : '¿Eliminar de la lista compartida?'}
        detalle={item.personalDe ? `Se eliminará «${t.titulo}» de Para mí.` : `«${t.titulo}» desaparecerá para ambos. Las copias personales previas volverán a verse en su lista.`}
        cerrar={() => setHoja(null)} opciones={[{ v: 'si', texto: 'Eliminar', rojo: true }, { v: 'no', texto: 'Cancelar' }]}
        elegir={v => { if (v === 'si' && item) { alCerrar(); borrar(item) } }} />}
      {hoja === 'estado' && item && (serie
        ? <HojaOpciones titulo="Estado" valor={item.estado === 'futuro' || item.estado === 'herederos' ? item.estado : item.estadoSerie!} cerrar={() => setHoja(null)} opciones={[...(Object.keys(NOMBRE_ESTADO) as EstadoSerie[]).map(v => ({ v: v as EstadoSerie | 'futuro' | 'herederos', texto: NOMBRE_ESTADO[v] })), ...aparte]}
            elegir={v => { if (v === 'herederos') { setHoja('heredero'); return } if (v === 'futuro') { if (item.estado !== 'futuro') aFuturo(item); return } if (!apartada(item) && v === item.estadoSerie) return; if (v === 'terminada') abrir({ p: 'valorar', id }); else estadoSerie(item, v) }} />
        : <HojaOpciones titulo="Estado" valor={item.estado as Exclude<Estado, 'viendo'>} cerrar={() => setHoja(null)} opciones={[...(['pendiente', 'vista'] as const).map(v => ({ v: v as Exclude<Estado, 'viendo'>, texto: ESTADO_PELI[v] })), ...aparte]}
            elegir={v => { if (v === 'herederos') { setHoja('heredero'); return } if (v === item.estado) return; if (v === 'vista') abrir({ p: 'valorar', id }); else if (v === 'futuro') aFuturo(item); else dejarPeliPendiente(item) }} />)}
      {hoja === 'heredero' && item && <HojaOpciones titulo="Herederos" valor={item.estado === 'herederos' ? herederoDe(item) : undefined} cerrar={() => setHoja(null)} opciones={HEREDEROS.map(([v, texto]) => ({ v, texto }))}
        elegir={v => { if (item.estado !== 'herederos' || v !== herederoDe(item)) aHerederos(item, v) }} />}
    </div>
  )
}

function Pie({ t, item, estado, elegirEstado }: { t: Titulo; item?: Item; estado?: string; elegirEstado: () => void }) {
  const enCurso = item?.tipo === 'tv' && item.estadoSerie !== 'abandonada' && item.estadoSerie !== 'terminada'
  const usuarios = useUsuarios(), otro = item?.personalDe ? undefined : usuarios.find(u => u.uid !== yo())?.uid
  // Por donde vas tú; si tú ya vas al día y la otra persona no, por donde va ella.
  const suya = item && otro ? siguienteTemporada({ ...item, temporadasVistas: item.temporadasPor[otro] ?? [] }) : null
  const mia = item ? siguienteTemporada(item) : null, sig = enCurso ? mia ?? (item.estadoSerie === 'al_dia' ? null : suya) : null
  // La marca vale para todo el que vaya por esa temporada.
  const van = [...(mia === sig ? [yo()] : []), ...(otro && suya === sig ? [otro] : [])]
  const juntos = item && otro && item.estado !== 'pendiente' && !apartada(item) && item.estadoSerie !== 'abandonada' && vistaSolo(item) !== null
  const oro = (icono: ReactNode, texto: string, f: () => void) => <span className="glow g" style={css('flex:1')}><button className="btn gold" onClick={f} style={css('flex:1')}>{icono}{texto}</button></span>
  const principal = !item ? oro(<Mas t={20} />, 'Añadir', () => intentar(añadir(t, '').then(ok => { if (!ok) avisar('Ya está en cartel') })))
    : apartada(item) ? oro(<Mazo t={20} g={1.8} />, 'Pasar a Pendientes', () => verJuntos(item))
    : juntos ? oro(<Mazo t={20} g={1.8} />, 'Verla juntos', () => verJuntos(item))
    : item.tipo === 'movie' ? item.estado !== 'vista' && oro(<Entrada />, item.personalDe ? 'Ya la he visto' : 'Ya la vimos', () => abrir({ p: 'valorar', id: item.id }))
    : sig !== null && oro(<Visto t={20} g={2.4} />, `Marcar T${sig} vista`, () => { if (marcarTemporada(item, sig, true, van)) abrir({ p: 'valorar', id: item.id }) })
  return (
    <div style={css('position:absolute;left:0;right:0;bottom:0;z-index:9;padding:36px 20px calc(var(--sab) + 34px);display:flex;gap:10px;background:linear-gradient(180deg,rgba(12,9,9,0),#0c0909 38%)')}>
      {item && <button className="btn ghost" onClick={elegirEstado} style={css(`flex:${principal ? 'none' : 1};padding:0 18px;gap:6px`)}>{estado}<Abajo /></button>}
      {principal}
    </div>
  )
}

const ACCESO: Record<Proveedor['tipo'], string> = { suscripcion: 'Suscripción', alquiler: 'Alquiler', compra: 'Compra' }
function DondeVerla({ p, cerrar }: { p: Proveedor[]; cerrar: () => void }) {
  return (
    <Bocadillo cerrar={cerrar} etiqueta="Dónde verla" caja="left:50%;margin-left:-105px;width:240px;padding:8px 12px 12px" pico="left:140px">
      <div style={css('max-height:300px;overflow-y:auto;scrollbar-width:none')}>
        {p.map(x => (
          <div key={x.nombre} style={css('display:flex;flex-direction:column;justify-content:center;gap:2px;min-height:48px;padding:0 4px;color:#f4ecdc')}>
            <span style={css("font:600 15px 'Inter',sans-serif")}>{x.nombre}</span><span style={css("font:400 12px 'Inter',sans-serif;color:#b5a893")}>{ACCESO[x.tipo]}</span>
          </div>
        ))}
      </div>
      <span style={css("padding:6px 4px 0;font:400 11px 'Inter',sans-serif;color:#9a8f7d")}>Según JustWatch</span>
    </Bocadillo>
  )
}

function Notas({ i, cerrar }: { i: Item; cerrar: () => void }) {
  const usuarios = useUsuarios(), mia = i.notas[yo()]?.texto ?? ''
  const [editando, setEditando] = useState(false), [texto, setTexto] = useState(mia)
  const con = usuarios.filter(u => i.notas[u.uid] && (!i.personalDe || u.uid === i.personalDe) && !(editando && u.uid === yo())).sort((a, b) => i.notas[a.uid].fecha - i.notas[b.uid].fecha)
  return (
    <Bocadillo cerrar={cerrar} etiqueta="Vuestras notas" caja="right:0;width:300px;padding:16px;gap:12px" pico="right:20px">
      {con.map((u, n) => (
        <div key={u.uid} style={css(`display:flex;gap:10px;align-items:flex-start;${n < con.length - 1 ? 'padding-bottom:12px;border-bottom:1px solid rgba(244,236,220,.08)' : ''}`)}>
          <Avatar u={u} t={26} f={12} />
          <div style={css('display:flex;flex-direction:column;gap:4px;min-width:0')}>
            <span style={css("font:500 12px 'Inter',sans-serif;color:#b5a893")}><span style={css('color:#f4ecdc;font-weight:600')}>{u.nombre}</span> · {diaCorto(new Date(i.notas[u.uid].fecha))}</span>
            <p style={css("margin:0;font:italic 400 16px/1.4 Georgia,'Times New Roman',serif;color:#f6e8cf;overflow-wrap:anywhere")}>{i.notas[u.uid].texto}</p>
          </div>
        </div>
      ))}
      {editando ? <>
        <textarea autoFocus rows={3} maxLength={280} aria-label="Tu nota" value={texto} onChange={e => setTexto(e.target.value)} style={css("width:100%;resize:none;border:0;outline:0;border-radius:12px;padding:10px 12px;background:rgba(244,236,220,.08);font:italic 400 16px/1.4 Georgia,'Times New Roman',serif;color:#f6e8cf")} />
        <button className="tap" onClick={() => { escribirNota(i, texto); setEditando(false) }} style={css(ENLACE + 'min-height:32px;font-size:13px')}>Guardar</button>
      </> : <button className="tap" onClick={() => setEditando(true)} style={css(ENLACE + 'display:inline-flex;align-items:center;gap:6px;min-height:32px;font-size:13px')}><Lapiz />Escribir la mía</button>}
    </Bocadillo>
  )
}

export const textoVista = (ms: number) => {
  const d = new Date(ms), este = d.getFullYear() === new Date().getFullYear()
  return `Vista el ${diaSemana(d)} ${diaCorto(d)}${este ? '' : ` ${d.getFullYear()}`}`
}
function Valoracion({ i }: { i: Item }) {
  const usuarios = useUsuarios()
  return (
    <section style={css('display:flex;flex-direction:column;gap:12px')}>
      {usuarios.filter(u => i.valoraciones[u.uid] && (!i.personalDe || u.uid === i.personalDe)).map(u => (
        <div key={u.uid} style={css('display:flex;align-items:center;gap:14px')}>
          <Avatar u={u} t={34} f={16} /><span style={css("flex:1;font:600 16px 'Inter',sans-serif")}>{u.nombre}</span>
          <span role="img" aria-label={`${i.valoraciones[u.uid]} de 5`} style={css('display:flex;gap:3px')}>{[1, 2, 3, 4, 5].map(n => <Estrella key={n} t={20} vacia={n > i.valoraciones[u.uid]} />)}</span>
        </div>
      ))}
      <button className="row" style={css('min-height:44px')} onClick={() => abrir({ p: 'valorar', id: i.id })}>
        <span style={css('display:flex;align-items:center;gap:10px;color:#ddd2bf;font-size:15px')}><Calendario t={18} />{i.vistaEn ? textoVista(i.vistaEn) : 'Vista'}</span><span className="v">Cambiar<Derecha /></span>
      </button>
    </section>
  )
}

/** Uno la ha visto y el otro no. La tuya se toca para cambiar tu nota. */
function QuienLaHaVisto({ i }: { i: Item }) {
  const usuarios = useUsuarios(), [mia, setMia] = useState(false)
  return (
    <section style={css('display:flex;flex-direction:column;gap:10px')}>
      <h2 className="lbl">Quién la ha visto</h2>
      <div style={css('border-radius:16px;background:rgba(244,236,220,.045);overflow:hidden')}>
        {usuarios.map((u, n) => {
          const cuando = i.vistaPor[u.uid], v = i.valoraciones[u.uid] ?? 0, tuya = u.uid === yo()
          return (
            <div key={u.uid} role={cuando && tuya ? 'button' : undefined} tabIndex={cuando && tuya ? 0 : undefined} onClick={cuando && tuya ? () => setMia(true) : undefined} style={css('position:relative;display:flex;align-items:center;gap:14px;min-height:64px;padding:0 14px')}>
              <Avatar u={u} t={36} f={17} />
              <span style={css('flex:1;display:flex;flex-direction:column;gap:3px;min-width:0')}><span style={css("font:600 16px 'Inter',sans-serif;color:#f4ecdc")}>{u.nombre}</span><span style={css("font:400 13px 'Inter',sans-serif;color:#b5a893")}>{cuando ? `La vio el ${diaCorto(new Date(cuando))}` : 'Sin ver'}</span></span>
              {cuando ? <span role="img" aria-label={v ? `${v} de 5` : 'Sin nota'} style={css('display:flex;gap:2px')}>{[1, 2, 3, 4, 5].map(x => <Estrella key={x} t={16} vacia={x > v} />)}</span>
                : <button className="btn ghost" onClick={() => tuya ? setMia(true) : intentar(marcarVista(i, v || null, [], u.uid))} style={css('height:40px;padding:0 14px;font-size:14px;gap:6px')}><Ojo />También la vio</button>}
              {n < usuarios.length - 1 && <span aria-hidden="true" style={css('position:absolute;left:64px;right:0;bottom:0;height:1px;background:rgba(244,236,220,.07)')} />}
            </div>
          )
        })}
      </div>
      {/* La sección va dentro del scroll; la hoja tiene que ir por encima de toda la ficha. */}
      {mia && createPortal(<div className="capa" style={css('z-index:70')}><HojaVista t={i} nota={i.valoraciones[yo()]} cerrar={() => setMia(false)} guardar={async nota => {
        if (!await marcarVista(i, nota, [])) throw new Error('La ficha ya no está en la lista')
        setMia(false)
      }} /></div>, document.querySelector('.app')!)}
    </section>
  )
}

function Temporadas({ t, item }: { t: Titulo; item?: Item }) {
  const usuarios = useUsuarios().filter(u => !item?.personalDe || u.uid === item.personalDe), [todas, setTodas] = useState(false)
  const lista = emitidas(t).reverse(), p = proximo(t), ultima = lista[0]
  if (!lista.length && !p) return null
  const nueva = item?.estado === 'viendo' && lista.length > 1 && diasHasta(ultima.fecha!) >= -180 && !item.temporadasVistas.includes(ultima.numero) ? ultima.numero : null
  const tiene = (u: string, n: number) => item!.temporadasPor[u]?.includes(n) ?? false
  return (
    <section style={css('display:flex;flex-direction:column;gap:14px')}>
      <div style={css('display:flex;align-items:baseline;justify-content:space-between')}>
        <h2 className="lbl">Temporadas</h2>
        {p && <span style={css("display:inline-flex;align-items:center;gap:6px;font:600 13px 'Inter',sans-serif;color:#f1cd77")}><Calendario t={15} g={1.9} />{codigoEpisodio(p.temporada, p.episodio)} · {diaSemana(aFecha(p.fecha)).slice(0, 3)} {diaCorto(aFecha(p.fecha))}</span>}
      </div>
      {item && lista.length > 0 && <div style={css('display:flex;flex-direction:column;gap:10px;padding-bottom:4px')}>
        {usuarios.map(u => (
          <div key={u.uid} style={css('display:flex;align-items:center;gap:12px')}>
            <Avatar u={u} t={28} f={13} /><span style={css("width:46px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:600 14px 'Inter',sans-serif;color:#f4ecdc")}>{u.nombre}</span>
            <div className="prog" aria-hidden="true">{[...lista].reverse().map(x => {
              const si = tiene(u.uid, x.numero)
              return <i key={x.numero} className={si ? 'on' : ''} style={si && u.color === 'rojo' ? css('background:#c8283c;box-shadow:0 0 6px rgba(200,40,60,.6)') : undefined} />
            })}</div>
            <span style={css("width:62px;text-align:right;font:600 13px 'Inter',sans-serif;color:#b5a893")}>T{lista.filter(x => tiene(u.uid, x.numero)).length} de {lista.length}</span>
          </div>
        ))}
      </div>}
      <div style={css('display:flex;flex-direction:column')}>
        {(todas ? lista : lista.slice(0, 3)).map(x => (
          <div key={x.numero} style={css('display:flex;align-items:center;gap:12px;min-height:64px')}>
            <span style={css('flex:1;display:flex;flex-direction:column;gap:3px')}>
              <span style={css("display:flex;align-items:center;gap:8px;font:600 16px 'Inter',sans-serif;color:#f4ecdc")}>Temporada {x.numero}{nueva === x.numero && <span className="tag new" style={css('height:20px;font-size:10px')}>Nueva</span>}</span>
              <span style={css("font:500 13px 'Inter',sans-serif;color:#b5a893")}>{p?.temporada === x.numero ? unir('En emisión', `${p.episodio - 1} de ${x.episodios} episodios`, x.año) : unir(`${x.episodios} ${x.episodios === 1 ? 'episodio' : 'episodios'}`, x.año)}</span>
            </span>
            {item && <span style={css('display:flex;gap:8px')}>{usuarios.map(u => {
              const si = tiene(u.uid, x.numero)
              return <button key={u.uid} className="tap" role="checkbox" aria-checked={si} aria-label={`${u.nombre}: temporada ${x.numero} vista`}
                onClick={() => { if (marcarTemporada(item, x.numero, !si, [u.uid])) abrir({ p: 'valorar', id: item.id }) }}
                style={css(`width:30px;height:30px;border:0;padding:0;border-radius:50%;display:grid;place-items:center;cursor:pointer;${si ? `background:${u.color === 'rojo' ? '#c8283c;color:#fff' : '#e0b65a;color:#1a1208'}` : "background:none;box-shadow:inset 0 0 0 1.5px rgba(244,236,220,.28);color:#8f8473;font:700 12px 'Inter',sans-serif"}`)}>{si ? <Visto t={15} g={3} /> : inicial(u.nombre)}</button>
            })}</span>}
          </div>
        ))}
      </div>
      {!todas && lista.length > 3 && <button onClick={() => setTodas(true)} style={css(ENLACE + 'display:inline-flex;align-items:center;gap:6px;min-height:40px')}>Ver las {lista.length} temporadas<Abajo g={2.2} /></button>}
    </section>
  )
}

function Sinopsis({ texto }: { texto: string }) {
  const p = useRef<HTMLParagraphElement>(null)
  const [abierta, setAbierta] = useState(false), [larga, setLarga] = useState(false)
  useEffect(() => { setLarga(p.current!.scrollHeight > p.current!.clientHeight + 2) }, [texto])
  return (
    <section style={css('display:flex;flex-direction:column;gap:10px')}>
      <h2 className="lbl">Sinopsis</h2>
      <p ref={p} style={css(`margin:0;font:400 16px/1.6 'Inter',sans-serif;color:#ddd2bf;${abierta ? '' : 'display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden'}`)}>{texto}</p>
      {larga && !abierta && <button className="tap" onClick={() => setAbierta(true)} style={css(ENLACE + 'min-height:32px')}>Leer más</button>}
    </section>
  )
}

function Reparto({ t }: { t: Titulo }) {
  const jefes = t.tipo === 'movie' ? (t.director ? [{ ...t.director, papel: 'Dirección' }] : []) : t.creadores.map(c => ({ ...c, papel: c.mujer ? 'Creadora' : 'Creador' }))
  const gente = [...jefes, ...t.reparto.map(r => ({ nombre: r.nombre, foto: r.foto, papel: r.personaje }))]
  if (!gente.length) return null
  return (
    <section style={css('display:flex;flex-direction:column;gap:14px')}>
      <h2 className="lbl">{!jefes.length ? 'Reparto' : t.tipo === 'movie' ? 'Dirige y reparto' : 'Creada por y reparto'}</h2>
      <div className="fila" style={css('gap:8px;margin:0 -20px;padding:0 20px')}>
        {gente.map((x, n) => (
          <div key={n} style={css('flex:none;display:flex;flex-direction:column;align-items:center;gap:6px;width:74px;text-align:center')}>
            <span style={css("width:56px;height:56px;border-radius:50%;overflow:hidden;display:grid;place-items:center;background:radial-gradient(circle at 40% 30%,#3a2b24,#1c1412);color:#ddd2bf;font:600 17px 'Inter',sans-serif")}>
              {x.foto ? <img src={imagen(x.foto, 'w185')!} alt="" loading="lazy" style={css('width:100%;height:100%;object-fit:cover')} /> : iniciales(x.nombre)}
            </span>
            <span style={css("font:600 12px/1.25 'Inter',sans-serif;color:#f4ecdc")}>{x.nombre}</span>
            <span style={css("font:500 11px/1.2 'Inter',sans-serif;color:#b5a893;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden")}>{x.papel}</span>
          </div>
        ))}
      </div>
    </section>
  )
}
