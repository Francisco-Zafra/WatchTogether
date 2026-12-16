import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Sesion, Titulo, Usuario, Votos } from '../lib/tipos'
import { avisar, useApp, useUsuarios } from '../lib/almacen'
import { abrir, cerrar } from '../lib/nav'
import { elegir, meterPrisa, otraRonda, preferir, RANDOM } from '../lib/sesion'
import { imagen } from '../lib/tmdb'
import { año, duracion, nota, tamTitulo, unir } from '../lib/formato'
import { emitidas } from '../lib/series'
import { Avatar, Bombillas, Lienzo, Poster } from '../ui/base'
import { Bombilla, Dado } from '../ui/iconos'
import { css } from '../ui/css'
import { Tira } from './Carta'

const Datos = ({ t }: { t: Titulo }) => {
  const n = emitidas(t).length
  return (
    <span style={css("font:500 14px 'Inter',sans-serif;color:#ddd2bf")}>
      {unir(año(t.fecha), t.tipo === 'movie' ? duracion(t.duracion) : n && `${n} temp.`)}{t.nota > 0 && <> · <span style={css('color:#f1cd77;font-weight:700')}>★ {nota(t.nota)}</span></>}
    </span>
  )
}
const Pie = ({ abajo, hueco = 8, children }: { abajo: number; hueco?: number; children: ReactNode }) => <div style={css(`position:absolute;left:24px;right:24px;bottom:calc(var(--sab) + ${abajo}px);z-index:7;display:flex;flex-direction:column;gap:${hueco}px`)}>{children}</div>

function useOtraRonda(s: Sesion) {
  const [ocupado, setOcupado] = useState(false)
  return { ocupado, pedir: async () => {
    setOcupado(true)
    try { if (!await otraRonda(s)) avisar('No quedan sugerencias con esos filtros') } catch (e) { console.error(e); avisar('No se ha podido empezar') } finally { setOcupado(false) }
  } }
}

// ---------- Match ----------
const BOLA = (x: number, y: number, d: number, c: string) => <span style={css(`position:absolute;left:${x}px;top:${y}px;width:${d}px;height:${d}px;border-radius:50%;background:radial-gradient(circle at 40% 35%,${c})`)} />
/** Palomita de tres bolas; k es el tamaño: lejos, en medio o en primer plano. */
function Palomita({ x, y, r, d, k }: { x: number; y: number; r: number; d: number; k: 'lejos' | 'medio' | 'cerca' }) {
  const e = { lejos: 15 / 26, medio: 1, cerca: 54 / 26 }[k], f = { lejos: 'opacity:.45;filter:blur(1px)', medio: '', cerca: 'opacity:.9;filter:blur(2.5px)' }[k]
  return (
    <div className="cine" aria-hidden="true" style={css(`position:absolute;left:0;top:0;${k === 'lejos' ? '' : 'z-index:6;'}${f};pointer-events:none`)}>
      <div style={css(`animation:saltar .7s ${.6 + d * .3}s cubic-bezier(.2,1.3,.4,1) backwards`)}>
        <div style={css(`position:absolute;left:${x}px;top:${y}px;width:${26 * e}px;height:${22 * e}px;--r:${r}deg;transform:rotate(${r}deg);animation:bob 2.4s ease-in-out infinite;animation-delay:${d}s`)}>
          {BOLA(0, 6 * e, 13 * e, '#fffaf0,#f3dfb0')}{BOLA(8 * e, 0, 14 * e, '#fffaf0,#f0d49a')}{BOLA(13 * e, 8 * e, 12 * e, '#fff6e0,#e9c27a')}
        </div>
      </div>
    </div>
  )
}
const PALOMITAS = [
  [40, 250, 20, 1, 'lejos'], [336, 300, -30, 0, 'lejos'], [58, 470, 50, .4, 'lejos'], [320, 460, 10, 1, 'lejos'], [200, 96, -15, .8, 'lejos'],
  [56, 330, -20, 0, 'medio'], [312, 372, 35, .8, 'medio'], [66, 520, 15, .6, 'medio'], [300, 214, -40, 1.2, 'medio'],
  [-14, 150, 25, 0, 'cerca'], [330, 560, -20, .2, 'cerca'],
] as const
const CONFETI = [[92, 238, '#f1cd77', 30], [290, 262, '#c8283c', -40], [110, 560, '#f1cd77', 70], [276, 520, '#fff4dc', 15], [48, 400, '#c8283c', -20], [344, 420, '#f1cd77', 45], [160, 92, '#fff4dc', 60], [240, 70, '#f1cd77', -30]] as const

