import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, describe, it } from 'vitest'
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, doc, getDoc, getDocs, setDoc, writeBatch } from 'firebase/firestore'

let t: RulesTestEnvironment
const db = (uid: string, email: string, email_verified = true) => t.authenticatedContext(uid, { email, email_verified }).firestore()
const fran = () => db('f', 'CORREO_FRAN'), extraño = () => db('x', 'otro@ejemplo.com')

beforeAll(async () => {
  t = await initializeTestEnvironment({
    projectId: 'demo-watchtogether',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  })
  await t.withSecurityRulesDisabled(async c => { await setDoc(doc(c.firestore(), 'config/tmdb'), { token: 'x' }) })
})
afterAll(() => t.cleanup())

describe('Firestore', () => {
  it('los de casa leen y escriben', async () => {
    await assertSucceeds(setDoc(doc(fran(), 'items/movie_1'), { titulo: 'x' }))
    await assertSucceeds(getDocs(collection(fran(), 'items')))
    await assertSucceeds(setDoc(doc(fran(), 'ajustes/compartidos'), { sorpresas: 5 }))
    await assertSucceeds(setDoc(doc(fran(), 'sesiones/s1'), { estado: 'esperando' }))
    await assertSucceeds(getDoc(doc(fran(), 'config/tmdb')))
  })
  it('nadie escribe config', () => assertFails(setDoc(doc(fran(), 'config/tmdb'), { token: 'y' })))
  it('otra cuenta, sin verificar o sin sesión: nada', async () => {
    for (const d of [extraño(), db('f', 'CORREO_FRAN', false), t.unauthenticatedContext().firestore()]) {
      for (const r of ['config/tmdb', 'items/movie_1', 'usuarios/f', 'sesiones/s1', 'ajustes/compartidos']) await assertFails(getDoc(doc(d, r)))
      await assertFails(setDoc(doc(d, 'items/movie_2'), { titulo: 'x' }))
      await assertFails(setDoc(doc(d, 'usuarios/x'), { nombre: 'x' }))
    }
  })
  it('cada uno solo toca lo suyo', async () => {
    await assertSucceeds(setDoc(doc(fran(), 'usuarios/f'), { nombre: 'Fran' }))
    await assertFails(setDoc(doc(fran(), 'usuarios/e'), { nombre: 'x' }))
    await assertSucceeds(setDoc(doc(fran(), 'sesiones/s1/votos/f'), { a: true }))
    await assertFails(setDoc(doc(fran(), 'sesiones/s1/votos/e'), { a: true }))
    await assertSucceeds(getDoc(doc(fran(), 'sesiones/s1/votos/e')))
    await assertSucceeds(setDoc(doc(fran(), 'avisos/f/cerrados/a'), { en: 1 }))
    await assertFails(getDoc(doc(fran(), 'avisos/e/cerrados/a')))
  })
  it('solo el dueño puede consultar y escribir su lista personal', async () => {
    const elena = db('e', 'CORREO_ELENA'), ruta = 'usuarios/e/items/tv_1'
    await assertSucceeds(setDoc(doc(elena, ruta), { titulo: 'x' }))
    await assertSucceeds(getDocs(collection(elena, 'usuarios/e/items')))
    await assertFails(getDoc(doc(fran(), ruta)))
    await assertFails(getDocs(collection(fran(), 'usuarios/e/items')))
    await assertFails(setDoc(doc(fran(), ruta), { titulo: 'y' }))
    await assertFails(setDoc(doc(extraño(), 'usuarios/x/items/tv_1'), { titulo: 'z' }))
  })
  it('impide añadir a la lista personal un título que ya es compartido', async () => {
    await assertSucceeds(setDoc(doc(fran(), 'items/movie_3'), { titulo: 'x' }))
    await assertFails(setDoc(doc(fran(), 'usuarios/f/items/movie_3'), { titulo: 'x' }))
  })
  it('al otro solo se le puede dejar un título sacándolo de la compartida, sin pisar el suyo', async () => {
    const f = fran(), e = db('e', 'CORREO_ELENA')
    await assertSucceeds(setDoc(doc(e, 'usuarios/e'), { nombre: 'Elena' }))
    const dejar = (id: string, quitar = true) => { const b = writeBatch(f); b.set(doc(f, `usuarios/e/items/${id}`), { titulo: 'x' }); if (quitar) b.delete(doc(f, `items/${id}`)); return b.commit() }
    await assertFails(dejar('movie_5'))
    for (const id of ['movie_5', 'movie_6']) await assertSucceeds(setDoc(doc(f, `items/${id}`), { titulo: 'x' }))
    await assertFails(dejar('movie_5', false))
    await assertSucceeds(dejar('movie_5'))
    await assertSucceeds(getDoc(doc(e, 'usuarios/e/items/movie_5')))
    await assertFails(getDoc(doc(f, 'usuarios/e/items/movie_5')))
    await setDoc(doc(f, 'items/movie_5'), { titulo: 'x' })
    await assertFails(dejar('movie_5'))
  })
  it('permite mover de la lista compartida a la personal en una sola escritura', async () => {
    const f = fran(), compartida = doc(f, 'items/movie_4'), personal = doc(f, 'usuarios/f/items/movie_4')
    await assertSucceeds(setDoc(compartida, { titulo: 'x' }))
    const mover = writeBatch(f)
    mover.set(personal, { titulo: 'x' }); mover.delete(compartida)
    await assertSucceeds(mover.commit())
    await assertFails(getDoc(doc(db('e', 'CORREO_ELENA'), personal.path)))
  })
})
