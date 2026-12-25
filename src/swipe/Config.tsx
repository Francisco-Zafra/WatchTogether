import { useMemo, useState, type ReactNode } from 'react'
import type { FiltrosAtajo, TipoSesion } from '../lib/tipos'
import { avisar, useApp, useOtro } from '../lib/almacen'
import { abrir } from '../lib/nav'
import { resumenCorto, SIN_ATAJO } from '../lib/filtros'
import { candidatas, CARTAS_RANDOM, crearSesion, filtrosDe, MAX_CARTAS, RANDOM } from '../lib/sesion'
import { EditorFiltros } from '../pantallas/Ajustes'
import { Hoja, Poster } from '../ui/base'
import { Claqueta, Dado, Equis, Lapiz, Mazo, Ordenar, Tele } from '../ui/iconos'
import { css } from '../ui/css'

const ABANICO = [[39, 17, -16, 3], [87, 9, -8, 4], [135, 0, 0, 5], [183, 9, 8, 4], [231, 17, 16, 3]]
const vacio = (f: FiltrosAtajo) => JSON.stringify(f) === JSON.stringify(SIN_ATAJO)

export function Config({ alCerrar }: { alCerrar: () => void }) {
  const ajustes = useApp(e => e.ajustes), items = useApp(e => e.items), otro = useOtro()
  const [tipo, setTipo] = useState<TipoSesion>('ambos')
  const [sel, setSel] = useState<string[]>(() => ajustes.atajos.filter(a => a.porDefecto).slice(0, 1).map(a => a.id))
  const [extra, setExtra] = useState<FiltrosAtajo>(SIN_ATAJO), [hoja, setHoja] = useState(false), [ocupado, setOcupado] = useState(false)
  const pasan = useMemo(() => candidatas(items?.filter(i => !i.personalDe) ?? [], tipo, filtrosDe(ajustes, sel, extra)), [items, tipo, ajustes, sel, extra])
  const random = sel.includes(RANDOM)
  const cartas = random ? CARTAS_RANDOM : Math.min(pasan.length, MAX_CARTAS - ajustes.sorpresas) + ajustes.sorpresas
  const resumenMazo = random ? `Hasta ${cartas} cartas` : `${cartas} ${cartas === 1 ? 'carta' : 'cartas'}`
  const abanico = pasan.slice(0, 5), desde = Math.floor((5 - abanico.length) / 2)

  const empezar = async () => {
    setOcupado(true)
    try {
      const id = await crearSesion(tipo, sel, vacio(extra) ? null : extra)
      // Firestore enseña la sesión antes de confirmarla, así que puede estar ya abierta encima: aquí se cierra solo esta pantalla.
      if (id) { alCerrar(); abrir({ p: 'sesion', id }) } else avisar('No hay cartas con esos filtros')
    } catch (e) { console.error(e); avisar('No se ha podido empezar') } finally { setOcupado(false) }
  }
  const Opcion = ({ v, n, children }: { v: TipoSesion; n: string; children: ReactNode }) => (
    <button aria-pressed={tipo === v} onClick={() => setTipo(v)} style={css(`flex:1;height:72px;border:0;border-radius:18px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;font:600 15px 'Inter',sans-serif;cursor:pointer;${tipo === v ? 'background:radial-gradient(120% 120% at 50% 0%,rgba(224,182,90,.28),rgba(224,182,90,.06));color:#f1cd77;box-shadow:0 0 0 1.5px rgba(224,182,90,.7),0 0 20px rgba(224,182,90,.25)' : 'background:rgba(244,236,220,.06);color:#ddd2bf'}`)}>{children}{n}</button>
  )
  return (
    <div className="scr capa sube">
      <div className="scroll" style={css('display:flex;flex-direction:column')}>
        <div className="halo"><div style={css('position:absolute;left:-60px;top:-160px;width:520px;height:420px;background:radial-gradient(closest-side,rgba(200,40,60,.2),rgba(200,40,60,0))')} /></div>
        <header className="cab" style={css('position:relative;padding:58px 20px 0;display:flex;flex-direction:column;gap:6px')}>
          <div style={css('display:flex;justify-content:space-between;align-items:center')}>
            <span className="eyebrow">Sesión de swipe</span>
            <button className="ib" aria-label="Cerrar" onClick={alCerrar}><Equis t={20} /></button>
          </div>
          <h1 className="deco" style={css('margin:0;font-size:36px;line-height:1.05;color:#f4ecdc')}>¿Qué echamos hoy?</h1>
        </header>
        <main style={css('position:relative;flex:1;padding:20px 20px 0;display:flex;flex-direction:column;gap:22px;margin-bottom:-9px')}>
          <div style={css('display:flex;gap:10px')}>
            <Opcion v="movie" n="Pelis"><Claqueta t={22} /></Opcion>
            <Opcion v="tv" n="Series"><Tele t={22} /></Opcion>
            <Opcion v="ambos" n="Las dos"><span style={css('display:flex;gap:2px')}><Claqueta t={20} /><Tele t={20} /></span></Opcion>
          </div>
          <section style={css('display:flex;flex-direction:column;gap:12px')}>
            <div style={css('display:flex;justify-content:space-between;align-items:center')}>
              <h2 className="lbl">Un toque y listo</h2>
              <button className="tap" onClick={() => abrir({ p: 'atajos' })} style={css("display:inline-flex;align-items:center;gap:5px;min-height:32px;padding:0;border:0;background:none;cursor:pointer;font:600 13px 'Inter',sans-serif;color:#b5a893")}><Lapiz />Editar</button>
            </div>
            <div style={css('display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px')}>
              {[...ajustes.atajos.map(a => ({ id: a.id, nombre: a.nombre, pie: resumenCorto(a) })), { id: RANDOM, nombre: 'Random', pie: 'Solo TMDB' }].map(a => {
                const on = sel.includes(a.id)
                return (
                  <button key={a.id} aria-pressed={on} onClick={() => setSel(on ? [] : [a.id])} style={css(`height:64px;border:0;border-radius:16px;padding:0 14px;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:3px;cursor:pointer;text-align:left;${on ? 'background:rgba(224,182,90,.16);box-shadow:0 0 0 1.5px rgba(224,182,90,.6)' : 'background:rgba(244,236,220,.06)'}`)}>
                    <span style={css(`font:600 15px 'Inter',sans-serif;color:${on ? '#f1cd77' : '#f4ecdc'}`)}>{a.nombre}</span>
                    <span style={css("font:500 12px 'Inter',sans-serif;color:#b5a893")}>{a.pie}</span>
                  </button>
                )
              })}
            </div>
          </section>
          <section aria-label="El mazo" style={css('margin:0 -20px;padding:0 20px;overflow-x:clip;display:flex;flex-direction:column;align-items:center;gap:14px')}>
            <div style={css(`position:relative;width:350px;max-width:100%;height:${random ? 118 : 150}px;margin-top:6px`)}>
              <div style={css('position:absolute;left:50%;top:10px;width:300px;height:160px;margin-left:-150px;background:radial-gradient(closest-side,rgba(224,182,90,.25),rgba(224,182,90,0))')} />
              <div style={css('position:absolute;left:50%;margin-left:-175px;width:350px')}>
                {random ? ABANICO.map(([x, y, r, z]) => (
                  <div key={x} aria-hidden="true" className="fundible funde" style={css(`position:absolute;left:${x}px;top:${y}px;transform:rotate(${r}deg);transform-origin:50% 140%;z-index:${z};width:70px;height:104px;border-radius:6px;display:grid;place-items:center;color:#e0b65a;background:radial-gradient(120% 80% at 50% 0%,#4a1626,#1c0f12 70%);box-shadow:inset 0 0 0 1.5px rgba(224,182,90,.55),0 14px 30px -10px rgba(0,0,0,.85)`)}><Dado t={26} g={1.7} /></div>
                )) : abanico.map((i, n) => {
                  const [x, y, r, z] = ABANICO[n + desde]
                  return <div key={i.id} className="fundible funde" style={css(`position:absolute;left:${x}px;top:${y}px;transform:rotate(${r}deg);transform-origin:50% 140%;z-index:${z}`)}><Poster t={i} w={80} h={120} /></div>
                })}
              </div>
            </div>
            <p style={css("margin:0;text-align:center;font:500 14px/1.4 'Inter',sans-serif;color:#ddd2bf")}><span style={css('color:#f1cd77;font-weight:700')}>{resumenMazo}</span>{random ? ' · todo sorpresas de TMDB' : ajustes.sorpresas > 0 && ` · ${ajustes.sorpresas} sorpresas de TMDB`}</p>
          </section>
        </main>
        <div style={css('position:relative;flex:none;padding:20px 20px calc(var(--sab) + 34px);display:flex;flex-direction:column;gap:6px')}>
          <span className="glow g"><button className="btn gold" disabled={ocupado || !cartas || !otro} onClick={() => void empezar()} style={css('height:58px')}><Mazo t={20} g={1.8} />Empezar{otro && ` y avisar a ${otro.nombre}`}</button></span>
          {random && <button className="btn ghost" disabled={ocupado} onClick={() => abrir({ p: 'solo', tipo, filtros: vacio(extra) ? [] : [extra] })} style={css('height:50px')}><Mazo t={18} g={1.8} />Empezar en solitario</button>}
          <button className="btn text" onClick={() => setHoja(true)} style={css(`height:${random ? 40 : 44}px;font-size:14px;color:${vacio(extra) ? '#b5a893' : '#f1cd77'};gap:6px`)}><Ordenar g={1.8} />Más filtros</button>
        </div>
      </div>
      {hoja && (
        <Hoja cerrar={() => setHoja(false)} etiqueta="Más filtros">
          <div style={css('flex:none;padding:16px 20px 0;display:flex;align-items:center;justify-content:space-between')}>
            <h1 className="deco" style={css('margin:0;font-size:26px;color:#f4ecdc')}>Más filtros</h1>
            <button className="btn text tap" onClick={() => setExtra(SIN_ATAJO)} style={css('height:40px;padding:0 4px;font-size:14px;color:#b5a893')}>Limpiar</button>
          </div>
          <div className="scroll-hoja" style={css('padding:20px 20px 24px;display:flex;flex-direction:column;gap:24px')}><EditorFiltros f={extra} cambiar={setExtra} /></div>
          <div style={css('flex:none;padding:0 20px calc(var(--sab) + 34px)')}><span className="glow g"><button className="btn gold" onClick={() => setHoja(false)} style={css('height:56px')}>Ver {random ? 'cartas' : `${cartas} ${cartas === 1 ? 'carta' : 'cartas'}`}</button></span></div>
        </Hoja>
      )}
    </div>
  )
}
