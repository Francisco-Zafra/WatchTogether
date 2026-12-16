export const DIA = 86_400_000

/** TMDB da fechas sin hora: se leen como día local para que no bailen. */
export const aFecha = (iso: string) => { const [a, m, d] = iso.split('-').map(Number); return new Date(a, m - 1, d) }
export const hoy = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d }
export const diasHasta = (iso: string) => Math.round((aFecha(iso).getTime() - hoy().getTime()) / DIA)
/** Sin fecha en TMDB es que está anunciada y poco más. */
export const estrenado = (t: { fecha: string | null }) => t.fecha !== null && diasHasta(t.fecha) <= 0
/** Hasta un mes después del estreno, la fecha, la nota y la duración guardadas pueden estar sin cerrar. */
export const datosVerdes = (t: { fecha: string | null; actualizadoEn: number }) => t.fecha === null || t.actualizadoEn < aFecha(t.fecha).getTime() + 30 * DIA

const f = (o: Intl.DateTimeFormatOptions) => { const x = new Intl.DateTimeFormat('es-ES', o); return (d: Date) => x.format(d) }
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
export const diaSemana = f({ weekday: 'long' })
const mesLargo = f({ month: 'long' })
export const diaCorto = (d: Date) => `${d.getDate()} ${MESES[d.getMonth()]}`
export const diaLargo = (d: Date) => `${d.getDate()} de ${mesLargo(d)}`

export function duracion(min: number | null): string | null {
  if (!min) return null
  const h = Math.floor(min / 60), m = min % 60
  return h ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`
}
/** 105 → "1h45", como en los chips. */
export const durChip = (min: number) => `${Math.floor(min / 60)}h${min % 60 ? String(min % 60).padStart(2, '0') : ''}`
export const nota = (n: number) => n.toFixed(1)
export const año = (fecha: string | null) => fecha ? fecha.slice(0, 4) : null
export const inicial = (nombre: string) => (nombre.trim()[0] ?? '?').toUpperCase()
export const iniciales = (nombre: string) => nombre.split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0].toUpperCase()).join('')
/** Para buscar sin que importen mayúsculas ni tildes. */
export const plano = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
export const unir = (...partes: (string | number | null | undefined | false)[]) => partes.filter(Boolean).join(' · ')

export function barajar<T>(lista: T[]): T[] {
  const r = [...lista]
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]] }
  return r
}

/** Tamaño de un título en Limelight para que quepa sin partir palabras (≈ 0,7 em por letra). */
export function tamTitulo(t: string, max: number, ancho: number, lineas: number): number {
  const palabra = Math.max(...t.split(/\s+/).map(p => p.length))
  return Math.floor(Math.max(15, Math.min(max, ancho / (.7 * palabra), ancho * lineas * .85 / (.66 * t.length))))
}

/** Sorteo con ventaja: cuanto más peso, más fácil salir antes, pero nada es seguro. */
export const barajarPor = <T,>(l: T[], peso: (x: T) => number): T[] =>
  l.map(x => ({ x, k: -Math.log(1 - Math.random()) / peso(x) })).sort((a, b) => a.k - b.k).map(o => o.x)
