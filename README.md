# WatchTogether

PWA para decidir entre dos qué ver. La cartelera muestra los títulos compartidos y los de tu lista personal, con una ficha por título.
React + Vite, Firebase (Auth y Firestore, plan gratuito) y TMDB. Se publica sola en GitHub Pages al subir a `master`.

## Puesta en marcha (una vez)

1. **Auth** (consola de Firebase): activa solo Google. En *Dominios autorizados* deja `localhost` y `francisco-zafra.github.io`.
2. **Firestore**: crea la base de datos y pega `firestore.rules` en *Reglas*, cambiando `CORREO_FRAN` y `CORREO_ELENA` por los correos reales. Hazlo en la consola: el repo es público.
3. **TMDB**: crea a mano el documento `config/tmdb` con el campo de texto `token` = token de lectura (el largo, v4).
4. **GitHub**: *Settings → Pages → Source: GitHub Actions*.
5. Abre la app en Chrome y *Instalar aplicación*. El primero que entra se queda el dorado y el segundo el rojo: **Fran, primero**.

En el swipe en pareja, las cartas de la lista y las recomendaciones de TMDB se preparan a partir de los títulos compartidos. Random en solitario usa las dos listas como referencia y propone títulos nuevos. Puedes guardar cada sugerencia **Para mí** o **Para los dos**. Las que marcas como vistas en solitario van a la lista compartida, a tu nombre. En la ficha de un título compartido puedes dejárselo a la otra persona: pasa a su **Para mí**.

**A futuro** es una lista de los dos para lo que queréis ver más adelante. Se elige al añadir o desde el estado de la ficha, no entra en el swipe y vuelve a Pendientes con **Pasar a Pendientes**.

**Herederos** funciona igual, pero para lo que queréis ver con vuestros niños. Se divide en **Niño**, **Adolescente** e **Indef.** (sin decidir), y tampoco sirve de referencia para las recomendaciones.

## Desarrollo

| Orden | Qué hace |
| --- | --- |
| `npm run dev` | Contra el Firebase de verdad |
| `npm run demo` | Datos inventados, sin Firebase ni TMDB. Con `?como=elena` en otra pestaña se prueba el swipe a dos. `?reiniciar` vuelve a empezar |
| `npm run dev:local` | TMDB de verdad, base de datos en el navegador. Necesita `.env.tmdb.local` con `VITE_TMDB_TOKEN=...` (git lo ignora). Arriba hay un selector Fran / Elena para probar el swipe a dos |
| `npm test` | Lógica |
| `npm run test:reglas` | Reglas en el emulador (necesita Java 21 o más) |

`recursos/iconos.py` regenera los iconos a partir del PNG original. `src/ui/diseno.css` es el CSS común del lienzo, copiado tal cual.
