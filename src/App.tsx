import { useEffect, useState, type ReactNode } from 'react'
import { useApp } from './lib/almacen'
import { cerrarPantalla, clavePantalla, usePila, type Pantalla } from './lib/nav'
import { Mensaje } from './ui/base'
import { css } from './ui/css'
import { Login, SinAcceso } from './pantallas/Login'
import { Principal } from './pantallas/Principal'
import { Anadir } from './pantallas/Anadir'
import { Ficha } from './pantallas/Ficha'
import { Valorar } from './pantallas/Valorar'
import { Ajustes, Atajos, EditarAtajo, Perfil } from './pantallas/Ajustes'
import { Config } from './swipe/Config'
import { Solo } from './swipe/Solo'
import { EnSesion, Invitacion } from './swipe/EnSesion'

function pintar(x: Pantalla): ReactNode {
  switch (x.p) {
    case 'anadir': return <Anadir />
    case 'ficha': return <Ficha id={x.id} suelto={x.suelto} alCerrar={() => cerrarPantalla(x)} />
    case 'valorar': return <Valorar id={x.id} alCerrar={() => cerrarPantalla(x)} />
    case 'ajustes': return <Ajustes />
    case 'perfil': return <Perfil />
    case 'atajos': return <Atajos />
    case 'atajo': return <EditarAtajo id={x.id} />
    case 'swipe': return <Config alCerrar={() => cerrarPantalla(x)} />
    case 'solo': return <Solo tipo={x.tipo} filtros={x.filtros} />
    case 'sesion': return <EnSesion id={x.id} alCerrar={() => cerrarPantalla(x)} />
  }
}

export function App() {
  const fase = useApp(e => e.fase), cine = useApp(e => e.ajustes.efectosCine), reducir = useApp(e => e.reducir), pila = usePila()
  const [sistema, setSistema] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => { const m = matchMedia('(prefers-reduced-motion: reduce)'), f = () => setSistema(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, [])
  return (
    <div className={`app${cine ? '' : ' sin-cine'}${reducir || sistema ? ' quieto' : ''}`}>
      {fase === 'fuera' && <Login />}
      {fase === 'sinAcceso' && <SinAcceso />}
      {fase === 'dentro' && <>
        <div className="capa" style={{ isolation: 'isolate' }}><Principal /></div>
        {pila.map((x, n) => <div key={clavePantalla(x)} className="capa" style={{ zIndex: 30 + n }}>{pintar(x)}</div>)}
        <Invitacion />
      </>}
      <Telon abierto={fase !== 'cargando'} quieto={reducir || sistema} />
      <Mensaje />
    </div>
  )
}

/** Tapa la carga y se abre al entrar. */
function Telon({ abierto, quieto }: { abierto: boolean; quieto: boolean }) {
  const [fuera, setFuera] = useState(false)
  useEffect(() => { if (abierto) { const t = setTimeout(() => setFuera(true), quieto ? 0 : 1000); return () => clearTimeout(t) } }, [abierto])
  if (fuera) return null
  return (
    <div aria-hidden="true" style={css('position:absolute;inset:0;z-index:100;overflow:hidden;pointer-events:none')}>
      {(['Izq', 'Der'] as const).map(l => <div key={l} className="curtain" style={css(`position:absolute;top:0;bottom:0;${l === 'Izq' ? 'left:0' : 'right:0'};width:50.5%;box-shadow:0 0 40px rgba(0,0,0,.6);${abierto ? `animation:telon${l} .95s cubic-bezier(.6,0,.3,1) forwards` : ''}`)} />)}
      {!abierto && <div className="valance" />}
    </div>
  )
}
