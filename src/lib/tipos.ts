export type Tipo = 'movie' | 'tv'
/** 'futuro' y 'herederos': de los dos, guardadas para más adelante o para verlas con los niños. No entran en el swipe. */
export type Estado = 'pendiente' | 'viendo' | 'vista' | 'futuro' | 'herederos'
export type Destino = 'compartida' | 'personal' | 'futuro' | 'herederos'
export type Heredero = 'niño' | 'adolescente' | 'indefinido'
export type EstadoSerie = 'pendiente' | 'viendo' | 'al_dia' | 'terminada' | 'abandonada'

export interface Proveedor { nombre: string; tipo: 'suscripcion' | 'alquiler' | 'compra' }
export interface Persona { nombre: string; personaje: string; foto: string | null }
export interface Creador { nombre: string; foto: string | null; mujer: boolean }
export interface Temporada { numero: number; episodios: number; año: number | null; fecha: string | null }
export interface Proximo { temporada: number; episodio: number; fecha: string }

/** Lo que viene de TMDB. */
export interface Titulo {
  tipo: Tipo; tmdbId: number; titulo: string; tituloOriginal: string; sinopsis: string
  poster: string | null; fondo: string | null; fecha: string | null; nota: number
  generos: string[]; keywords: string[]
  director: Creador | null; creadores: Creador[]; reparto: Persona[]
  trailerKey: string | null; edad: string | null; proveedores: Proveedor[]
  duracion: number | null
  duracionEpisodio: number | null
  temporadas: Temporada[]
  /** Estado de emisión según TMDB (Ended, Returning Series…). */
  estadoTmdb: string | null
  proximoEpisodio: Proximo | null
  actualizadoEn: number
}

export interface Nota { texto: string; fecha: number }

/** Lo vuestro. */
export interface Item extends Titulo {
  id: string
  personalDe?: string
  estado: Estado
  estadoSerie: EstadoSerie | null
  /** Para qué edad es. Solo cuenta mientras está en Herederos. */
  heredero?: Heredero
  origen: 'backlog' | 'sugerencia'
  añadidaPor: string
  añadidaEn: number
  notas: Record<string, Nota>
  /** Temporadas que ha visto cada uno. */
  temporadasPor: Record<string, number[]>
  /** Las tuyas. No se guarda: sale de `temporadasPor` al leer. */
  temporadasVistas: number[]
  /** Quién la ha visto entera y cuándo. */
  vistaPor: Record<string, number>
  /** Cuándo pasó a Vistas. */
  vistaEn: number | null
  valoraciones: Record<string, number>
}

export interface Usuario { uid: string; nombre: string; fotoUrl: string | null; color: 'dorado' | 'rojo' }

export type EstadoSerieFiltro = 'sin_empezar' | 'a_medias' | 'al_dia'
export interface FiltrosAtajo {
  generosIn: string[]; generosOut: string[]
  durMaxPeli: number | null; durMaxEpisodio: number | null; notaMin: number | null
  estadosSerie: EstadoSerieFiltro[]
}
export type IconoAtajo = 'mazo' | 'brillo' | 'estrella'
export interface Atajo { id: string; nombre: string; icono: IconoAtajo; porDefecto: boolean; filtros: FiltrosAtajo }
export interface Ajustes { sorpresas: number; mismoOrden: boolean; efectosCine: boolean; atajos: Atajo[] }

export type TipoSesion = Tipo | 'ambos'
export interface Sesion {
  id: string
  creadaPor: string; creadaEn: number
  estado: 'esperando' | 'cuentaAtras' | 'jugando' | 'terminada'
  tipo: TipoSesion
  atajos: string[]; filtrosExtra: FiltrosAtajo | null
  mazo: string[]
  /** Datos de las sorpresas, que no están en items. */
  sorpresas: Record<string, Titulo & { parecidaA: string | null }>
  ordenPorUsuario: Record<string, number[]> | null
  participantes: Record<string, { listo: boolean; unidoEn: number }>
  ronda: number
  /** Cartas de rondas anteriores, para no repetirlas. */
  jugadas: string[]
  elecciones: Record<string, string>
  prisa: Record<string, number>
  matches: string[]
  elegida: string | null
}
export type Votos = Record<string, boolean>
