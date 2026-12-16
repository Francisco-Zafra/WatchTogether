import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type RefObject } from 'react'
import type { Tipo, Titulo, Usuario } from '../lib/tipos'
import { imagen } from '../lib/tmdb'
import { inicial, nota } from '../lib/formato'
import { useCapa } from '../lib/nav'
import { useApp } from '../lib/almacen'
import { css } from './css'
import { Estrella, Equis, Visto } from './iconos'

export function Avatar({ u, t, f, estilo }: { u: Usuario | undefined; t: number; f: number; estilo?: string }) {
  const [rota, setRota] = useState<string | null>(null)
  if (!u) return null
  const foto = u.fotoUrl && u.fotoUrl !== rota
  return (
    <span className={`av ${u.color === 'dorado' ? 'f' : 'e'}`} style={css(`width:${t}px;height:${t}px;font-size:${f}px;${estilo ?? ''}`)} title={u.nombre} aria-label={u.nombre}>
      {foto ? <img src={u.fotoUrl!} alt="" referrerPolicy="no-referrer" onError={() => setRota(u.fotoUrl)} /> : inicial(u.nombre)}
    </span>
  )
}

type ConPoster = Pick<Titulo, 'titulo' | 'poster'>
export function Poster({ t, w, h, r = 6, estilo, grande = false }: { t: ConPoster; w: number | string; h: number | string; r?: number; estilo?: string; grande?: boolean }) {
  const [rota, setRota] = useState(false)
  const ancho = typeof w === 'number' ? w : 180
  const src = imagen(t.poster, grande ? 'w780' : ancho <= 60 ? 'w185' : ancho <= 120 ? 'w342' : 'w500')
  const px = (x: number | string) => typeof x === 'number' ? `${x}px` : x
  return (
    <div className="poster" role="img" aria-label={`Póster de ${t.titulo}`} style={css(`width:${px(w)};height:${px(h)};border-radius:${r}px;background:linear-gradient(#2a201c,#171110);${estilo ?? ''}`)}>
      {src && !rota ? <img src={src} alt="" loading="lazy" draggable={false} onError={() => setRota(true)} />
        : <div className="ptitle" style={{ color: '#ddd2bf', fontSize: Math.max(9, ancho * .13) }}>{t.titulo}</div>}
    </div>
  )
}

export const Nota = ({ n }: { n: number }) => <span className="tag"><Estrella />{nota(n)}</span>

export function Chip({ on, onClick, children, fuera, simple }: { on: boolean; onClick: () => void; children: ReactNode; fuera?: boolean; simple?: boolean }) {
  return (
    <button type="button" className={`chip${on && !fuera ? ' on' : ''}`} aria-pressed={on} onClick={onClick} style={on && fuera ? css('background:rgba(200,40,60,.2);color:#ff9b9b') : undefined}>
      {on && !simple && (fuera ? <Equis t={13} g={2.4} /> : <Visto />)}{children}
    </button>
  )
}
export function Grupo({ titulo, children, peq }: { titulo: string; children: ReactNode; peq?: boolean }) {
  return (
    <section style={css('display:flex;flex-direction:column;gap:12px')}>
      <h2 className="lbl" style={peq ? css('font-size:13px') : undefined}>{titulo}</h2>
      <div style={css('display:flex;gap:8px;flex-wrap:wrap')}>{children}</div>
    </section>
  )
}

export function navegarPestañas(e: ReactKeyboardEvent<HTMLElement>) {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return
  const pestañas = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'))
  const n = pestañas.findIndex(p => p === e.target)
  if (n < 0) return
  e.preventDefault()
  const siguiente = e.key === 'Home' ? 0 : e.key === 'End' ? pestañas.length - 1 : (n + (e.key === 'ArrowRight' ? 1 : -1) + pestañas.length) % pestañas.length
  pestañas[siguiente].focus(); pestañas[siguiente].click()
}

const FOCOS = 'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])'
const dialogos: HTMLElement[] = []

export function useDialogo(caja: RefObject<HTMLElement | null>, cerrar: () => void) {
  const cierre = useRef(cerrar); cierre.current = cerrar
  useLayoutEffect(() => {
    const dialogo = caja.current
    if (!dialogo) return
    const anterior = document.activeElement as HTMLElement | null
    const focos = () => [...dialogo.querySelectorAll<HTMLElement>(FOCOS)].filter(e => e.tabIndex >= 0 && e.getClientRects().length > 0)
    const enfocar = () => (dialogo.querySelector<HTMLElement>('[data-foco-inicial]') ?? focos()[0] ?? dialogo).focus({ preventScroll: true })
    dialogos.push(dialogo)
    if (!dialogo.contains(anterior)) enfocar()
    const teclado = (e: KeyboardEvent) => {
      if (dialogos.at(-1) !== dialogo) return
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cierre.current(); return }
      if (e.key !== 'Tab') return
      const lista = focos(), primero = lista[0], ultimo = lista.at(-1)
      if (!lista.includes(document.activeElement as HTMLElement) || document.activeElement === (e.shiftKey ? primero : ultimo)) {
        e.preventDefault(); (e.shiftKey ? ultimo ?? dialogo : primero ?? dialogo).focus()
      }
    }
    document.addEventListener('keydown', teclado, true)
    return () => {
      document.removeEventListener('keydown', teclado, true)
      const n = dialogos.indexOf(dialogo)
      dialogos.splice(n, 1)
      queueMicrotask(() => {
        const abierto = dialogos.at(-1)
        if (anterior?.isConnected && (!abierto || abierto.contains(anterior)) && document.activeElement === document.body) anterior.focus({ preventScroll: true })
      })
    }
  }, [caja])
}

