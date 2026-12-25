import { describe, expect, it } from 'vitest'
import type { Item } from './tipos'
import { alDiaDe, cambioAFuturo, cambioAHerederos, cambioEstadoSerie, cambioParaUno, cambioVerJuntos, cambioVistaPor, estadoPorTemporadas, pestañaDe, siguienteTemporada, temporadaNueva } from './series'
import { AJUSTES, pasaAtajos, pasaFiltros, SIN_ATAJO, SIN_FILTROS } from './filtros'
import { barajarPor, datosVerdes, tamTitulo } from './formato'
import { aTitulo } from './tmdb'
import { cartelera, combinarHistorial, vistosPersonales } from './lista'

const dia = (n: number) => new Date(Date.now() + n * 86400_000).toISOString().slice(0, 10)
const serie = (x: Partial<Item> = {}): Item => ({
  id: 'tv_1', tipo: 'tv', tmdbId: 1, titulo: 'S', tituloOriginal: '', sinopsis: '', poster: null, fondo: null, fecha: '2020-01-01', nota: 8, generos: ['Drama'], keywords: [],
  director: null, creadores: [], reparto: [], trailerKey: null, edad: null, proveedores: [], duracion: null, duracionEpisodio: 45, estadoTmdb: 'Returning Series', proximoEpisodio: null, actualizadoEn: 0,
  temporadas: [{ numero: 1, episodios: 8, año: 2020, fecha: '2020-01-01' }, { numero: 2, episodios: 8, año: 2021, fecha: dia(-5) }, { numero: 3, episodios: 8, año: null, fecha: dia(90) }],
  estado: 'viendo', estadoSerie: 'viendo', origen: 'backlog', añadidaPor: 'f', añadidaEn: 0, notas: {}, temporadasPor: { f: [1], e: [1] }, temporadasVistas: [1], vistaPor: {}, vistaEn: null, valoraciones: {}, ...x,
})
const peli = (x: Partial<Item> = {}) => serie({ id: 'movie_1', tipo: 'movie', estadoSerie: null, estado: 'pendiente', duracion: 100, duracionEpisodio: null, temporadas: [], temporadasPor: {}, temporadasVistas: [], ...x })

it('las pelis en Viendo pasan a Pendientes y las series conservan su estado', () => {
  expect(alDiaDe(peli({ estado: 'viendo' }), 'f', ['f', 'e']).estado).toBe('pendiente')
  expect(alDiaDe(serie(), 'f', ['f', 'e']).estado).toBe('viendo')
  expect(alDiaDe(peli({ estado: 'vista' }), 'f', ['f', 'e']).estado).toBe('vista')
})

it('distingue las series terminadas y abandonadas en Vistas', () => {
  const terminada = serie({ estado: 'vista', estadoSerie: 'terminada' })
  const abandonada = serie({ estado: 'vista', estadoSerie: 'abandonada' })
  expect([terminada, abandonada].filter(i => pasaFiltros(i, { ...SIN_FILTROS, estados: ['terminada'] }))).toEqual([terminada])
  expect([terminada, abandonada].filter(i => pasaFiltros(i, { ...SIN_FILTROS, estados: ['abandonada'] }))).toEqual([abandonada])
})

it('muestra una sola ficha por título y da prioridad a la compartida', () => {
  const compartida = peli()
  const repetida = peli({ id: 'mio_movie_1', personalDe: 'f', estado: 'vista' })
  const personal = peli({ id: 'mio_movie_2', tmdbId: 2, personalDe: 'f' })

  expect(cartelera([compartida], [repetida, personal])).toEqual([compartida, personal])
  expect(cartelera([], [repetida, personal])).toEqual([repetida, personal])
})

