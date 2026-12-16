import type { Sesion, Usuario } from '../lib/tipos'
import { useUsuarios } from '../lib/almacen'
import { cerrar } from '../lib/nav'
import { Avatar, Lienzo } from '../ui/base'
import { Visto } from '../ui/iconos'
import { css } from '../ui/css'

export const TIPO_SESION = { movie: 'Pelis', tv: 'Series', ambos: 'Las dos' }

export function Sala({ s, cuenta }: { s: Sesion; cuenta: number | null }) {
  const usuarios = useUsuarios(), n = cuenta ?? 3
  return (
    <Lienzo>
      <div style={css('position:absolute;left:50%;top:-60px;width:640px;height:760px;margin-left:-320px;background:radial-gradient(45% 50% at 50% 42%,rgba(255,236,190,.16),rgba(255,236,190,0) 70%)')} />
      <header style={css('position:relative;z-index:2;padding:58px 20px 0;display:flex;justify-content:space-between;align-items:center')}>
        <span className="eyebrow">Sala de espera</span>
        <span style={css("font:500 13px 'Inter',sans-serif;color:#b5a893")}>{TIPO_SESION[s.tipo]} · {s.mazo.length} {s.mazo.length === 1 ? 'carta' : 'cartas'}</span>
      </header>
      <div aria-hidden="true" style={css('position:absolute;left:0;right:0;top:96px;height:410px;background:#17110e;box-shadow:0 20px 50px rgba(0,0,0,.6);-webkit-mask:linear-gradient(180deg,rgba(0,0,0,0),#000 14%,#000 86%,rgba(0,0,0,0));mask:linear-gradient(180deg,rgba(0,0,0,0),#000 14%,#000 86%,rgba(0,0,0,0))')}>
        {[12, 364].map(x => [...Array(11).keys()].map(k => <span key={`${x}${k}`} style={css(`position:absolute;left:${x}px;top:${12 + k * 34}px;width:14px;height:20px;border-radius:3px;background:#0c0909`)} />))}
        <div style={css('position:absolute;left:50px;top:-178px;width:290px;height:218px;border-radius:4px;background:#a89c88;opacity:.5')} />
        <div style={css('position:absolute;left:50px;top:286px;width:290px;height:218px;border-radius:4px;background:#a89c88;opacity:.5')} />
      </div>
      <Fotograma n={n} gira={cuenta !== null} />
      {cuenta !== null && <p className="deco funde" style={css('position:absolute;left:0;right:0;top:514px;margin:0;text-align:center;font-size:24px;color:#f1cd77')}>¡Silencio, que empieza!</p>}
      <div style={css('position:absolute;left:0;right:0;top:558px;display:flex;justify-content:center;gap:6px')}>
        {usuarios.map((u, k) => <Butaca key={u.uid} u={u} numero={12 + k} lista={!!s.participantes[u.uid]?.listo} />)}
      </div>
      <div style={css('position:absolute;left:24px;right:24px;bottom:calc(var(--sab) + 34px);display:flex')}><button className="btn text" onClick={cerrar} style={css('flex:1')}>Salir de la sala</button></div>
    </Lienzo>
  )
}

const CENTRO = 'position:absolute;left:50%;top:50%;'
function Fotograma({ n, gira }: { n: number; gira: boolean }) {
  return (
    <div role="img" aria-label={`Cuenta atrás: ${n}`} style={css('position:absolute;left:0;top:0;z-index:1;filter:drop-shadow(0 0 30px rgba(255,236,190,.25))')}>
      <div className="flick" style={css('position:absolute;left:50px;top:150px;width:290px;height:218px;overflow:hidden;border-radius:4px;background:radial-gradient(70% 70% at 50% 50%,#d9cfbd,#a89c88 75%,#7d725f);animation:flick .18s steps(2) infinite')}>
        {gira && <div key={n} style={css(CENTRO + 'width:420px;height:420px;margin:-210px 0 0 -210px;background:conic-gradient(from 0deg,rgba(40,30,20,.55) 0deg 128deg,rgba(40,30,20,0) 128deg);animation:spin 1s linear infinite')} />}
        <span style={css('position:absolute;left:0;right:0;top:50%;height:2px;margin-top:-1px;background:#1a120c')} />
        <span style={css('position:absolute;top:0;bottom:0;left:50%;width:2px;margin-left:-1px;background:#1a120c')} />
        <span style={css(CENTRO + 'width:196px;height:196px;margin:-98px 0 0 -98px;border-radius:50%;box-shadow:inset 0 0 0 3px #1a120c,0 0 0 1px rgba(255,255,255,.25)')} />
        <span style={css(CENTRO + 'width:164px;height:164px;margin:-82px 0 0 -82px;border-radius:50%;box-shadow:inset 0 0 0 3px #f4ecdc')} />
        <span style={css("position:absolute;inset:0;display:grid;place-items:center;font:700 150px/1 'Inter','Helvetica Neue',sans-serif;color:#120c08;letter-spacing:-.04em")}>{n}</span>
        <div className="cine">
          {[[46, 'rgba(255,255,255,0.35)'], [201, 'rgba(0,0,0,0.25)'], [247, 'rgba(255,255,255,0.2)']].map(([x, c]) => <span key={x} style={css(`position:absolute;left:${x}px;top:0;bottom:0;width:1px;background:${c}`)} />)}
          {[[38, 40, 3, 2], [232, 170, 2, 2], [120, 190, 4, 3], [260, 52, 2, 3], [70, 150, 2, 2]].map(([x, y, w, h]) => <span key={x} style={css(`position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-radius:50%;background:rgba(20,14,10,.55)`)} />)}
        </div>
        <span style={css('position:absolute;inset:0;box-shadow:inset 0 0 40px rgba(40,25,10,.6)')} />
      </div>
    </div>
  )
}

