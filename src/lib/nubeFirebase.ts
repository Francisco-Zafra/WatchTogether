import { initializeApp } from 'firebase/app'
import { browserLocalPersistence, browserPopupRedirectResolver, connectAuthEmulator, GoogleAuthProvider, initializeAuth, indexedDBLocalPersistence, onAuthStateChanged, signInWithCredential, signInWithPopup, signOut } from 'firebase/auth'
import { collection, connectFirestoreEmulator, deleteDoc, deleteField, doc, initializeFirestore, onSnapshot, persistentLocalCache, persistentMultipleTabManager, query, runTransaction, setDoc, updateDoc, where } from 'firebase/firestore'
import type { Nube } from './nube'

// No es un secreto: identifica el proyecto. Quien protege los datos son las reglas.
const app = initializeApp({
  apiKey: 'AIzaSyAGwba_eA1C1fH7aaQc7Ep_3QD-OdL19Nc',
  authDomain: 'watchtogether-34ce7.firebaseapp.com',
  projectId: 'watchtogether-34ce7',
  storageBucket: 'watchtogether-34ce7.firebasestorage.app',
  messagingSenderId: '354157104100',
  appId: '1:354157104100:web:5828c623619f2cd4dbd5f1',
})
const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence], popupRedirectResolver: browserPopupRedirectResolver })
const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }), ignoreUndefinedProperties: true })

/** `vite --mode emulador`: la app de verdad contra los emuladores de Firebase. ?como=fran elige la cuenta. */
const EMULADOR = import.meta.env.MODE === 'emulador'
if (EMULADOR) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8099)
}

export const nubeFirebase: Nube = {
  alCambiarCuenta: cb => {
    onAuthStateChanged(auth, u => cb(u && { uid: u.uid, nombre: (u.displayName ?? '').split(' ')[0] || 'Tú', correo: u.email ?? '', foto: u.photoURL?.replace(/=s\d+-c$/, '=s256-c') ?? null }))
  },
  async entrar() {
    if (EMULADOR) {
      const quien = new URLSearchParams(location.search).get('como') ?? 'fran'
      await signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: quien, email: `${quien}@ejemplo.com`, email_verified: true, name: quien[0].toUpperCase() + quien.slice(1) })))
      return
    }
    const p = new GoogleAuthProvider()
    p.setCustomParameters({ prompt: 'select_account' })
    await signInWithPopup(auth, p)
  },
  salir: () => signOut(auth),
  doc: (ruta, cb, error) => onSnapshot(doc(db, ruta), s => cb(s.data() ?? null, s.metadata.fromCache), e => error?.(e.code)),
  col: (ruta, cb, error, donde) => {
    const c = collection(db, ruta)
    return onSnapshot(donde ? query(c, where(donde[0], 'in', donde[1])) : c,
      s => cb(s.docs.map(d => ({ ...d.data(), id: d.id })), s.metadata.fromCache), e => error?.(e.code))
  },
  poner: (ruta, d) => setDoc(doc(db, ruta), d),
  editar: (ruta, cambio, rutaEnConflicto) => runTransaction(db, async tx => {
    const ref = doc(db, ruta)
    if (rutaEnConflicto && (await tx.get(doc(db, rutaEnConflicto))).exists()) return false
    const actual = (await tx.get(ref)).data() ?? null, datos = cambio(actual)
    if (!datos) return false
    tx.set(ref, { ...actual, ...datos })
    return true
  }),
  mover: (origen, destino, combinar) => runTransaction(db, async tx => {
    const de = doc(db, origen), a = doc(db, destino)
    const datos = (await tx.get(de)).data()
    if (!datos) return false
    const movidos = combinar(datos, (await tx.get(a)).data() ?? null)
    if (!movidos) return false
    tx.set(a, movidos); tx.delete(de)
    return true
  }),
  dejar: (origen, destino, combinar) => runTransaction(db, async tx => {
    const de = doc(db, origen), datos = (await tx.get(de)).data()
    if (!datos) return false
    tx.set(doc(db, destino), combinar(datos)); tx.delete(de)
    return true
  }),
  mezclar: (ruta, d) => setDoc(doc(db, ruta), d, { merge: true }),
  actualizar: (ruta, d) => updateDoc(doc(db, ruta), Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v === undefined ? deleteField() : v]))),
  borrar: ruta => deleteDoc(doc(db, ruta)),
}