export function Match({ t, esta, seguir }: { t: Titulo; esta: () => void; seguir: () => void }) {
  const usuarios = useUsuarios()
  useEffect(() => { navigator.vibrate?.([60, 50, 120]) }, [])
  const brillo = (u: Usuario) => `box-shadow:0 0 0 3px #0c0909,0 0 18px ${u.color === 'dorado' ? 'rgba(224,182,90,.7)' : 'rgba(200,40,60,.7)'}`
  const p = <Poster t={t} w={230} h={345} r={12} grande />
  return (
    <div className="capa funde">
      <Lienzo fondo={t.poster && <img aria-hidden="true" alt="" src={imagen(t.poster, 'w342')!} style={css('position:absolute;left:-30%;top:-7%;width:160%;height:114%;object-fit:cover;filter:blur(40px) saturate(1.3);opacity:.7')} />}>
        <div aria-hidden="true" className="rayos cine" style={css('position:absolute;left:50%;top:350px;width:900px;height:900px;margin:-450px 0 0 -450px;border-radius:50%;background:repeating-conic-gradient(from 0deg,rgba(255,222,150,.09) 0deg 5deg,rgba(255,222,150,0) 5deg 15deg);-webkit-mask:radial-gradient(closest-side,#000 15%,rgba(0,0,0,0) 75%);mask:radial-gradient(closest-side,#000 15%,rgba(0,0,0,0) 75%);animation:spin 60s linear infinite')} />
        <div aria-hidden="true" style={css('position:absolute;left:0;right:0;top:-40px;height:640px;background:linear-gradient(180deg,rgba(255,236,190,.22),rgba(255,236,190,.04));clip-path:polygon(44% 0,56% 0,92% 100%,8% 100%);filter:blur(6px)')} />
        <div aria-hidden="true" style={css('position:absolute;inset:-40px -60px;background:radial-gradient(75% 55% at 50% 42%,rgba(12,9,9,0),rgba(12,9,9,.55) 70%,#0c0909 100%)')} />
        <div style={css('position:absolute;left:80px;top:196px;z-index:3;transform:perspective(900px) rotateY(-8deg) rotateX(3deg);filter:drop-shadow(0 0 50px rgba(224,182,90,.5)) drop-shadow(0 30px 30px rgba(0,0,0,.8));animation:asomar .6s cubic-bezier(.2,1.2,.4,1)')}>{p}</div>
        <div aria-hidden="true" style={css('position:absolute;left:80px;top:545px;z-index:2;transform:perspective(900px) rotateY(-8deg) rotateX(-3deg) scaleY(-1);transform-origin:50% 0;opacity:.22;-webkit-mask:linear-gradient(0deg,#000,rgba(0,0,0,0) 30%);mask:linear-gradient(0deg,#000,rgba(0,0,0,0) 30%);height:120px;overflow:hidden')}>{p}</div>
        <div style={css('position:absolute;left:0;top:0;width:390px;height:844px;z-index:5;transform:rotate(-4deg);transform-origin:195px 160px;animation:caerCartel .5s ease-out;pointer-events:none')}>
          <div style={css('position:absolute;left:48px;top:112px;width:294px;height:96px;border-radius:12px;background:#130c0b;box-shadow:0 0 0 3px #a8843c,0 24px 40px rgba(0,0,0,.75),0 0 60px rgba(224,182,90,.35)')} />
          <Bombillas x={59} y={123} w={272} h={74} nx={14} ny={4} encender />
          <h1 className="deco" style={css('position:absolute;left:48px;top:112px;width:294px;height:96px;margin:0;display:grid;place-items:center;font-size:54px;letter-spacing:.08em;color:#f6d78f;text-shadow:0 0 18px rgba(255,200,110,.85),0 0 2px #fff0c8')}>MATCH</h1>
        </div>
        <div style={css('position:absolute;left:148px;top:524px;z-index:6;display:flex')}>{usuarios.map((u, n) => <span key={u.uid} style={n ? css('margin-left:-14px') : undefined}><Avatar u={u} t={54} f={22} estilo={brillo(u)} /></span>)}</div>
        {PALOMITAS.map(([x, y, r, d, k]) => <Palomita key={`${x}${y}`} x={x} y={y} r={r} d={d} k={k} />)}
        {CONFETI.map(([x, y, c, r]) => <div key={`${x}${y}`} className="cine" aria-hidden="true" style={css(`position:absolute;z-index:4;left:${x}px;top:${y}px;width:4px;height:10px;border-radius:1px;background:${c};transform:rotate(${r}deg);opacity:.85;pointer-events:none`)} />)}
        <div style={css('position:absolute;left:24px;right:24px;top:608px;z-index:4;text-align:center;display:flex;flex-direction:column;align-items:center;gap:6px')}><span className="eyebrow" style={css('font-size:13px')}>Los dos dijisteis que sí</span><Datos t={t} /></div>
        <Pie abajo={40} hueco={10}>
          <span className="glow g"><button className="btn gold" onClick={esta} style={css('height:58px;font-size:17px')}>¡Esta!</button></span>
          <button className="btn ghost" onClick={seguir} style={css('height:52px;backdrop-filter:blur(8px)')}>Seguir buscando</button>
        </Pie>
      </Lienzo>
    </div>
  )
}

