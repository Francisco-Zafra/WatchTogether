# WatchTogether · Brief técnico para construir la v1

> **Para Claude Code.** Este documento manda junto al diseño. Si algo de aquí choca con el diseño, **gana el diseño**. Si algo no está ni aquí ni en el diseño, pregunta antes de inventarlo.

## 0. Fuente de verdad: el diseño

- **Lienzo de diseño:** https://claude.ai/artifact/CPGDg7Yd5APftSQFqsDKyD (slug `5c304456-b745-42de-9c8f-29006f005644`).
- Cada pantalla es un archivo `project/<Nombre>.dc.html` del lienzo. Léelos **todos** antes de empezar y copia los valores exactos (colores, tamaños, radios, sombras, espaciados, textos). No redondees ni "mejores".
- Los pósters del diseño son **inventados** (formas CSS con títulos ficticios). En la app van los pósters reales de TMDB en su lugar, con el mismo tamaño, radio y sombra.
- Los textos del diseño son los definitivos. Nada de frases explicativas de relleno: si una pantalla no tiene un texto en el diseño, no lo añadas.

| Archivo | Pantalla |
| --- | --- |
| `Main.dc.html` | Login |
| `LoginSinAcceso.dc.html` | Login con cuenta no autorizada |
| `Pelis.dc.html` | Pelis · pestaña Pendientes, con banner y un filtro activo |
| `Series.dc.html` | Series · pestaña Viendo |
| `Vacio.dc.html` | Estado vacío |
| `FichaPeli.dc.html` | Ficha de peli (bocadillo de notas abierto) |
| `FichaSerie.dc.html` | Ficha de serie (bocadillo de "Dónde verla" abierto) |
| `Anadir.dc.html` | Buscar y añadir |
| `Valorar.dc.html` | Valorar al marcar como vista |
| `Ajustes.dc.html` | Ajustes |
| `FiltrosHoja.dc.html` | Hoja de filtros |
| `AjustesAtajos.dc.html` | Ajustes › Atajos |
| `AtajoEditar.dc.html` | Ajustes › Editar un atajo |
| `SwipeConfig.dc.html` | Configurar swipe |
| `SalaEspera.dc.html` | Sala de espera con cuenta atrás |
| `Carta.dc.html` | Carta de swipe (votando sí) |
| `CartaReverso.dc.html` | Reverso de la carta |
| `Match.dc.html` | Match |
| `Casi.dc.html` | Sin match |

## 1. Stack

- **Frontend:** PWA estática en **GitHub Pages**, instalable, solo móvil en vertical. En pantallas grandes se centra con ancho de móvil (390 px de referencia).
- **Recomendado:** Vite + TypeScript + React, Firebase JS SDK modular, `vite-plugin-pwa`, despliegue con GitHub Actions a Pages. Si prefieres otro framework, propónlo antes.
- **Backend:** solo Firebase. Auth con Google y Firestore (con listeners en tiempo real para el swipe).
- **Datos:** API de TMDB en `es-ES`, con respaldo en `en-US` si falta la sinopsis. Proveedores ("dónde verla") de TMDB para región `ES` (datos de JustWatch).
- **Sin integración** con Jellyfin ni Seerr en la v1.

## 2. Seguridad

- Lista blanca de los dos correos en las reglas de Firestore (ver §8).
- El token de lectura de TMDB vive en `config/tmdb`, solo lo pueden leer los dos usuarios y nadie puede escribirlo desde la app (se mete a mano en la consola).
- Dominios autorizados en Auth: solo `<usuario>.github.io` y `localhost`.
- Si la cuenta no está en la lista: pantalla `LoginSinAcceso` y cerrar sesión.

## 3. Sistema visual

**Tono:** sala de cine clásica, oscura y cálida. Solo modo oscuro. El contenido va directamente sobre el fondo; nada de tarjetas con borde por todas partes (la excepción son los bloques agrupados de Ajustes).

