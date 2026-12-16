import type { ReactNode } from 'react'

const I = (hijos: ReactNode, tam: number, grosor: number) => function Icono({ t = tam, g = grosor, color = 'currentColor' }: { t?: number; g?: number; color?: string }) {
  return <svg width={t} height={t} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={g} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}>{hijos}</svg>
}
export const Mas = I(<path d="M12 5v14M5 12h14" />, 22, 2.2)
export const Equis = I(<path d="M6 6l12 12M18 6 6 18" />, 18, 2)
export const Engranaje = I(<><polygon points="19.00,12.00 20.83,13.76 20.31,15.44 17.82,15.89 16.95,16.95 17.00,19.48 15.44,20.31 13.37,18.87 12.00,19.00 10.24,20.83 8.56,20.31 8.11,17.82 7.05,16.95 4.52,17.00 3.69,15.44 5.13,13.37 5.00,12.00 3.17,10.24 3.69,8.56 6.18,8.11 7.05,7.05 7.00,4.52 8.56,3.69 10.63,5.13 12.00,5.00 13.76,3.17 15.44,3.69 15.89,6.18 16.95,7.05 19.48,7.00 20.31,8.56 18.87,10.63" /><circle cx="12" cy="12" r="2.8" /></>, 22, 1.7)
export const Filtro = I(<><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2.2" /><circle cx="9" cy="17" r="2.2" /></>, 16, 1.9)
export const Ordenar = I(<path d="M7 4v16M4 7l3-3 3 3M17 20V4M14 17l3 3 3-3" />, 16, 1.9)
export const Claqueta = I(<><path d="M4 11h16v8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z" /><path d="M4 11 3.3 7.4a1 1 0 0 1 .8-1.2l14.4-2.5a1 1 0 0 1 1.2.8l.5 2.9z" /><path d="M8.4 5.4l2.3 4.3M13.6 4.5l2.3 4.3" /></>, 26, 1.8)
export const Tele = I(<><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8.5 3.5 12 7l3.5-3.5" /></>, 26, 1.8)
export const Calendario = I(<><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>, 14, 1.8)
export const Abajo = I(<path d="m6 9 6 6 6-6" />, 16, 2)
export const Derecha = I(<path d="m9 6 6 6-6 6" />, 16, 2)
export const Izquierda = I(<path d="m15 6-6 6 6 6" />, 24, 2)
export const Papelera = I(<path d="M4 7h16M9.5 7V4.5h5V7M6 7l1 13h10l1-13" />, 20, 1.8)
export const Puntos = I(<path d="M5 12h.01M12 12h.01M19 12h.01" />, 22, 3.2)
export const Play = I(<path d="M8 5.5v13l10-6.5z" fill="currentColor" />, 18, 1.8)
export const Lugar = I(<><path d="M12 21s-6-5.3-6-10a6 6 0 0 1 12 0c0 4.7-6 10-6 10z" /><circle cx="12" cy="11" r="2.2" /></>, 18, 1.8)
export const Globo = I(<><path d="M5 4.5h14a2 2 0 0 1 2 2V15a2 2 0 0 1-2 2h-7l-4.5 3.5V17H5a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2z" /><path d="M8 9.5h8M8 12.5h5" /></>, 22, 1.8)
export const Lapiz = I(<path d="M4 20h4L19 9l-4-4L4 16z" />, 14, 1.9)
export const Entrada = I(<><path d="M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4z" /><path d="M14.5 6.5v2M14.5 11v2M14.5 15.5v2" /></>, 20, 1.8)
export const Visto = I(<path d="m5 12.5 4.5 4.5L19 7.5" />, 13, 2.6)
export const Lupa = I(<><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></>, 18, 2)
export const Bombilla = I(<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" />, 18, 1.9)
export const Brillo = I(<><path d="M12 3.5c.8 4.2 2.3 5.7 6.5 6.5-4.2.8-5.7 2.3-6.5 6.5-.8-4.2-2.3-5.7-6.5-6.5 4.2-.8 5.7-2.3 6.5-6.5z" /><path d="M18.5 16v4M16.5 18h4" /></>, 18, 1.9)
export const Quieto = I(<><path d="M4 12h3M17 12h3M9 7l-2-2M15 17l2 2M12 4v3M12 17v3" /><circle cx="12" cy="12" r="2.5" /></>, 18, 1.9)
export const Salir = I(<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l-4-4 4-4M6 12h10" />, 18, 1.9)
export const Camara = I(<><path d="M4 8.5h3.2l1.8-2.5h6l1.8 2.5H20V19H4z" /><circle cx="12" cy="13.2" r="3.4" /></>, 20, 1.9)
export const Ojo = I(<><path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" /></>, 16, 2)
export const Mazo = I(<><rect x="7" y="4" width="12" height="16" rx="2" /><path d="M4.5 7.5 4 18a2 2 0 0 0 2 2" /></>, 18, 1.9)
export const EstrellaLinea = I(<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" />, 18, 1.9)
export const Mover = I(<path d="M5 9h14M5 15h14" />, 18, 2)
export const Info = I(<><circle cx="12" cy="12" r="9.5" /><path d="M12 11v5.5" /><circle cx="12" cy="7.8" r="1" fill="currentColor" stroke="none" /></>, 32, 1.7)
export const Dado = I(<><rect x="4" y="4" width="16" height="16" rx="3.5" />{[[9, 9], [15, 15], [15, 9], [9, 15]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.2" fill="currentColor" stroke="none" />)}</>, 20, 1.9)

const PUNTAS = '12.00,2.00 14.53,8.52 21.51,8.91 16.09,13.33 17.88,20.09 12.00,16.30 6.12,20.09 7.91,13.33 2.49,8.91 9.47,8.52'
export const Estrella = ({ t = 11, vacia = false }: { t?: number; vacia?: boolean }) => (
  <svg width={t} height={t} viewBox="0 0 24 24" aria-hidden="true" style={{ flex: 'none' }}>
    {vacia ? <polygon points={PUNTAS} fill="none" stroke="rgba(244,236,220,.35)" strokeWidth="1.6" strokeLinejoin="round" /> : <polygon points={PUNTAS} fill="#e0b65a" />}
  </svg>
)
export const Cartas = ({ t = 30 }: { t?: number }) => (
  <svg width={t} height={t} viewBox="0 0 24 24" stroke="#1a1208" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
    <rect x="4" y="5" width="9.5" height="13.5" rx="1.8" fill="none" transform="rotate(-14 8.75 11.75)" />
    <rect x="10.5" y="5" width="9.5" height="13.5" rx="1.8" fill="#e6b961" transform="rotate(12 15.25 11.75)" />
  </svg>
)
