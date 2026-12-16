import type { CSSProperties } from 'react'

const hechos = new Map<string, CSSProperties>()
/** Convierte el CSS en línea del lienzo en un objeto de estilo, para copiarlo literal y poder compararlo. */
export function css(texto: string): CSSProperties {
  let r = hechos.get(texto)
  if (!r) {
    const o: Record<string, string> = {}
    for (const d of texto.split(';')) {
      const n = d.indexOf(':'); if (n < 0) continue
      const k = d.slice(0, n).trim(), v = d.slice(n + 1).trim()
      o[k.startsWith('--') ? k : k.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())] = v
    }
    r = o as CSSProperties
    if (hechos.size > 2000) hechos.clear()
    hechos.set(texto, r)
  }
  return r
}
