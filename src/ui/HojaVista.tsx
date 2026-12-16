import { useState } from 'react'
import type { Titulo } from '../lib/tipos'
import { useYo } from '../lib/almacen'
import { año, duracion, tamTitulo, unir } from '../lib/formato'
import { emitidas } from '../lib/series'
import { Avatar, Hoja, Poster } from './base'
import { Estrella, Visto } from './iconos'
import { css } from './css'

/** "Ya la has visto": tu nota (opcional) y, si es serie, qué temporadas. Cerrarla sin "Seguir" no guarda nada. */
export function HojaVista({ t, nota, vistas, guardar, cerrar }: { t: Titulo; nota?: number; vistas?: number[]; guardar: (nota: number | null, temporadas: number[]) => void | Promise<void>; cerrar: () => void }) {
  const yo = useYo(), serie = t.tipo === 'tv', todas = emitidas(t).map(x => x.numero)
  const [n, setN] = useState(nota ?? 0), [temps, setTemps] = useState(vistas?.length ? vistas : todas)
  const [guardando, setGuardando] = useState(false), [fallo, setFallo] = useState(false)
  const llenas = todas.every(x => temps.includes(x)), conTemps = serie && todas.length > 0
  const guardarVista = async () => {
    if (guardando) return
    setGuardando(true); setFallo(false)
    try { await guardar(n || null, temps) }
    catch { setFallo(true) } finally { setGuardando(false) }
  }
  return (
    <Hoja cerrar={() => { if (!guardando) cerrar() }} etiqueta="Ya la has visto" estilo={`min-height:min(${conTemps ? 590 : 396}px,calc(100% - var(--sat) - 10px))`}>
      <div className="scroll-hoja" style={css('flex:1;padding:22px 24px;display:flex;flex-direction:column;gap:22px')}>
        <div style={css('display:flex;gap:14px;align-items:center')}>
          <Poster t={t} w={56} h={84} r={4} />
          <div style={css('display:flex;flex-direction:column;gap:4px;min-width:0')}>
            <span className="eyebrow" style={css('font-size:12px')}>Ya la has visto</span>
            <h1 className="deco" style={css(`margin:0;font-size:${tamTitulo(t.titulo, 26, 272, 2)}px;line-height:1.05;color:#f4ecdc`)}>{t.titulo}</h1>
            <span style={css("font:500 13px 'Inter',sans-serif;color:#b5a893")}>{serie ? unir('Serie', todas.length > 0 && `${todas.length} ${todas.length === 1 ? 'temporada' : 'temporadas'}`) : unir(año(t.fecha), duracion(t.duracion))}</span>
          </div>
        </div>
        {conTemps && (
          <section style={css('display:flex;flex-direction:column;gap:12px')}>
            <div style={css('display:flex;align-items:center;justify-content:space-between')}>
              <h2 className="lbl" style={css('font-size:13px')}>Temporadas vistas</h2>
              <button className={`chip${llenas ? ' on' : ''}`} aria-pressed={llenas} onClick={() => setTemps(llenas ? [] : todas)}><Visto />Todas</button>
            </div>
            <div style={css('display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px')}>
              {todas.map(x => {
                const si = temps.includes(x)
                return (
                  <button key={x} role="checkbox" aria-checked={si} aria-label={`Temporada ${x}`} onClick={() => setTemps(si ? temps.filter(y => y !== x) : [...temps, x].sort((a, b) => a - b))}
                    style={css(`border:0;padding:0;background:none;cursor:pointer;${si ? 'filter:drop-shadow(0 0 10px rgba(224,182,90,.35))' : ''}`)}>
                    <span className="ticket" style={css(`width:100%;height:54px;background:${si ? 'linear-gradient(160deg,#f4d384,#d39f48);color:#1a1208' : 'rgba(244,236,220,.08);color:#ddd2bf'};font:700 16px 'Inter',sans-serif;gap:4px;display:flex;align-items:center;justify-content:center`)}>{si && <Visto t={14} g={3} />}T{x}</span>
                  </button>
                )
              })}
            </div>
          </section>
        )}
        <section style={css('display:flex;flex-direction:column;gap:10px')}>
          <h2 className="lbl" style={css('font-size:13px')}>Tu nota</h2>
          <div style={css('display:flex;align-items:center;gap:12px')}>
            <Avatar u={yo} t={36} f={17} />
            <div role="radiogroup" aria-label="Tu nota" style={css('display:flex;gap:2px')}>
              {[1, 2, 3, 4, 5].map(x => <button key={x} role="radio" aria-checked={n === x} aria-label={`${x} ${x === 1 ? 'estrella' : 'estrellas'}`} onClick={() => setN(n === x ? 0 : x)}
                style={css(`background:none;border:0;padding:3px;cursor:pointer;filter:${x <= n ? 'drop-shadow(0 0 6px rgba(224,182,90,.7))' : 'none'}`)}><Estrella t={34} vacia={x > n} /></button>)}
            </div>
          </div>
        </section>
      </div>
      <div style={css('flex:none;padding:0 24px calc(var(--sab) + 34px)')}>
        {fallo && <p role="alert" style={css('color:#ff9b9b')}>No se ha podido guardar</p>}
        <span className="glow g"><button className="btn gold" disabled={guardando || (conTemps && !temps.length)} onClick={() => void guardarVista()} style={css('height:56px')}>Seguir</button></span>
      </div>
    </Hoja>
  )
}