const BRAZO = 'position:absolute;top:52px;width:18px;height:78px;border-radius:4px 4px 2px 2px;background:linear-gradient(90deg,#1c0f0c,#2e1814 50%,#1c0f0c);box-shadow:inset 0 0 0 1px rgba(0,0,0,.4);'
const APOYO = 'position:absolute;top:46px;width:26px;height:11px;border-radius:6px;background:linear-gradient(180deg,#6b4a2c,#3e2716);box-shadow:0 3px 6px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,220,170,.25);'
function Butaca({ u, numero, lista }: { u: Usuario; numero: number; lista: boolean }) {
  return (
    <div style={css('display:flex;flex-direction:column;align-items:center;gap:10px')}>
      <div style={css('position:relative;width:118px;height:130px')}>
        <div style={css('position:absolute;left:16px;top:0;width:86px;height:84px;border-radius:34px 34px 10px 10px;background:repeating-linear-gradient(90deg,rgba(0,0,0,0) 0 27px,rgba(40,0,8,.35) 27px 29px),radial-gradient(90% 80% at 50% 25%,#d23347,#9c1628 60%,#5c0914);box-shadow:inset 0 -12px 18px rgba(0,0,0,.4),inset 0 2px 0 rgba(255,180,180,.2)')} />
        <div style={css("position:absolute;left:47px;top:6px;width:24px;height:10px;border-radius:2px;background:linear-gradient(180deg,#f1cd77,#b8893e);display:grid;place-items:center;font:700 7px/1 'Inter',sans-serif;color:#3a220c")}>{numero}</div>
        {/* La butaca está vacía hasta que llega. */}
        {lista && <div className="funde" style={css('position:absolute;left:37px;top:22px')}><Avatar u={u} t={44} f={18} /></div>}
        <div style={css('position:absolute;left:12px;top:74px;width:94px;height:28px;border-radius:10px 10px 16px 16px;background:linear-gradient(180deg,#c42a3e,#8e1324 70%,#6a0d1b);box-shadow:0 6px 10px rgba(0,0,0,.55),inset 0 2px 0 rgba(255,190,190,.25)')} />
        <div style={css('position:absolute;left:22px;top:102px;width:74px;height:22px;background:linear-gradient(180deg,#140a08,#0c0606)')} />
        <div style={css(BRAZO + 'left:0')} /><div style={css(APOYO + 'left:-3px')} />
        <div style={css(BRAZO + 'right:0')} /><div style={css(APOYO + 'right:-3px')} />
        <div style={css('position:absolute;right:1px;top:44px;width:18px;height:7px;border-radius:50%;background:#0f0806;box-shadow:inset 0 0 0 2px #8a6a44')} />
        <div style={css('position:absolute;left:-6px;right:-6px;bottom:-4px;height:8px;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.6),rgba(0,0,0,0))')} />
      </div>
      <span style={css("font:600 15px 'Inter',sans-serif")}>{u.nombre}</span>
      {/* El perfil rojo es el de Elena en el diseño: de ahí "Lista". */}
      <span style={css(`display:flex;align-items:center;gap:5px;font:600 13px 'Inter',sans-serif;color:#f1cd77;visibility:${lista ? 'visible' : 'hidden'}`)}><Visto t={14} />{u.color === 'rojo' ? 'Lista' : 'Listo'}</span>
    </div>
  )
}
