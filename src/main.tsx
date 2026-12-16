import { createRoot } from 'react-dom/client'
import '@fontsource/limelight/latin.css'
import '@fontsource/limelight/latin-ext.css'
import '@fontsource/poiret-one/latin.css'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-500.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/inter/latin-700.css'
import '@fontsource/inter/latin-ext-400.css'
import '@fontsource/inter/latin-ext-500.css'
import '@fontsource/inter/latin-ext-600.css'
import '@fontsource/inter/latin-ext-700.css'
import './ui/diseno.css'
import './ui/app.css'
import { arrancar } from './lib/almacen'
import { App } from './App'

arrancar()
createRoot(document.getElementById('root')!).render(<App />)