/** Deslizar hacia abajo para cerrar. Solo actúa cuando el contenido ya está arriba del todo. */
export function useDeslizarCerrar(caja: RefObject<HTMLElement | null>, cerrar: () => void) {
  const f = useRef(cerrar); f.current = cerrar
  useEffect(() => {
    const el = caja.current!
    let y0 = 0, x0 = 0, t0 = 0, dy = 0, activo = false, tirando = false
    const arriba = (n: EventTarget | null) => {
      for (let e = n as HTMLElement | null; e && e !== el.parentElement; e = e.parentElement) if (e.scrollTop > 0) return false
      return true
    }
    const ini = (e: TouchEvent) => {
      const n = e.target as HTMLElement
      activo = e.touches.length === 1 && arriba(n) && !n.closest('input,textarea,.fila,[data-arrastra]')
      tirando = false; dy = 0; y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; t0 = e.timeStamp
    }
    const mov = (e: TouchEvent) => {
      if (!activo) return
      dy = e.touches[0].clientY - y0
      if (!tirando) {
        if (dy < -6 || Math.abs(e.touches[0].clientX - x0) > 12) { activo = false; return }
        if (dy < 10) return
        tirando = true; el.style.transition = 'none'; el.style.animation = 'none'
      }
      if (e.cancelable) e.preventDefault()
      el.style.transform = `translateY(${Math.max(0, dy)}px)`
    }
    const fin = (e: TouchEvent) => {
      if (!tirando) return
      activo = tirando = false
      const rapido = dy / Math.max(1, e.timeStamp - t0) > .6
      el.style.transition = 'transform .22s ease-out'
      if (dy > 120 || (rapido && dy > 40)) { el.style.transform = 'translateY(100%)'; setTimeout(() => f.current(), 180) } else el.style.transform = ''
    }
    el.addEventListener('touchstart', ini, { passive: true }); el.addEventListener('touchmove', mov, { passive: false })
    el.addEventListener('touchend', fin); el.addEventListener('touchcancel', fin)
    return () => { el.removeEventListener('touchstart', ini); el.removeEventListener('touchmove', mov); el.removeEventListener('touchend', fin); el.removeEventListener('touchcancel', fin) }
  }, [caja])
}

export function Hoja({ cerrar, children, etiqueta, estilo }: { cerrar: () => void; children: ReactNode; etiqueta: string; estilo?: string }) {
  const caja = useRef<HTMLDivElement>(null)
  useCapa(cerrar); useDeslizarCerrar(caja, cerrar); useDialogo(caja, cerrar)
  return (
    <div className="capa" style={css('z-index:40')}>
      <div className="velo" onClick={cerrar} />
      <div ref={caja} className="sheet hoja" role="dialog" aria-modal="true" aria-label={etiqueta} tabIndex={-1} style={css(estilo ?? '')}>
        <div className="grab" style={css('flex:none')} />
        {children}
      </div>
    </div>
  )
}

/** Hoja pequeña para elegir una opción. */
export function HojaOpciones<T extends string | number>({ titulo, detalle, opciones, valor, elegir, cerrar }: {
  titulo: string; detalle?: string; opciones: { v: T; texto: string; icono?: ReactNode; rojo?: boolean }[]; valor?: T; elegir: (v: T) => void; cerrar: () => void
}) {
  return (
    <Hoja cerrar={cerrar} etiqueta={titulo}>
      <h1 className="deco" style={css('margin:0;padding:16px 20px 8px;font-size:26px;color:#f4ecdc')}>{titulo}</h1>
      <div className="scroll-hoja" style={css('padding:0 20px calc(var(--sab) + 24px)')}>
        {detalle && <p style={css('margin:4px 0 8px;color:#ddd2bf;line-height:1.45')}>{detalle}</p>}
        {opciones.map(o => (
          <button key={o.v} className="row" aria-pressed={o.v === valor} onClick={() => { cerrar(); elegir(o.v) }}
            style={css(`min-height:54px;color:${o.rojo ? '#ff8c8c' : o.v === valor ? '#f1cd77' : '#f4ecdc'}`)}>
            <span style={css('display:flex;align-items:center;gap:14px')}>{o.icono}{o.texto}</span>
            {o.v === valor && <Visto t={18} />}
          </button>
        ))}
      </div>
    </Hoja>
  )
}