// ---------- Has acabado primero ----------
export function Esperando({ s, otro, lleva }: { s: Sesion; otro: Usuario; lleva: number }) {
  const n = s.mazo.length, va = Math.min(n, lleva + 1), [quieto, setQuieto] = useState(false)
  return (
    <Lienzo>
      <div aria-hidden="true" style={css('position:absolute;left:50%;top:330px;width:600px;height:600px;margin:-300px 0 0 -300px;background:radial-gradient(closest-side,rgba(200,40,60,.18),rgba(200,40,60,0))')} />
      <header style={css('position:relative;padding:58px 24px 0;display:flex;flex-direction:column;gap:8px')}>
        <span className="eyebrow">Fin del mazo</span><h1 className="deco" style={css('margin:0;font-size:44px;line-height:1.05;color:#f4ecdc')}>Has acabado primero</h1>
      </header>
      <div style={css('position:absolute;left:0;right:0;top:250px;display:flex;flex-direction:column;align-items:center;gap:22px')}>
        <div style={css(`position:relative;width:168px;height:168px;border-radius:50%;background:conic-gradient(#e0b65a 0deg ${va / n * 360}deg,rgba(244,236,220,.1) ${va / n * 360}deg);filter:drop-shadow(0 0 24px rgba(224,182,90,.35));display:grid;place-items:center`)}>
          <span style={css('width:150px;height:150px;border-radius:50%;background:#0c0909;display:grid;place-items:center')}><Avatar u={otro} t={108} f={44} /></span>
        </div>
        <span style={css("font:600 18px 'Inter',sans-serif;color:#f4ecdc")}>{otro.nombre} va por la {va} de {n}</span>
        <Tira n={n} va={va} />
      </div>
      <Pie abajo={34}>
        <button className="btn ghost" disabled={quieto} onClick={() => { meterPrisa(s.id); setQuieto(true); setTimeout(() => setQuieto(false), 4000) }} style={css('height:54px')}><Bombilla t={20} />Meterle prisa</button>
        <button className="btn text" onClick={cerrar} style={css('height:44px;font-size:14px')}>Salir de la sala</button>
      </Pie>
    </Lienzo>
  )
}