**Colores** (copiar de los archivos; estos son los principales):

| Uso | Valor |
| --- | --- |
| Fondo | `#0c0909` |
| Fondo de hojas | `#171110` / bocadillos `#2a201c` |
| Texto | `#f4ecdc` · secundario `#ddd2bf` · apagado `#b5a893` · mínimo `#8f8473` |
| Rojo terciopelo | `#a3162b` / `#c8283c` |
| Dorado | `#e0b65a` / `#f1cd77` · degradado de botón `#f1cd77 → #d6a44c` |
| Avatar Fran | dorado `#e0b65a` con letra `#1a1208` |
| Avatar Elena | rojo `#c8283c` con letra blanca |

**Tipografía** (Google Fonts): **Limelight** para títulos de marquesina, **Poiret One** en mayúsculas espaciadas para etiquetas de sección, **Inter** para todo lo demás.

**Texturas y luz:** grano de película muy sutil encima de cada pantalla, halos dorados suaves en lo dorado (como bombillas) y degradados radiales de luz detrás de los focos.

**Componentes clave:**

- **Botones con forma de entrada de cine:** rectángulo con dos muescas semicirculares en los lados (máscara CSS). Lo llevan todos los botones de acción (dorado principal, rojo, oscuro y el de Google). Como la máscara recorta las sombras, el halo va en un contenedor con `filter: drop-shadow` (ver `.glow` en los archivos).
- **Chips** de filtros y etiquetas: píldora.
- **Botones redondos de icono** (cerrar, añadir, ajustes): círculos.
- **Barra inferior:** Pelis (claqueta) · **Swipe** en el centro (entrada dorada inclinada con dos cartas en abanico, etiqueta "SWIPE") · Series (televisor).
- **Iconos:** de línea, sencillos. Nunca emojis en la interfaz.
- **Bocadillos (popovers):** fondo `#2a201c`, borde dorado tenue y pico apuntando al botón que los abre. Se cierran tocando fuera.
- **Hojas** que suben desde abajo, con asa, en vez de ventanas centradas. Se cierran deslizando hacia abajo.
- **Zonas táctiles** de 44 px mínimo, aunque el dibujo sea más pequeño.
- Respetar zonas seguras (notch y barra de gestos). No dibujar barra de estado falsa.

## 4. Pantallas y comportamiento

### Login
Telón rojo, cartel de marquesina con bombillas y "Watch / Together", lema y botón "Entrar con Google". Sin autorización: `LoginSinAcceso`.

### Pelis y Series (pantalla principal)
- Cabecera: "En cartel" + título, botón **+** (añadir) y **ajustes**.
- Pestañas **Pendientes · Viendo · Vistas** con contador. **Vistas hace de histórico** (no hay pantalla de histórico aparte).
- **Banner de avisos de series** bajo las pestañas: la semana previa al estreno de una temporada y cuando sale. Con ✕ (cerrado no vuelve para ese aviso). Si hay varios, se pasan deslizando ("1 de 2").
- **Fila de filtros:** chip "Filtros" (con contador si hay alguno activo) + un chip por filtro activo con ✕ para quitarlo + a la derecha el orden actual ("⇅ Recientes"), que abre una mini hoja con Recientes, Nota, Duración y A-Z.
- **Hoja de filtros** (`FiltrosHoja`): Género, Duración, Nota y Añadida por, todo con chips de un toque, y botón "Ver N pelis". En Series, Duración se cambia por **Estado** (Al día, A medias, Nueva temporada) y **Temporadas** (1-2, 3-5, más). Esa variante no está dibujada: sigue el mismo estilo.
- **Cuadrícula de 2 columnas:**
  - Pelis: etiquetas de nota y duración sobre el póster; debajo título, año · género y avatar de quién la añadió.
  - Series: nota y estado (o "Nueva T5" en rojo) sobre el póster; barra de progreso por temporadas ("T4/5") y próximo episodio si lo hay.
