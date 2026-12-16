import { useState } from 'react'
import { nube } from '../lib/nube'
import { avisar, fijar, useApp } from '../lib/almacen'
import { Bombillas, Lienzo } from '../ui/base'
import { css } from '../ui/css'

async function entrar() {
  try { await nube.entrar() } catch (e) {
    const c = (e as { code?: string }).code
    if (c !== 'auth/popup-closed-by-user' && c !== 'auth/cancelled-popup-request') { console.error(e); avisar('No se ha podido entrar') }
  }
}

export function Login() {
  const [ocupado, setOcupado] = useState(false)
  return (
    <Lienzo recorte={0} fondo={<>
      <div className="curtain" style={css('position:absolute;inset:0')} />
      <div style={css('position:absolute;inset:0;background:radial-gradient(60% 40% at 50% 42%,rgba(255,214,140,.32),rgba(255,214,140,0) 70%),radial-gradient(120% 70% at 50% 110%,rgba(0,0,0,.85),rgba(0,0,0,0) 60%)')} />
      <div className="valance" />
    </>}>
      <div style={css('position:absolute;left:30px;top:250px;width:330px;height:230px;border-radius:14px;background:#130c0b;box-shadow:0 0 0 3px #a8843c,0 30px 60px rgba(0,0,0,.7),0 0 60px rgba(224,182,90,.25)')} />
      <Bombillas x={42} y={262} w={306} h={206} nx={14} ny={9} />
      <div style={css('position:absolute;left:30px;top:250px;width:330px;height:230px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px')}>
        <span className="eyebrow" style={css('font-size:13px')}>Sesión privada · 2 butacas</span>
        <h1 className="deco" style={css('margin:6px 0 0;font-size:50px;line-height:.98;text-align:center;color:#f6d78f;text-shadow:0 0 18px rgba(255,200,110,.75),0 0 2px #fff0c8')}>Watch<br />Together</h1>
      </div>
      <p style={css("position:absolute;left:40px;right:40px;top:510px;margin:0;text-align:center;font:500 17px/1.5 'Inter',sans-serif;color:#fbeedd;text-shadow:0 2px 10px rgba(0,0,0,.8)")}>Dos butacas, un mando<br />y cero discusiones.</p>
      <div style={css('position:absolute;left:24px;right:24px;bottom:calc(var(--sab) + 48px);display:flex;flex-direction:column;gap:16px;align-items:stretch;z-index:4')}>
        <span className="glow n">
          <button className="btn" disabled={ocupado} onClick={() => { setOcupado(true); void entrar().finally(() => setOcupado(false)) }} style={css('background:#fbf3e4;color:#1a1208;height:58px')}>
            <span style={css("width:28px;height:28px;border-radius:50%;border:2px solid #1a1208;display:grid;place-items:center;font:700 15px 'Inter',sans-serif")}>G</span>Entrar con Google
          </button>
        </span>
      </div>
    </Lienzo>
  )
}

const HOJA = 'background:repeating-linear-gradient(45deg,rgba(0,0,0,.22) 0 1.5px,rgba(0,0,0,0) 1.5px 22px),repeating-linear-gradient(-45deg,rgba(0,0,0,.22) 0 1.5px,rgba(0,0,0,0) 1.5px 22px),linear-gradient(180deg,#7a1020,#4a0811);box-shadow:inset 0 0 0 4px #3a0710,inset 0 0 30px rgba(0,0,0,.6);position:relative;width:118px;height:270px;'
const Puerta = ({ lado }: { lado: 'left' | 'right' }) => (
  <div style={css(`${HOJA}border-radius:${lado === 'right' ? '10px 0 0 10px' : '0 10px 10px 0'}`)}>
    <div style={css('position:absolute;left:34px;top:40px;width:50px;height:50px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#2a2220,#0b0808);box-shadow:0 0 0 4px #a8843c')} />
    <div style={css(`position:absolute;${lado}:12px;top:140px;width:8px;height:56px;border-radius:4px;background:linear-gradient(90deg,#f1cd77,#a8843c)`)} />
  </div>
)

export function SinAcceso() {
  const correo = useApp(e => e.correoRechazado)
  return (
    <Lienzo>
      <div style={css('position:absolute;left:0;right:0;top:0;height:520px;background:radial-gradient(50% 60% at 50% 30%,rgba(255,214,140,.12),rgba(255,214,140,0) 70%)')} />
      <div style={css('position:absolute;left:70px;top:120px;display:flex;gap:4px;filter:drop-shadow(0 30px 40px rgba(0,0,0,.8))')}><Puerta lado="right" /><Puerta lado="left" /></div>
      <div style={css('position:absolute;left:104px;top:236px;width:182px;height:56px;transform:rotate(-4deg);border-radius:6px;background:linear-gradient(180deg,#f1cd77,#c8963f);display:grid;place-items:center;box-shadow:0 10px 20px rgba(0,0,0,.6)')}>
        <span className="deco" style={css('font-size:22px;color:#2a1608;letter-spacing:.06em;white-space:nowrap')}>SALA CERRADA</span>
      </div>
      <div style={css('position:absolute;left:122px;top:196px;width:1.5px;height:44px;background:#a8843c;transform:rotate(-22deg)')} />
      <div style={css('position:absolute;left:266px;top:190px;width:1.5px;height:46px;background:#a8843c;transform:rotate(18deg)')} />
      <div style={css('position:absolute;left:32px;right:32px;top:430px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:14px')}>
        <h1 className="deco" style={css('margin:0;font-size:34px;line-height:1.1;color:#f4ecdc')}>Esta app no es para ti</h1>
        <p style={css("margin:0;font:400 16px/1.55 'Inter',sans-serif;color:#f4ecdc")}>{correo}</p>
      </div>
      <div style={css('position:absolute;left:24px;right:24px;bottom:calc(var(--sab) + 48px);display:flex;flex-direction:column;gap:10px')}>
        <button className="btn ghost" style={css('height:56px')} onClick={() => { fijar({ fase: 'fuera' }); void entrar() }}>Probar con otra cuenta</button>
      </div>
    </Lienzo>
  )
}