// ---------- Sin match ----------
export function Casi({ s, votos, titulo }: { s: Sesion; votos: Record<string, Votos>; titulo: (id: string) => Titulo | undefined }) {
  const usuarios = useUsuarios(), { ocupado, pedir } = useOtraRonda(s)
  return (
    <Lienzo>
      <div style={css('position:absolute;left:-60px;top:-140px;width:520px;height:400px;background:radial-gradient(closest-side,rgba(224,182,90,.12),rgba(224,182,90,0))')} />
      <header style={css('position:relative;padding:58px 24px 0;display:flex;flex-direction:column;gap:8px')}>
        <span className="eyebrow">Fin del mazo</span><h1 className="deco" style={css('margin:0;font-size:56px;line-height:1;color:#f4ecdc')}>Casi…</h1>
        <p style={css("margin:0;font:400 16px/1.5 'Inter',sans-serif;color:#b5a893")}>Ni un match esta vez.</p>
      </header>
      <main style={css('position:relative;padding:28px 0 0;display:flex;flex-direction:column;gap:26px')}>
        {usuarios.map(u => {
          const suyas = s.mazo.filter(id => votos[u.uid]?.[id] && titulo(id))
          return suyas.length > 0 && (
            <section key={u.uid} style={css('display:flex;flex-direction:column;gap:12px')}>
              <div style={css('display:flex;align-items:center;gap:10px;padding:0 24px')}><Avatar u={u} t={28} f={13} /><h2 style={css("margin:0;font:600 15px 'Inter',sans-serif;color:#f4ecdc")}>Solo {u.nombre} dijo que sí</h2></div>
              <div className="fila" style={css('gap:12px;padding:0 24px 20px;margin-bottom:-20px')}>
                {suyas.map(id => <button key={id} aria-label={`Ver ${titulo(id)!.titulo}`} onClick={() => abrir({ p: 'ficha', id, suelto: titulo(id) })} style={css('display:block;border:0;padding:0;background:none;cursor:pointer')}><Poster t={titulo(id)!} w={98} h={147} /></button>)}
              </div>
            </section>
          )
        })}
      </main>
      <Pie abajo={40}>
        {!s.atajos.includes(RANDOM) && <span className="glow g"><button className="btn gold" disabled={ocupado} onClick={() => void pedir()} style={css('height:58px;flex-direction:column;gap:0')}><span style={css("font:700 17px 'Inter',sans-serif")}>Otra ronda</span><span style={css("font:500 12px 'Inter',sans-serif;color:#4a2a0e")}>con 10 sugerencias nuevas</span></button></span>}
        <button className="btn text" onClick={cerrar}>Lo dejamos por hoy</button>
      </Pie>
    </Lienzo>
  )
}