- **Estado vacío:** proyector apagado, "La sala está vacía" y "Añadir la primera".
- **Carga:** tarjetas fantasma con forma de póster, nunca una rueda girando. **Sin conexión:** aviso discreto de que se muestran datos guardados.

### Añadir
Hoja con buscador contra TMDB (pelis y series a la vez), pestañas Todo · Pelis · Series y resultados con etiqueta PELI/SERIE.
- **+** pequeño en cada resultado.
- Al elegir uno: campo de nota opcional con el botón "Añadir" dentro.
- Si ya está en el backlog: "Ya está en cartel. ¿Tan buena era?" y no se puede añadir.

### Ficha de peli y de serie
- Fondo a lo ancho con degradado, póster, título, metadatos y nota TMDB, y chips de género.
- Fila de acciones: **Tráiler** · **Dónde verla** (abre un bocadillo con cada plataforma, tipo de acceso y enlace ↗, más "Según JustWatch") · **botón de notas** redondo con contador (abre un bocadillo con la nota de cada uno y "Escribir la mía").
- **Sinopsis** cortada a 3 líneas con "Leer más".
- **Reparto** (y dirección o creación) con iniciales o foto de TMDB.
- **Solo series, temporadas en lista:**
  - Ordenadas de la más reciente a la más antigua, cada una con check de vista, episodios y año, y la nueva con la etiqueta "Nueva".
  - Se ven **3**; si hay más, aparece "Ver las N temporadas ▾", que despliega el resto en la misma lista (sin scroll interno).
  - El próximo episodio va en la cabecera de la sección.
- **Barra inferior fija:** selector de estado ("Pendiente ▾" / "Viendo ▾") y botón principal ("Ya la vimos" en pelis, "Marcar T5 vista" en series). Arriba: cerrar (deslizar abajo) y borrar.
- Si está vista: la valoración de cada uno y la fecha.

### Valorar al marcar como vista
Hoja con la entrada que se rompe en dos, "¡Vista!", título y estrellas de 1 a 5 para cada uno, fecha editable y "Guardar en Vistas".

### Ajustes (`Ajustes`, `AjustesAtajos`, `AtajoEditar`)
- Tarjeta de perfil: los dos avatares, "Fran y Elena", "Entras como … · Google".
- **Swipe:**
  - **Atajos (4)**
  - **Sorpresas de TMDB (5 por sesión)**
  - **Orden de las cartas** (el mismo para los dos o barajado para cada uno)
- **Pantalla:** Efectos de cine (interruptor) y Reducir movimiento (también se activa solo si el móvil lo pide).
- Cerrar sesión, y créditos de TMDB y JustWatch.
- **Atajos:** siempre son **4** y no se borran.
  - Se reordenan arrastrando y se editan: nombre, géneros que entran, géneros fuera, duración de pelis, duración de episodios, nota mínima y estados de serie.
  - Abajo: "Guardar" y "Restablecer".
  - "Lo de siempre" es el atajo **por defecto**.

| Atajo por defecto | Filtros |
| --- | --- |
| Lo de siempre | Las dos · máximo 2h 15m · nota 6.5+ |
| Algo cortito | Pelis de menos de 1h 45m · episodios de 30 min o menos |
| Ligero | Entran comedia, animación y familia · fuera drama, thriller, terror y bélica |
| Joyitas | Nota 7.5+ |

### Swipe en directo
1. **Configurar** (`SwipeConfig`):
   - Primero se elige Pelis, Series o Las dos.
   - Debajo, los 4 atajos como tarjetas de un toque ("Lo de siempre" marcado por defecto). Se pueden combinar y llevan "Editar" hacia Ajustes.
   - Abanico del mazo con "24 cartas · 5 sorpresas de TMDB", botón "Empezar y avisar a Elena" y enlace "Más filtros" para un ajuste puntual que no se guarda.