export function Bocadillo({ cerrar, etiqueta, caja, pico, children }: { cerrar: () => void; etiqueta: string; caja: string; pico: string; children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null)
  useCapa(cerrar); useDialogo(panel, cerrar)
  return <>
    <div onClick={cerrar} style={css('position:fixed;inset:0;z-index:9')} />
    <div ref={panel} className="bocadillo" role="dialog" aria-modal="true" aria-label={etiqueta} tabIndex={-1} style={css(`position:absolute;top:68px;z-index:10;border-radius:18px;background:#2a201c;box-shadow:0 0 0 1px rgba(224,182,90,.25),0 20px 40px rgba(0,0,0,.7);display:flex;flex-direction:column;${caja}`)}>
      <span aria-hidden="true" style={css(`position:absolute;top:-7px;width:14px;height:14px;background:#2a201c;transform:rotate(45deg);box-shadow:-1px -1px 0 rgba(224,182,90,.25);${pico}`)} />
      {children}
    </div>
  </>
}

/** Bombillas repartidas por el borde de un cartel, como en el lienzo. */
export function Bombillas({ x, y, w, h, nx, ny, encender }: { x: number; y: number; w: number; h: number; nx: number; ny: number; encender?: boolean }) {
  const p: [number, number][] = []
  for (let i = 0; i < nx; i++) p.push([x + w * i / nx, y])
  for (let i = 0; i < ny; i++) p.push([x + w, y + h * i / ny])
  for (let i = 0; i < nx; i++) p.push([x + w - w * i / nx, y + h])
  for (let i = 0; i < ny; i++) p.push([x, y + h - h * i / ny])
  return (
    <div aria-hidden="true" style={css('position:absolute;left:0;top:0')}>
      {p.map(([l, t], i) => <span key={i} className="bulb" style={{
        left: l, top: t, animationDelay: encender ? `${.5 + i * .035}s, ${2.4 + (i % 3) * .6}s` : `${(i % 3) * .6}s`,
        ...(encender ? { animationName: 'encender, tw', animationDuration: '.12s, 1.8s', animationIterationCount: '1, infinite', animationFillMode: 'backwards, none' } : {}),
      }} />)}
    </div>
  )
}

/**
 * Pantallas compuestas con posiciones fijas sobre 390 × 844: se escalan para caber en cualquier móvil.
 * El lienzo incluye 44 px de barra de estado; si el móvil ya la pone fuera, se recortan hasta 30.
 */
export function Lienzo({ children, recorte = 30, fondo }: { children: ReactNode; recorte?: number; fondo?: ReactNode }) {
  const caja = useRef<HTMLDivElement>(null)
  const [m, setM] = useState({ w: 390, h: 844, sat: 0 })
  useLayoutEffect(() => {
    const medir = () => {
      const r = caja.current!
      setM({ w: r.clientWidth, h: r.clientHeight, sat: parseFloat(getComputedStyle(r).paddingTop) || 0 })
    }
    medir(); const o = new ResizeObserver(medir); o.observe(caja.current!); return () => o.disconnect()
  }, [])
  const sube = Math.min(recorte, Math.max(0, 44 - m.sat))
  const k = Math.min(m.w / 390, m.h / (844 - sube))
  const lado = { position: 'absolute', left: (m.w - 390 * k) / 2, top: -sube * k, width: 390, height: m.h / k + sube, transform: `scale(${k})`, transformOrigin: '0 0', '--toque': `${Math.max(44, 44 / k)}px` } as CSSProperties
  return (
    <div ref={caja} className="scr" style={css('padding-top:var(--sat)')}>
      {fondo}
      <div style={lado}>{children}</div>
    </div>
  )
}

export function Fallo({ texto }: { texto: string }) {
  return <p role="status" style={css("margin:0;padding:40px 20px;text-align:center;font:400 15px/1.5 'Inter',sans-serif;color:#b5a893")}>{texto}</p>
}
export function Mensaje() {
  const m = useApp(e => e.mensaje)
  if (!m) return null
  return (
    <div role="status" className="funde" style={css("position:absolute;left:24px;right:24px;bottom:calc(var(--sab) + 124px);z-index:90;display:flex;justify-content:center;pointer-events:none")}>
      <span style={css("padding:12px 18px;border-radius:18px;background:#2a201c;box-shadow:0 0 0 1px rgba(224,182,90,.25),0 20px 40px rgba(0,0,0,.7);font:500 14px/1.4 'Inter',sans-serif;color:#f4ecdc;text-align:center")}>{m}</span>
    </div>
  )
}
export const NOMBRE_TIPO = { movie: 'Peli', tv: 'Serie' } satisfies Record<Tipo, string>
