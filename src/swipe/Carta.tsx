import { memo, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import type { Item, Titulo } from '../lib/tipos'
import type { Sorpresa } from '../lib/sesion'
import { useUsuarios } from '../lib/almacen'
import { cerrar } from '../lib/nav'
import { siguienteJuntos, emitidas } from '../lib/series'
import { año, duracion, nota, tamTitulo } from '../lib/formato'
import { verTrailer } from '../pantallas/Ficha'
import { Avatar, Lienzo, NOMBRE_TIPO, Poster } from '../ui/base'
import { Bombilla, Dado, Equis, Info, Mas, Ojo, Play, Visto } from '../ui/iconos'
import { css } from '../ui/css'

export interface DatosCarta { id: string; t: Titulo; item?: Item; sorpresa?: Sorpresa }

/** Un fotograma por carta. */
export const Tira = memo(function Tira({ n, va }: { n: number; va: number }) {
  const agujeros = <div style={css('display:flex;gap:5px;padding:0 4px')}>{[...Array(n).keys()].map(k => <span key={k} style={css('width:3px;height:3px;border-radius:1px;background:#0c0909')} />)}</div>
  return (
    <div role="progressbar" aria-label={`Carta ${va} de ${n}`} aria-valuenow={va} aria-valuemax={n} style={css('display:flex;flex-direction:column;gap:3px;padding:4px 6px;border-radius:4px;background:#2a201c')}>
      {agujeros}
      <div style={css('display:flex;gap:2px')}>{[...Array(n).keys()].map(k => <span key={k} style={css(`flex:none;width:6px;height:11px;border-radius:1.5px;background:${k < va - 1 ? '#e0b65a' : k === va - 1 ? '#fff4dc;box-shadow:0 0 8px #fff4dc' : 'rgba(244,236,220,.14)'}`)} />)}</div>
      {agujeros}
    </div>
  )
})

/** izq: no · der: sí · arriba: ya la he visto. */
export type Lado = 'izq' | 'der' | 'arriba'
/** A solas la carta es más corta: deja sitio a los tres botones con su texto. `y` es por donde se corta la entrada. */
interface Medida { h: number; y: number }
const NORMAL: Medida = { h: 540, y: 392 }, CORTA: Medida = { h: 520, y: 376 }
const entrada = ({ h, y }: Medida) => {
  const m = `radial-gradient(circle at 0 ${y}px,transparent 13px,#000 13.5px) left/51% 100% no-repeat,radial-gradient(circle at 100% ${y}px,transparent 13px,#000 13.5px) right/51% 100% no-repeat`
  return `position:relative;width:330px;height:${h}px;border-radius:22px;overflow:hidden;-webkit-mask:${m};mask:${m};`
}
const REVES = 'border-radius:22px;background:radial-gradient(120% 80% at 50% 0%,#4a1626,#1c0f12 70%);box-shadow:inset 0 0 0 1.5px rgba(224,182,90,.5);display:grid;place-items:center;color:rgba(224,182,90,.7);'
export const Dorso = ({ x, y, giro, o }: { x: number; y: number; giro: number; o: number }) => (
  <div aria-hidden="true" style={css(`position:absolute;left:${x}px;top:${y}px;transform:rotate(${giro}deg);opacity:${o}`)}><div style={css(REVES + 'width:302px;height:500px')}><Dado t={64} g={1.4} /></div></div>
)

/** Todas las posturas con la misma forma, para que el navegador pueda animar de una a otra. */
const postura = (x: number, y: number, giro: number, escala = 1) => `translate(${x}px,${y}px) rotate(${giro}deg) scale(${escala})`
const DELANTE = postura(0, 0, 0), DETRAS = postura(16, -43, -2.5, .915), AL_FONDO = postura(42, -40, -7, .915)
const VUELO = 320
const HALOS: Record<Lado, string> = { der: '224,182,90,.32', izq: '200,40,60,.22', arriba: '255,244,220,.2' }, BORDES: Record<Lado, string> = { der: '224,182,90', izq: '255,120,120', arriba: '255,244,220' }
const QUIETA = { id: '', x: 0, y: 0, suelta: true }
const tope = (n: number) => Math.max(-1, Math.min(1, n / 110))
/** Dónde va la carta y cuánto se enciende cada luz con el dedo en (x, y). */
function mirar(x: number, y: number, puedeVer: boolean, vuela: Lado | null) {
  const sube = puedeVer && -y > Math.abs(x), p = vuela ? { der: 1, izq: -1, arriba: 0 }[vuela] : sube ? 0 : tope(x)
  const der = Math.max(0, p), izq = Math.max(0, -p), arriba = vuela === 'arriba' ? 1 : vuela || !sube ? 0 : tope(-y)
  return {
    sube, luces: { der, izq, arriba, velo: vuela ? 0 : izq * .6, halo: vuela ? 0 : der } as Record<Luz, number>,
    transform: vuela === 'arriba' ? postura(x * .35, -760, 0) : vuela ? postura(p * 520, y - 30, p * 24) : postura(x * (sube ? .35 : 1), y * (sube ? 1 : .35), p * 8),
  }
}
/** Lo que lleva `data-luz` cambia de opacidad con el arrastre. */
type Luz = Lado | 'velo' | 'halo'

/** `devuelta` cambia cuando se cancela "ya la he visto": la carta vuelve a la mesa. */
export function Mesa({ cartas, pos, votar, toque = 0, devuelta = 0, solo = false, cabecera }: {
  cartas: DatosCarta[]; pos: number; votar: (id: string, lado: Lado) => void; toque?: number; devuelta?: number; solo?: boolean; cabecera?: ReactNode
}) {
  const usuarios = useUsuarios(), c = cartas[pos]
  // Todo va atado a la carta: así, al irse, no vuelve al centro mientras llega el voto.
  const [arrastre, setD] = useState(QUIETA), [ida, setIda] = useState<{ id: string; lado: Lado } | null>(null), [girada, setGirada] = useState('')
  const ini = useRef<{ x: number; y: number; t: number; k: number; dx: number; dy: number; luces: HTMLElement[] } | null>(null), mesa = useRef<HTMLDivElement>(null)
  const d = arrastre.id === c.id ? arrastre : QUIETA, vuela = ida?.id === c.id ? ida.lado : null
  const medida = solo ? CORTA : NORMAL, puedeVer = !!c.sorpresa
  const { luces, transform } = mirar(d.x, d.y, puedeVer, vuela), pasoLuz = d.suelta || vuela ? 'opacity .3s' : 'none'
  useEffect(() => { if (devuelta) { setIda(null); setD(QUIETA) } }, [devuelta])
  const soltar = () => setD(QUIETA)
  /** Fin del arrastre: React se pone al día de dónde ha quedado la carta antes de animarla. */
  const dejar = () => {
    const i = ini.current; ini.current = null
    if (i) flushSync(() => setD({ id: c.id, x: i.dx, y: i.dy, suelta: false }))
    return i
  }

  const echar = (lado: Lado) => {
    if (vuela) return
    setIda({ id: c.id, lado })
    setTimeout(() => votar(c.id, lado), VUELO)
  }
  // La de arriba y las dos siguientes ya montadas: la que sale se va y la de detrás crece hasta su sitio.
  const estilo = (n: number): CSSProperties => {
    if (n === 0) return {
      zIndex: 3, cursor: 'grab', touchAction: 'none',
      transform,
      transition: vuela ? `transform ${VUELO}ms ease-in` : d.suelta ? 'transform .25s cubic-bezier(.2,1.2,.4,1)' : 'none',
      willChange: 'transform',
    }
    const puesto = vuela ? n - 1 : n
    return {
      zIndex: 1, pointerEvents: 'none', transform: [DELANTE, DETRAS, AL_FONDO][puesto], opacity: [1, .85, 0][puesto],
      transition: `transform ${VUELO}ms cubic-bezier(.3,.7,.3,1),opacity ${VUELO}ms`,
    }
  }

  return (
    <div ref={mesa} className="capa"><Lienzo>
      {/* El halo de siempre va pintado en el fondo; aparte, solo el que enciende el arrastre: son enormes y cada uno cuesta en cada fotograma. */}
      <div aria-hidden="true" style={css(HALO + (solo ? `top:380px;background:radial-gradient(closest-side,rgba(255,244,220,.06),rgba(0,0,0,0))` : 'top:360px;background:radial-gradient(closest-side,rgba(224,182,90,.08),rgba(224,182,90,.02) 55%,rgba(224,182,90,0))'))} />
      {solo ? (['izq', 'der', 'arriba'] as const).map(l => <div key={l} aria-hidden="true" data-luz={l} style={{ ...css(HALO + `top:380px;background:radial-gradient(closest-side,rgba(${HALOS[l]}),rgba(0,0,0,0));will-change:opacity`), transition: pasoLuz, opacity: luces[l] }} />)
      : <div aria-hidden="true" data-luz="halo" style={{ ...css(HALO + 'top:360px;background:radial-gradient(closest-side,rgba(224,182,90,.26),rgba(224,182,90,.06) 55%,rgba(224,182,90,0));will-change:opacity'), transition: pasoLuz, opacity: luces.halo }} />}
      {cabecera ?? <header style={css('position:relative;z-index:6;padding:54px 16px 0;display:flex;align-items:center;justify-content:space-between;gap:10px')}>
        <button className="ib" aria-label="Salir del swipe" onClick={cerrar} style={css('width:var(--toque);height:var(--toque);flex:none')}><Equis t={20} /></button>
        <Tira n={cartas.length} va={pos + 1} />
        <span key={toque} style={css(`display:flex;${toque ? 'animation:toque .7s' : ''}`)}>{usuarios.map((u, n) => <span key={u.uid} style={n ? css('margin-left:-8px;box-shadow:0 0 0 2px #0c0909;border-radius:50%') : undefined}><Avatar u={u} t={30} f={14} /></span>)}</span>
      </header>}
      {solo ? pos + 2 < cartas.length && <Dorso x={44} y={140} giro={-7} o={.6} /> : pos + 2 < cartas.length && <div aria-hidden="true" style={css('position:absolute;left:44px;top:140px;width:302px;height:500px;border-radius:22px;background:#2a1e1a;transform:rotate(-7deg);opacity:.7')} />}
      {!solo && <div aria-hidden="true" data-luz="velo" style={{ ...css('position:absolute;inset:-60px;z-index:2;background:#050303;pointer-events:none;will-change:opacity'), transition: pasoLuz, opacity: luces.velo }} />}
      {cartas.slice(pos, pos + 3).map((x, n) => ({ x, n })).reverse().map(({ x, n }) => (
        <div key={x.id} aria-hidden={n > 0} inert={n > 0} style={{ ...css('position:absolute;left:30px;top:124px;transform-origin:50% 120%'), ...estilo(n) }}
          onPointerDown={e => {
            if (n || vuela || (e.target as HTMLElement).closest('button')) return
            e.currentTarget.setPointerCapture(e.pointerId)
            // El lienzo puede estar escalado: el dedo va en píxeles reales.
            const k = e.currentTarget.offsetWidth ? e.currentTarget.getBoundingClientRect().width / e.currentTarget.offsetWidth : 1
            ini.current = { x: e.clientX, y: e.clientY, t: e.timeStamp, k, dx: 0, dy: 0, luces: [...mesa.current!.querySelectorAll<HTMLElement>('[data-luz]')] }; setD({ id: x.id, x: 0, y: 0, suelta: false })
          }}
          // Mientras hay dedo se escribe directo en el DOM: pasar por React en cada movimiento se come fotogramas.
          onPointerMove={e => {
            const i = ini.current; if (!i) return
            i.dx = (e.clientX - i.x) / i.k; i.dy = (e.clientY - i.y) / i.k
            const m = mirar(i.dx, i.dy, puedeVer, null)
            e.currentTarget.style.transform = m.transform
            i.luces.forEach(l => { l.style.opacity = String(m.luces[l.dataset.luz as Luz]) })
          }}
          onPointerUp={e => {
            const i = dejar(); if (!i) return
            const { sube } = mirar(i.dx, i.dy, puedeVer, null), ms = Math.max(1, e.timeStamp - i.t), va = (n: number) => Math.abs(n) > 100 || (Math.abs(n / ms) > .6 && Math.abs(n) > 30)
            if (va(sube ? i.dy : i.dx)) echar(sube ? 'arriba' : i.dx > 0 ? 'der' : 'izq'); else soltar()
          }}
          onPointerCancel={() => { dejar(); soltar() }}>
          <div aria-hidden="true" style={css(BORDE + `box-shadow:${SOMBRA}`)} />
          {n === 0 && <><Aura luz="der" o={luces.der} /><Aura luz="arriba" o={luces.arriba} />{solo && <Aura luz="izq" o={luces.izq} />}</>}
          {/* A solas el mazo está boca abajo: la carta se destapa al llegar arriba. */}
          <div key={solo && n ? 'dorso' : String(girada === x.id)} style={girada === x.id || (solo && !n && pos) ? css('animation:girar .28s ease-out') : undefined}>
            {solo && n ? <div style={css(REVES + `width:330px;height:${medida.h}px`)}><Dado t={70} g={1.4} /></div>
              : girada === x.id ? <Reverso c={x} m={medida} girar={setGirada} /> : <Cara c={x} m={medida} solo={solo} girar={setGirada} />}
          </div>
          {n === 0 && (solo ? <>
            <Sello luz="der" texto="A PENDIENTES" color="241,205,119" hex="#f1cd77" sitio="left:20px;top:26px" giro={-14} o={luces.der} peq />
            <Sello luz="izq" texto="NO ME INTERESA" color="255,120,120" hex="#ff9b9b" sitio="right:18px;top:26px" giro={14} o={luces.izq} peq />
          </> : <>
            <Sello luz="der" texto="¡ESTA!" color="241,205,119" hex="#f1cd77" sitio="left:22px;top:24px" giro={-14} o={luces.der} />
            <Sello luz="izq" texto="PASO" color="221,210,191" hex="#ddd2bf" sitio="right:22px;top:24px" giro={14} o={luces.izq} />
          </>)}
          {n === 0 && puedeVer && <div style={css(`position:absolute;left:0;right:0;top:0;height:${medida.y - 70}px;display:flex;justify-content:center;align-items:flex-end;pointer-events:none`)}>
            <Sello luz="arriba" texto="YA LA HE VISTO" color="255,244,220" hex="#fff4dc" sitio="" giro={-4} o={luces.arriba} peq icono={<Ojo t={22} g={2.2} />} />
          </div>}
        </div>
      ))}
      {solo ? (
        <div style={css('position:absolute;left:0;right:0;bottom:calc(var(--sab) + 30px);z-index:6;display:flex;justify-content:center;align-items:flex-end;gap:30px')}>
          <button aria-label="No me interesa" onClick={() => echar('izq')} style={css(BOTON)}>
            <span style={css('position:relative;display:block;width:84px;height:56px')}>
              <span style={css('position:absolute;left:0;top:2px;width:42px;height:50px;background:#3a2c26;clip-path:polygon(0 0,100% 0,88% 18%,100% 34%,86% 52%,100% 70%,88% 86%,100% 100%,0 100%);border-radius:8px 0 0 8px;transform:rotate(-8deg)')} />
              <span style={css('position:absolute;right:0;top:2px;width:42px;height:50px;background:#3a2c26;clip-path:polygon(0 0,100% 0,100% 100%,0 100%,12% 86%,0 70%,14% 52%,0 34%,12% 18%);border-radius:0 8px 8px 0;transform:rotate(8deg)')} />
              <span style={css('position:absolute;inset:0;display:grid;place-items:center;color:#ddd2bf')}><Equis t={22} g={2.6} /></span>
            </span><span style={css(PIE)}>No me interesa</span>
          </button>
          <button aria-label="Ya la he visto" onClick={() => echar('arriba')} style={css(BOTON)}>{OJO}<span style={css(PIE)}>Ya la he visto</span></button>
          <button aria-label="A Pendientes" onClick={() => echar('der')} style={css(BOTON)}>
            <span style={css('display:block;border-radius:8px;box-shadow:0 0 44px rgba(224,182,90,.5),0 8px 20px rgba(0,0,0,.6)')}><span className="ticket" style={css('width:92px;height:60px;color:#1a1208')}><Mas t={26} g={2.8} /></span></span><span style={css(PIE)}>A Pendientes</span>
          </button>
        </div>
      ) :
      <div style={css(`position:absolute;left:0;right:0;bottom:calc(var(--sab) + 40px);z-index:6;display:flex;justify-content:center;align-items:center;gap:${puedeVer ? 30 : 70}px`)}>
        <button aria-label="Paso" onClick={() => echar('izq')} style={css('position:relative;width:92px;height:60px;border:0;background:none;padding:0;cursor:pointer')}>
          <span style={css('position:absolute;left:0;top:4px;width:46px;height:52px;background:#3a2c26;clip-path:polygon(0 0,100% 0,88% 18%,100% 34%,86% 52%,100% 70%,88% 86%,100% 100%,0 100%);border-radius:8px 0 0 8px;transform:rotate(-8deg)')} />
          <span style={css('position:absolute;right:0;top:4px;width:46px;height:52px;background:#3a2c26;clip-path:polygon(0 0,100% 0,100% 100%,0 100%,12% 86%,0 70%,14% 52%,0 34%,12% 18%);border-radius:0 8px 8px 0;transform:rotate(8deg)')} />
          <span style={css('position:absolute;inset:0;display:grid;place-items:center;color:#ddd2bf')}><Equis t={24} g={2.6} /></span>
        </button>
        {puedeVer && <button onClick={() => echar('arriba')} style={css(BOTON)}>{OJO}<span style={css(PIE)}>Ya la he visto</span></button>}
        <button aria-label="¡Esta!" onClick={() => echar('der')} style={css('border:0;background:none;padding:0;cursor:pointer;border-radius:8px;box-shadow:0 0 44px rgba(224,182,90,.55),0 8px 20px rgba(0,0,0,.6)')}>
          <span className="ticket" style={css('width:104px;height:66px;color:#1a1208')}><Visto t={30} g={3} /></span>
        </button>
      </div>}
    </Lienzo></div>
  )
}
// Sombras fijas a las que solo les cambia la opacidad: animar `filter` obliga al móvil a redibujar la carta entera en cada fotograma.
const SOMBRA = '0 26px 60px rgba(0,0,0,.7)'
const aura = (l: Lado) => `0 0 4px rgba(${BORDES[l]},${l === 'izq' ? .7 : .9}),0 0 52px rgba(${l === 'izq' ? '200,40,60' : BORDES[l]},${{ der: .5, izq: .22, arriba: .2 }[l]})`
const AURAS: Record<Lado, string> = { der: aura('der'), izq: aura('izq'), arriba: aura('arriba') }
const BORDE = 'position:absolute;inset:0;border-radius:22px;pointer-events:none;', HALO = 'position:absolute;left:50%;width:700px;height:700px;margin:-350px 0 0 -350px;pointer-events:none;'
const Aura = ({ luz, o }: { luz: Lado; o: number }) => <div aria-hidden="true" data-luz={luz} style={{ ...css(BORDE + `box-shadow:${AURAS[luz]};will-change:opacity`), opacity: o }} />
const BOTON = 'display:flex;flex-direction:column;align-items:center;gap:8px;border:0;background:none;padding:0;cursor:pointer', PIE = "font:600 11px 'Inter',sans-serif;color:#b5a893"
const OJO = <span style={css('width:56px;height:56px;border-radius:50%;display:grid;place-items:center;background:rgba(244,236,220,.1);box-shadow:inset 0 0 0 1.5px rgba(244,236,220,.35);color:#fff4dc')}><Ojo t={26} g={1.9} /></span>

const Sello = ({ luz, texto, color, hex, sitio, giro, o, peq, icono }: { luz: Lado; texto: string; color: string; hex: string; sitio: string; giro: number; o: number; peq?: boolean; icono?: ReactNode }) => (
  <div aria-hidden="true" data-luz={luz} style={{ ...css(`${sitio && `position:absolute;${sitio};`}transform:rotate(${giro}deg);display:inline-flex;align-items:center;gap:8px;white-space:nowrap;padding:${peq ? 4 : 2}px 14px;border-radius:8px;box-shadow:inset 0 0 0 3px ${hex},0 0 18px rgba(${color},.6);background:rgba(${peq ? '16,34,46' : '12,9,9'},.45);color:${hex};pointer-events:none;will-change:opacity`), opacity: o }}>
    <span className="deco" style={css(`font-size:${peq ? 26 : 32}px;color:${hex};text-shadow:0 0 12px rgba(${color},.7)`)}>{texto}</span>{icono}
  </div>
)

/** Con memo: mientras se arrastra solo se mueve la carta, no se vuelve a montar lo de dentro. */
const Cara = memo(function Cara({ c: { id, t, item, sorpresa }, m, solo, girar }: { c: DatosCarta; m: Medida; solo: boolean; girar: (id: string) => void }) {
  // En una sugerencia no se dice: delataría que el otro acaba de apuntar temporadas.
  const sigue = !sorpresa && item?.estadoSerie === 'viendo' ? siguienteJuntos(item) : null
  const temps = emitidas(t).length
  const datos: [string, ReactNode][] = [['AÑO', año(t.fecha)], t.tipo === 'movie' ? ['DURACIÓN', duracion(t.duracion)] : ['TEMPORADAS', temps || null], ['NOTA', t.nota > 0 && `★ ${nota(t.nota)}`], ['GÉNERO', t.generos[0]]]
  return (
    <article className="carta" aria-label={t.titulo} style={css(entrada(m) + 'background:#efe4cf')}>
      <div style={css(`position:absolute;left:0;top:0;width:330px;height:${m.y}px;overflow:hidden;background:#120c0b`)}>
        <Poster t={t} w={330} h={m.y} r={0} grande />
        <div style={css('position:absolute;left:0;right:0;bottom:0;height:90px;background:linear-gradient(180deg,rgba(12,9,9,0),rgba(12,9,9,.85))')} />
        <div style={css('position:absolute;left:16px;bottom:14px;display:flex;gap:6px')}>
          <span className="tag" style={css('background:rgba(244,236,220,.18)')}>{NOMBRE_TIPO[t.tipo]}</span>
          {sorpresa && !solo && <span className="tag gold"><Bombilla t={12} g={2.2} />Sugerencia</span>}
          {sigue && <span className="tag gold">Continuar T{sigue}</span>}
        </div>
      </div>
      <div style={css(`position:absolute;left:20px;right:20px;top:${m.y}px;border-top:2px dashed rgba(90,60,30,.35)`)} />
      <div style={css(`position:absolute;left:22px;right:16px;top:${m.y + 14}px;bottom:16px;display:flex;flex-direction:column;justify-content:space-between`)}>
        <div style={css('display:flex;align-items:center;justify-content:space-between;gap:10px')}>
          <h2 className="deco" style={css(`margin:0;font-size:${tamTitulo(t.titulo, solo ? 30 : 34, 236, 2)}px;line-height:1.05;color:#2a1608;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden`)}>{t.titulo}</h2>
          <button aria-label="Más información" onClick={() => girar(id)} style={css('flex:none;width:44px;height:44px;border-radius:50%;border:0;background:none;color:#2a1608;display:grid;place-items:center;cursor:pointer')}><Info /></button>
        </div>
        <div style={css('display:flex;gap:22px')}>
          {datos.filter(x => x[1]).map(([k, v]) => (
            <div key={k} style={css(`flex:${k === 'GÉNERO' ? '0 1 auto' : 'none'};display:flex;flex-direction:column;gap:3px;min-width:0`)}>
              <span style={css("font:700 9px 'Inter',sans-serif;letter-spacing:.16em;color:#8a6d4a")}>{k}</span>
              <span style={css("font:700 15px 'Inter',sans-serif;color:#2a1608;white-space:nowrap;overflow:hidden;text-overflow:ellipsis")}>{v}</span>
            </div>
          ))}
        </div>
      </div>
    </article>
  )
})

const Reverso = memo(function Reverso({ c: { t, item, sorpresa }, m, girar }: { c: DatosCarta; m: Medida; girar: (id: string) => void }) {
  const usuarios = useUsuarios(), notas = item ? usuarios.filter(u => item.notas[u.uid]) : []
  return (
    <article aria-label={`${t.titulo}, detalles`} style={css(entrada(m) + 'background:radial-gradient(120% 70% at 50% 0%,#3a1424,#1c0f12 60%);box-shadow:inset 0 0 0 1.5px rgba(224,182,90,.5)')}>
      <div style={css(`position:absolute;left:0;right:0;top:0;height:${m.y - 8}px;padding:22px 22px 0;display:flex;flex-direction:column;gap:16px;overflow:hidden`)}>
        <div style={css('flex:none;display:flex;align-items:center;justify-content:space-between;gap:10px')}>
          <h2 className="deco" style={css(`margin:0;font-size:${tamTitulo(t.titulo, 28, 232, 2)}px;color:#f4ecdc`)}>{t.titulo}</h2>
          <button aria-label="Volver al póster" onClick={() => girar('')} style={css('flex:none;width:44px;height:44px;border-radius:50%;border:0;background:rgba(244,236,220,.1);color:#f4ecdc;display:grid;place-items:center;cursor:pointer')}><Equis g={2.4} /></button>
        </div>
        {t.sinopsis && <p className="sinopsis" style={css("flex:0 1 auto;min-height:0;margin:0 0 -14px;font:400 15px/1.55 'Inter',sans-serif;color:#ddd2bf;text-wrap:pretty")}>{t.sinopsis}</p>}
        {t.reparto.length > 0 && <div style={css('flex:none;display:flex;flex-direction:column;gap:6px')}><span className="lbl" style={css('font-size:12px')}>Reparto</span><span style={css("font:500 14px/1.45 'Inter',sans-serif;color:#f4ecdc;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden")}>{t.reparto.slice(0, 3).map(r => r.nombre).join(', ')}</span></div>}
        {t.proveedores.length > 0 && <div style={css('flex:none;display:flex;flex-direction:column;gap:8px')}><span className="lbl" style={css('font-size:12px')}>Dónde verla</span>
          <div style={css('display:flex;gap:8px;flex-wrap:wrap;max-height:34px;overflow:hidden')}>{t.proveedores.slice(0, 4).map(x => <span key={x.nombre} style={css("display:inline-flex;align-items:center;height:34px;padding:0 12px;border-radius:17px;background:rgba(244,236,220,.1);color:#f4ecdc;font:600 13px 'Inter',sans-serif;white-space:nowrap")}>{x.nombre}</span>)}</div></div>}
      </div>
      <div style={css(`position:absolute;left:20px;right:20px;top:${m.y}px;border-top:2px dashed rgba(224,182,90,.3)`)} />
      <div style={css(`position:absolute;left:22px;right:22px;top:${m.y + 8}px;bottom:12px;display:flex;flex-direction:column;justify-content:center;gap:12px`)}>
        {t.trailerKey && <span className="glow r"><button className="btn red" onClick={() => verTrailer(t.trailerKey!)} style={css('height:50px')}><Play />Ver tráiler</button></span>}
        {sorpresa && <span style={css("text-align:center;font:500 12px 'Inter',sans-serif;color:#b5a893")}>Sugerencia de TMDB{sorpresa.parecidaA && ` · parecida a ${sorpresa.parecidaA}`}</span>}
        {notas.map(u => (
          <span key={u.uid} style={css('display:flex;align-items:center;gap:8px;min-width:0')}><Avatar u={u} t={22} f={11} />
            <span style={css("font:italic 400 14px/1.3 Georgia,'Times New Roman',serif;color:#f6e8cf;white-space:nowrap;overflow:hidden;text-overflow:ellipsis")}>{item!.notas[u.uid].texto}</span></span>
        ))}
      </div>
    </article>
  )
})