2. **Invitación:** al otro le sale un aviso arriba, "Elena ha empezado un swipe. ¿Te unes?" (no dibujado: usa el estilo del banner).
3. **Sala de espera:**
   - Tira de película con la **cuenta atrás de película antigua estilo SMPTE**: fotograma sepia, cruz, dos círculos, barrido que gira y número grande, con rayas, polvo y parpadeo. Va 3, 2, 1.
   - Debajo, dos **butacas** de cine (12 y 13) con los avatares y "Listo/Lista".
4. **Carta** (`Carta`):
   - **La carta es una entrada:** el póster arriba y un talón color papel separado por una línea troquelada con muescas. En el talón van título, año, duración, nota y género, más un botón **ⓘ** que la gira.
   - **Etiquetas:** Peli/Serie, "Sugerencia" o "Continuar T2" para series a medias.
   - **Mazo:** detrás asoman 2 cartas en abanico.
   - **Progreso:** arriba, una tira de película con un fotograma por carta.
   - **Votar:** deslizar o usar los botones (entrada rota = no, entrada dorada ✓ = sí). Al arrastrar a la derecha aparece el sello dorado "¡ESTA!" y la sala se ilumina; a la izquierda, sello "PASO" y la sala se apaga. No se ve lo que vota el otro.
5. **Reverso** (`CartaReverso`): terciopelo granate con sinopsis, reparto, dónde verla y "Ver tráiler", más el motivo de la sugerencia o vuestras notas si es del backlog. Una ✕ vuelve al póster, y se puede votar con la carta girada.
6. **Match:**
   - Fondo hecho con el póster difuminado, foco cenital y rayos girando.
   - Cartel MATCH con bombillas que se encienden una a una, inclinado y por delante del póster.
   - Póster en 3D con reflejo, palomitas a tres profundidades, confeti y vuestros avatares.
   - "Los dos dijisteis que sí", datos de la peli y los botones "¡Esta!" y "Seguir buscando" (los matches se acumulan y al final se elige entre ellos).
7. **Casi:** lo que quería solo cada uno, "Otra ronda" (con 10 sugerencias nuevas) y "Lo dejamos por hoy".

### Animaciones
| Momento | Animación |
| --- | --- |
| Abrir la app | Se abre un telón rojo |
| Empezar swipe | Cuenta atrás de película antigua |
| Deslizar carta | Se inclina y sale volando, con sello y luz |
| Match | Bombillas que se encienden una a una y palomitas |
| Marcar como vista | La entrada se rompe por la mitad |
| Temporada nueva | El banner entra desde arriba con destello |
| Cambiar de pestaña | Fundido corto |

Con "Reducir movimiento" activo (o si el sistema lo pide), todo pasa a fundidos simples.

## 5. Firestore