it('conserva notas y progreso al mover a una lista personal con una copia anterior', () => {
  const compartida = serie({ notas: { f: { texto: 'antigua', fecha: 1 }, e: { texto: 'común', fecha: 3 } }, temporadasPor: { f: [2], e: [1] } })
  const personal = serie({ notas: { f: { texto: 'actual', fecha: 2 } }, temporadasPor: { f: [1] }, vistaPor: { f: 1 }, valoraciones: { f: 4 } })

  expect(combinarHistorial(compartida, personal)).toEqual({
    notas: { f: { texto: 'actual', fecha: 2 }, e: { texto: 'común', fecha: 3 } }, temporadasPor: { f: [1, 2], e: [1] }, vistaPor: { f: 1 }, valoraciones: { f: 4 },
  })
})

it('la ficha compartida enseña lo que tú apuntaste en la tuya, sin pisar lo que ya haya', () => {
  const mia = peli({ id: 'mio_movie_1', personalDe: 'f', estado: 'vista', vistaPor: { f: 1 }, valoraciones: { f: 5 } })
  expect(cartelera([peli()], [mia])[0]).toMatchObject({ estado: 'pendiente', vistaPor: { f: 1 }, valoraciones: { f: 5 } })
  expect(cartelera([peli({ valoraciones: { f: 2 } })], [mia])[0].valoraciones).toEqual({ f: 2 })
  expect(vistosPersonales([mia, peli(), peli({ tmdbId: 3, personalDe: 'f' })])).toEqual(['movie_1'])
})
it('lo que no se ha estrenado no entra en el swipe hasta el día que sale', () => {
  const entra = (fecha: string | null) => pasaAtajos(peli({ fecha }), 'ambos', [])
  expect([dia(40), null, dia(-1)].map(entra)).toEqual([false, false, true])
  const t = Date.now()
  expect(datosVerdes({ fecha: dia(40), actualizadoEn: t })).toBe(true); expect(datosVerdes({ fecha: null, actualizadoEn: t })).toBe(true)
  expect(datosVerdes({ fecha: dia(-90), actualizadoEn: t })).toBe(false); expect(datosVerdes({ fecha: dia(-90), actualizadoEn: t - 100 * 86400_000 })).toBe(true)
})
it.each([['futuro', cambioAFuturo], ['herederos', (i: Item) => cambioAHerederos(i, 'niño')]] as const)('%s no entra en el swipe y vuelve a Pendientes sin perder lo visto', (estado, cambio) => {
  for (const i of [peli({ vistaPor: { f: 1 } }), serie()]) {
    const g = { ...i, ...cambio(i) }
    expect(g.estado).toBe(estado); expect(g.heredero).toBe(estado === 'herederos' ? 'niño' : undefined); expect(pasaAtajos(g, 'ambos', [])).toBe(false); expect(cambioParaUno(g, 'e').estado).toBe('pendiente')
    const v = { ...g, ...cambioVerJuntos(g) }
    expect(v).toMatchObject({ estado: 'pendiente', vistaPor: i.vistaPor, temporadasPor: i.temporadasPor }); expect(pasaAtajos(v, 'ambos', [])).toBe(true)
  }
})
it('al dejársela al otro, el estado es el suyo', () => {
  const deFran = peli({ estado: 'vista', vistaEn: 1, vistaPor: { f: 1 } })
  expect(cambioParaUno(deFran, 'e')).toEqual({ estado: 'pendiente', vistaEn: null }); expect(cambioParaUno(deFran, 'f').estado).toBe('vista')
  expect(cambioParaUno(serie({ temporadasPor: { f: [1, 2], e: [1] } }), 'e').estadoSerie).toBe('viendo')
  expect(cambioParaUno(serie({ temporadasPor: { f: [1, 2] } }), 'e').estado).toBe('pendiente')
})

