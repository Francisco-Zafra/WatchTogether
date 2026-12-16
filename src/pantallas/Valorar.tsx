import { useEffect, useRef, useState } from 'react'
import { useApp, useUsuarios } from '../lib/almacen'
import { guardarVista } from '../lib/acciones'
import { quienValora } from '../lib/series'
import { Avatar, useDeslizarCerrar, useDialogo } from '../ui/base'
import { Calendario, Derecha, Estrella } from '../ui/iconos'
import { css } from '../ui/css'
import { Fondo, textoVista } from './Ficha'

const PAPEL = 'width:100%;height:100%;background:linear-gradient(160deg,#f4d384,#d39f48);'
const LETRA = "font:700 10px 'Inter',sans-serif;letter-spacing:.2em;color:#4a2a0e"
const isoLocal = (ms: number) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

export function Valorar({ id, alCerrar }: { id: string; alCerrar: () => void }) {
  const i = useApp(e => e.items?.find(x => x.id === id)), usuarios = useUsuarios()
  const cargada = useApp(e => e.items !== null)
  const vistas = useApp(e => e.items?.filter(x => x.estado === 'vista' && x.id !== id).length ?? 0)
  const [val, setVal] = useState<Record<string, number>>(i?.valoraciones ?? {}), [fecha, setFecha] = useState(i?.vistaEn ?? Date.now())
  const caja = useRef<HTMLDivElement>(null), campo = useRef<HTMLInputElement>(null)
  useDeslizarCerrar(caja, alCerrar)
  useDialogo(caja, alCerrar)
  useEffect(() => { if (cargada && !i) alCerrar() }, [cargada, !i, alCerrar])
  if (!i) return <div ref={caja} />
  return (
    <div className="scr capa funde">
      <Fondo t={i} alto={520} />
      <div onClick={alCerrar} style={css('position:absolute;inset:0;background:rgba(5,3,3,.5)')} />
      <div ref={caja} className="sheet sube" role="dialog" aria-modal="true" aria-label="Valorar" tabIndex={-1} style={css('min-height:544px;padding:0 24px calc(var(--sab) + 34px);display:flex;flex-direction:column')}>
        <div style={css('position:absolute;left:50%;top:-300px;width:390px;margin-left:-195px;height:0;pointer-events:none')}>
          <div style={css('position:absolute;left:32px;top:190px;width:200px;height:112px;transform:rotate(-11deg);z-index:4;filter:drop-shadow(0 16px 24px rgba(0,0,0,.6));animation:rompeIzq .9s cubic-bezier(.3,1.4,.5,1)')}>
            <div style={css(PAPEL + 'clip-path:polygon(0 0,92% 0%,100% 10%,92% 20%,100% 30%,92% 40%,100% 50%,92% 60%,100% 70%,92% 80%,100% 90%,92% 100%,0 100%);border-radius:8px 0 0 8px;padding:16px 22px 14px 18px;display:flex;flex-direction:column;justify-content:space-between')}>
              <span style={css(LETRA)}>WATCHTOGETHER · SALA 2</span>
              <span className="deco" style={css('font-size:30px;line-height:1;color:#2a1608')}>ENTRADA</span>
              <span style={css("font:600 11px 'Inter',sans-serif;color:#4a2a0e")}>Fila 7 · Butacas 12 y 13</span>
            </div>
          </div>
          <div style={css('position:absolute;left:238px;top:168px;width:112px;height:112px;transform:rotate(14deg);z-index:4;filter:drop-shadow(0 16px 24px rgba(0,0,0,.6));animation:rompeDer .9s cubic-bezier(.3,1.4,.5,1)')}>
            <div style={css(PAPEL + 'clip-path:polygon(100% 0,100% 100%,8% 100%,0% 90%,8% 80%,0% 70%,8% 60%,0% 50%,8% 40%,0% 30%,8% 20%,0% 10%,8% 0%);border-radius:0 8px 8px 0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px')}>
              <span style={css(LETRA)}>Nº</span><span className="deco" style={css('font-size:30px;color:#2a1608')}>{String(vistas + 1).padStart(4, '0')}</span>
            </div>
          </div>
        </div>
        <div className="grab" style={css('flex:none')} />
        <div style={css('margin-top:52px;display:flex;flex-direction:column;gap:6px')}>
          <h1 className="deco" style={css('margin:0;font-size:36px;color:#f4ecdc')}>¡Vista!</h1>
          <p style={css("margin:0;font:400 16px 'Inter',sans-serif;color:#b5a893")}>{i.titulo}</p>
        </div>
        <div style={css('margin-top:26px;display:flex;flex-direction:column;gap:18px')}>
          {usuarios.filter(u => quienValora(i, usuarios.map(x => x.uid)).includes(u.uid)).map(u => (
            <div key={u.uid} style={css('display:flex;align-items:center;gap:14px')}>
              <Avatar u={u} t={40} f={19} /><span style={css("flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;font:600 16px 'Inter',sans-serif")}>{u.nombre}</span>
              <div style={css('display:flex')}>{[1, 2, 3, 4, 5].map(n => {
                const si = n <= (val[u.uid] ?? 0)
                return <button key={n} className="tap" aria-label={`${n} ${n === 1 ? 'estrella' : 'estrellas'} para ${u.nombre}`} aria-pressed={si} onClick={() => setVal({ ...val, [u.uid]: n })} style={css(`background:none;border:0;padding:2px;cursor:pointer;filter:${si ? 'drop-shadow(0 0 6px rgba(224,182,90,.7))' : 'none'}`)}><Estrella t={32} vacia={!si} /></button>
              })}</div>
            </div>
          ))}
        </div>
        <button className="row" onClick={() => { try { campo.current!.showPicker() } catch { campo.current!.focus() } }} style={css('position:relative;margin-top:14px;min-height:48px')}>
          <span style={css('display:flex;align-items:center;gap:10px;color:#ddd2bf')}><Calendario t={18} />{textoVista(fecha)}</span><span className="v">Cambiar<Derecha /></span>
          <input ref={campo} type="date" tabIndex={-1} aria-label="Fecha" max={isoLocal(Date.now())} value={isoLocal(fecha)} onChange={e => { if (e.target.value) setFecha(new Date(e.target.value + 'T12:00').getTime()) }} style={css('position:absolute;left:0;bottom:0;width:100%;height:1px;opacity:0;pointer-events:none;border:0')} />
        </button>
        <div style={css('flex:1;min-height:20px')} />
        <span className="glow g"><button className="btn gold" onClick={() => { guardarVista(i, val, fecha); alCerrar() }} style={css('height:56px')}>Guardar en Vistas</button></span>
      </div>
    </div>
  )
}