```
config/tmdb
  token: "..."                       // lectura TMDB, se mete a mano

ajustes/compartidos                  // de los dos
  sorpresas: 5
  mismoOrden: true
  efectosCine: true
  atajos: [                          // siempre 4, en el orden de la lista
    { id, nombre, icono, porDefecto,
      filtros: { tipo?, generosIn[], generosOut[],
                 durMaxPeli?, durMaxEpisodio?, notaMin?,
                 estadosSerie[] } }
  ]

items/{tipo_tmdbId}                  // movie_438631, tv_1399
  // De TMDB (se guarda al añadir)
  tipo: "movie" | "tv"
  tmdbId, titulo, tituloOriginal, sinopsis
  poster, fondo, fecha, nota, generos[], keywords[]
  director | creadores[], reparto[{nombre, personaje, foto}]
  trailerKey, edad
  proveedores[{nombre, tipo: "suscripcion"|"alquiler"|"compra", enlace}]
  duracion                           // pelis
  temporadas[{numero, episodios, año}], estadoSerie,
  proximoEpisodio{temporada, episodio, fecha}   // series
  actualizadoEn                      // refrescar proveedores y episodios

  // Vuestro
  estado: "pendiente" | "viendo" | "vista"
  estadoSerie: "pendiente"|"viendo"|"al_dia"|"terminada"|"abandonada"
  origen: "backlog" | "sugerencia"
  añadidaPor, añadidaEn
  notas: { uid: { texto, fecha } }   // una por persona (bocadillo)
  temporadasVistas: [1, 2, 3, 4]     // checks por temporada
  vistaEn, valoraciones: { uid: 1-5 }

avisos/{uid}/cerrados/{avisoId}      // banners cerrados por cada uno

sesiones/{id}
  creadaPor, creadaEn
  estado: "esperando" | "cuentaAtras" | "jugando" | "terminada"
  tipo: "movie" | "tv" | "ambos"
  atajos[], filtrosExtra{}           // copia de lo elegido
  mazo[itemId | tmdbRef]             // backlog + sorpresas
  ordenPorUsuario?: { uid: [indices] }
  participantes: { uid: { listo, unidoEn } }
  matches[], elegida?
sesiones/{id}/votos/{uid}
  { itemId: true | false }
```

**Proveedores y episodios:** al abrir una ficha, si `actualizadoEn` tiene más de una semana, se vuelven a pedir a TMDB en segundo plano. Si se estrena una temporada nueva, la serie pasa sola de "al día" a "viendo" con la etiqueta "Nueva T*n*".

## 6. Reglas de Firestore

```
rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    function esDeCasa() {
      return request.auth != null &&
        request.auth.token.email in ['CORREO_FRAN', 'CORREO_ELENA'];
    }
    match /config/{doc}   { allow read: if esDeCasa(); allow write: if false; }
    match /ajustes/{doc}  { allow read, write: if esDeCasa(); }
    match /items/{id}     { allow read, write: if esDeCasa(); }
    match /avisos/{uid}/{rest=**} {
      allow read, write: if esDeCasa() && request.auth.uid == uid;
    }
    match /sesiones/{id} {
      allow read, write: if esDeCasa();
      match /votos/{uid} {
        allow read: if esDeCasa();
        allow write: if esDeCasa() && request.auth.uid == uid;
      }
    }
  }
}
```

## 7. PWA

- Manifest con `display: standalone`, orientación vertical y color de tema y de fondo `#0c0909`.
- **Icono de la app:** te lo paso yo (PNG de palomitas, entrada y flecha). Genera los tamaños, con versión *maskable*.
- Pantalla de arranque con telón o marquesina.
- Caché del shell y de los datos ya cargados para el modo sin conexión.

## 8. Forma de trabajar

1. Lee el lienzo completo y resume los componentes comunes antes de escribir código.
2. Monta primero los **tokens y componentes** (botón entrada, chips, barra inferior, hojas, bocadillos, póster, avatar) y compáralos con el diseño.
3. Después, las pantallas en este orden: Login → Pelis/Series → Añadir → Ficha → Valorar → Ajustes y Atajos → Swipe completo.
4. Comprueba cada pantalla a 390 × 844 contra su artboard. Si te desvías del diseño, dilo y explica por qué.
5. No añadas pantallas, textos ni funciones que no estén aquí o en el diseño.

## 9. Hoja de ruta

- **v1 (esto):** todo lo anterior.
- **v2:** superlike y veto, notificaciones push del swipe, filtro "solo en nuestras plataformas", estadísticas y cambio entre vista de lista y de carteles.
- **v3:** integración con Jellyfin ("La tenéis") y Seerr ("Pedir").

## 10. Pendiente de cerrar

- Correos exactos de la lista blanca.
- Hoja de filtros de Series: decidir si se dibuja o se sigue el patrón.
- Aviso de invitación al swipe, carga, sin conexión y estados vacíos de Viendo y Vistas: no están dibujados; seguir el estilo existente.