describe('series', () => {
  it('avisa de la temporada nueva y no cuenta la que aún no ha salido', () => {
    expect(temporadaNueva(serie())).toBe(2); expect(siguienteTemporada(serie())).toBe(2); expect(siguienteTemporada(serie({ temporadasVistas: [1, 2] }))).toBeNull()
  })
  it('todo lo emitido visto = al día; si ha acabado, toca valorar', () => {
    expect(estadoPorTemporadas(serie(), { f: [1, 2] })).toEqual({ estadoSerie: 'al_dia', completa: false })
    expect(estadoPorTemporadas(serie({ estadoTmdb: 'Ended' }), { f: [1, 2], e: [1, 2] }).completa).toBe(true)
    expect(estadoPorTemporadas(serie(), { f: [1, 2], e: [1] }).estadoSerie).toBe('viendo')
  })
  it('abandonar va a Vistas y volver conserva las temporadas', () => {
    const a = { ...serie(), ...cambioEstadoSerie(serie(), 'abandonada', ['f', 'e']) }
    expect(a.estado).toBe('vista'); expect(a.temporadasVistas).toEqual([1])
    const v = { ...a, ...cambioEstadoSerie(a, 'viendo', ['f', 'e']) }
    expect(v.estado).toBe('viendo'); expect(v.temporadasVistas).toEqual([1]); expect(pestañaDe('al_dia')).toBe('viendo')
  })
})
describe('visto por cada uno', () => {
  const dos = ['f', 'e']
  it('peli: vista por uno, verla juntos no lo olvida, y con los dos va a Vistas', () => {
    const a = { ...peli(), ...cambioVistaPor(peli(), 'f', 4, [], dos, true) }
    expect(a.estado).toBe('vista'); expect(Object.keys(a.vistaPor)).toEqual(['f'])
    const j = { ...a, ...cambioVerJuntos(a) }
    expect(j.estado).toBe('pendiente'); expect(j.vistaPor.f).toBeTruthy()
    expect({ ...j, ...cambioVistaPor(j, 'e', null, [], dos, false) }.estado).toBe('vista')
  })
  it('al recuperar una sugerencia desde el swipe, la añade quien la quiere dejar en Pendientes', () => {
    const vista = peli({ estado: 'vista', añadidaPor: 'f', vistaPor: { f: 1 }, valoraciones: { f: 3 } })
    const pendiente = { ...vista, ...cambioVerJuntos(vista, 'e') }

    expect(pendiente).toMatchObject({ estado: 'pendiente', añadidaPor: 'e', vistaPor: { f: 1 }, valoraciones: { f: 3 } })
    expect(pendiente.añadidaEn).toBeGreaterThan(vista.añadidaEn)
    expect(pasaFiltros(pendiente, { ...SIN_FILTROS, por: 'e' })).toBe(true)
    expect(pasaFiltros(pendiente, { ...SIN_FILTROS, por: 'f' })).toBe(false)
  })
  it('en Pendientes sigue en Pendientes si solo la ha visto uno', () => {
    expect({ ...peli(), ...cambioVistaPor(peli(), 'f', null, [], dos, false) }.estado).toBe('pendiente')
  })
  it('lo guardado antes cuenta como de los dos', () => {
    const { temporadasPor: _, vistaPor: __, ...viejo } = serie()
    expect(alDiaDe(viejo as Item, 'f', dos).temporadasPor).toEqual({ f: [1], e: [1] })
  })
  it('filtra Vistas por una sola persona, incluidas las series terminadas', () => {
    const soloFran = { ...SIN_FILTROS, vistaSoloPor: 'f' }
    const soloElena = { ...SIN_FILTROS, vistaSoloPor: 'e' }
    const deFran = peli({ estado: 'vista', vistaPor: { f: 1 } })
    const deElena = serie({ estado: 'vista', estadoSerie: 'terminada', vistaPor: { e: 1 } })
    const deLosDos = peli({ estado: 'vista', vistaPor: { f: 1, e: 2 } })
    const abandonada = serie({ ...deElena, estadoSerie: 'abandonada' })
    const pendiente = peli({ ...deFran, estado: 'pendiente' })
    const { vistaPor: _, ...antigua } = peli({ estado: 'vista', vistaEn: 1 })
    const vistas = [deFran, deElena, deLosDos, abandonada, pendiente, alDiaDe(antigua as Item, 'f', dos)]

    expect(vistas.filter(i => pasaFiltros(i, soloFran))).toEqual([deFran])
    expect(vistas.filter(i => pasaFiltros(i, soloElena))).toEqual([deElena])
  })
  it('en una ficha personal cuenta el visionado del dueño aunque conserve historia compartida', () => {
    const i = peli({ estado: 'vista', personalDe: 'f', vistaPor: { f: 1, e: 2 } })
    expect(pasaFiltros(i, { ...SIN_FILTROS, vistaSoloPor: 'f' })).toBe(true)
    expect(pasaFiltros(i, { ...SIN_FILTROS, vistaSoloPor: 'e' })).toBe(false)
  })
})
describe('swipe', () => {
  const f = { ...SIN_ATAJO, durMaxPeli: 105, durMaxEpisodio: 30 }
  it('filtra por tipo, duración y géneros', () => {
    expect(pasaAtajos(peli(), 'movie', [f])).toBe(true); expect(pasaAtajos(peli(), 'tv', [f])).toBe(false)
    expect(pasaAtajos(peli({ duracion: 130 }), 'ambos', [f])).toBe(false); expect(pasaAtajos(serie(), 'ambos', [f])).toBe(false)
    expect(pasaAtajos(peli(), 'ambos', [{ ...SIN_ATAJO, generosOut: ['Drama'] }])).toBe(false)
  })
  it('combinar atajos exige cumplirlos todos', () => expect(pasaAtajos(peli({ nota: 6 }), 'ambos', [f, { ...SIN_ATAJO, notaMin: 7.5 }])).toBe(false))
  it('lo visto y lo abandonado no entra', () => {
    expect(pasaAtajos(peli({ estado: 'vista' }), 'ambos', [])).toBe(false)
    expect(pasaAtajos(serie({ estado: 'vista', estadoSerie: 'abandonada' }), 'ambos', [])).toBe(false)
  })
  it('el swipe en pareja excluye los pendientes personales', () => {
    expect(pasaAtajos(peli({ personalDe: 'f' }), 'ambos', [])).toBe(false)
    expect(pasaAtajos(peli(), 'ambos', [])).toBe(true)
  })
  it('vienen los tres atajos', () => expect(AJUSTES.atajos).toHaveLength(3))
})
it('TMDB: especiales fuera, géneros combinados abiertos, tráiler en español', () => {
  const t = aTitulo({ id: 9, name: 'X', genres: [{ id: 10765 }, { id: 18 }], seasons: [{ season_number: 0 }, { season_number: 1, episode_count: 6, air_date: '2022-02-02' }], videos: { results: [{ site: 'YouTube', type: 'Trailer', key: 'en', iso_639_1: 'en' }, { site: 'YouTube', type: 'Trailer', key: 'es', iso_639_1: 'es' }] } }, 'tv')
  expect(t.temporadas.map(x => x.numero)).toEqual([1]); expect(t.generos).toEqual(['Ciencia ficción', 'Fantasía', 'Drama']); expect(t.trailerKey).toBe('es')
})
it('los títulos encogen antes de partir palabras', () => { expect(tamTitulo('La Última Bahía', 32, 222, 4)).toBe(32); expect(tamTitulo('Doce Campanadas', 32, 222, 4)).toBeLessThan(32) })
it('el sorteo favorece al que más pesa sin repetir siempre', () => {
  let a = 0; for (let k = 0; k < 2000; k++) if (barajarPor(['a', 'b'], x => x === 'a' ? 9 : 1)[0] === 'a') a++
  expect(a).toBeGreaterThan(1700); expect(a).toBeLessThan(1900)
})
