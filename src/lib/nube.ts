/** Lo que la app necesita de la nube. Hay dos: Firebase y la de demostración (solo en desarrollo, `npm run demo`). */
export interface Cuenta { uid: string; nombre: string; correo: string; foto: string | null }
export type Datos = Record<string, unknown>
export type Fila = Datos & { id: string }
export interface Nube {
  alCambiarCuenta(cb: (c: Cuenta | null) => void): void
  entrar(): Promise<void>
  salir(): Promise<void>
  doc(ruta: string, cb: (d: Datos | null, deCache: boolean) => void, error?: (codigo: string) => void): () => void
  col(ruta: string, cb: (filas: Fila[], deCache: boolean) => void, error?: (codigo: string) => void, donde?: [campo: string, valores: string[]]): () => void
  poner(ruta: string, d: object): Promise<void>
  editar(ruta: string, cambio: (actual: Datos | null) => Datos | null, rutaEnConflicto?: string): Promise<boolean>
  mover(origen: string, destino: string, combinar: (actual: Datos, anterior: Datos | null) => Datos | null): Promise<boolean>
  /** Como `mover`, pero a un sitio que no se puede leer. Falla si allí ya hay algo. */
  dejar(origen: string, destino: string, combinar: (actual: Datos) => Datos): Promise<boolean>
  mezclar(ruta: string, d: object): Promise<void>
  /** Claves con puntos para tocar un campo dentro de un mapa. `undefined` borra el campo. */
  actualizar(ruta: string, d: Datos): Promise<void>
  borrar(ruta: string): Promise<void>
}

export const DEMO = import.meta.env.MODE === 'demo' || import.meta.env.MODE === 'tmdb'
export const nube: Nube = DEMO
  ? (await import('../demo/nubeDemo')).nubeDemo
  : (await import('./nubeFirebase')).nubeFirebase