// ---------- Elegir entre los matches ----------
export function FinMatches({ s, matches, titulo }: { s: Sesion; matches: string[]; titulo: (id: string) => Titulo | undefined }) {
  const usuarios = useUsuarios(), yo = useApp(e => e.cuenta!.uid), otro = usuarios.find(u => u.uid !== yo)
  const mia = s.elecciones[yo], suya = otro && s.elecciones[otro.uid]
  const [foco, setFoco] = useState(suya ?? matches[0]), [suerte, setSuerte] = useState(false)
  const { ocupado, pedir } = useOtraRonda(s), tocado = useRef(false), reloj = useRef(0)
  // Si el otro elige y aún no has tocado nada, se enseña la suya.
  useEffect(() => { if (suya && !tocado.current) setFoco(suya) }, [suya])
  // Cuando coincidís, esa es.
  useEffect(() => { if (mia && mia === suya) elegir(s, mia, matches) }, [mia, suya])
  useEffect(() => () => clearTimeout(reloj.current), [])
  const t = titulo(foco), n = matches.length
  const sortear = () => {
    setSuerte(true); tocado.current = true
    const fin = Math.floor(Math.random() * n), pasos = n === 1 ? 0 : n * 3 + fin
    const paso = (k: number) => { setFoco(matches[k % n]); if (k < pasos) reloj.current = window.setTimeout(() => paso(k + 1), 70 + k * 14); else reloj.current = window.setTimeout(() => elegir(s, matches[k % n], matches), 700) }
    paso(0)
  }
  return (
    <Lienzo>
      <div aria-hidden="true" style={css('position:absolute;left:50%;top:300px;width:640px;height:560px;margin:-280px 0 0 -320px;background:radial-gradient(closest-side,rgba(224,182,90,.2),rgba(224,182,90,0))')} />
      <header style={css('position:relative;padding:58px 24px 0;display:flex;flex-direction:column;gap:8px')}>
        <span className="eyebrow">Fin del mazo</span><h1 className="deco" style={css('margin:0;font-size:50px;line-height:1;color:#f4ecdc')}>{n} {n === 1 ? 'match' : 'matches'}</h1>
        <p style={css("margin:0;font:400 16px/1.5 'Inter',sans-serif;color:#b5a893")}>¿Cuál cae hoy?</p>
      </header>
      <div className="fila" style={css(`position:relative;${n > 3 ? '' : 'justify-content:center;'}gap:14px;padding:48px 20px 24px`)}>
        {matches.map(id => {
          const on = id === foco, m = titulo(id); if (!m) return null
          return (
            <button key={id} aria-pressed={on} aria-label={`Elegir ${m.titulo}`} disabled={suerte} onClick={() => { tocado.current = true; setFoco(id) }} style={css(`flex:none;position:relative;border:0;padding:0;background:none;cursor:pointer;border-radius:8px;transition:transform .2s,opacity .2s;${on ? 'opacity:1;box-shadow:0 0 0 2px #f1cd77,0 0 26px rgba(224,182,90,.55);transform:translateY(-8px)' : 'opacity:.8'}`)}>
              <Poster t={m} w={104} h={156} r={8} />
              <span style={css('position:absolute;right:-4px;bottom:-10px;display:flex;padding-left:6px')}>{usuarios.filter(u => s.elecciones[u.uid] === id).map(u => <span key={u.uid} style={css('margin-left:-6px;border-radius:50%;box-shadow:0 0 0 2px #0c0909')}><Avatar u={u} t={26} f={12} /></span>)}</span>
            </button>
          )
        })}
      </div>
      {t && <section style={css('position:relative;padding:16px 24px 0;text-align:center;display:flex;flex-direction:column;gap:6px')}>
        <h2 className="deco" style={css(`margin:0;font-size:${tamTitulo(t.titulo, 30, 342, 2)}px;color:#f6d78f`)}>{t.titulo}</h2><Datos t={t} />
        {otro && suya === foco && <span style={css("display:inline-flex;align-self:center;align-items:center;gap:8px;margin-top:10px;font:500 13px 'Inter',sans-serif;color:#b5a893")}><Avatar u={otro} t={22} f={11} />{otro.nombre} la quiere{mia && mia !== foco && ` · tú vas con ${titulo(mia)?.titulo}`}</span>}
      </section>}
      <Pie abajo={34}>
        <span className="glow g"><button className="btn gold" disabled={suerte || mia === foco} onClick={() => n === 1 ? elegir(s, foco, matches) : preferir(s.id, foco)} style={css('height:56px')}>Me vale esta</button></span>
        <button className="btn ghost" disabled={suerte} onClick={sortear} style={css('height:50px')}><Dado />Que lo decida la suerte</button>
        {s.atajos.includes(RANDOM)
          ? <button className="btn text" disabled={suerte} onClick={cerrar} style={css('height:40px;font-size:14px')}>Lo dejamos por hoy</button>
          : <button className="btn text" disabled={suerte || ocupado} onClick={() => void pedir()} style={css('height:40px;font-size:14px')}>Otra ronda</button>}
      </Pie>
    </Lienzo>
  )
}
