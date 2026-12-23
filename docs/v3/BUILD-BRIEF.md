# Portafolio v3 — brief de construcción

Rama `redesign/v3` de `/home/djmike/projects/system-portfolio`. Reconstrucción desde cero del portafolio/CV de Michael Chang. **No hagas commits ni push.**

## Lee antes de escribir código

1. `PRODUCT.md`: quién visita, qué debe lograr y las restricciones (nada inventado, sin teléfono, datos privados nunca).
2. `.impeccable/surfaces/index-html.md`: **contrato de dirección** (mundo, primer viewport, interacción firma, gramática de movimiento y *raises*). Es la vara con la que te van a revisar. **Nunca copies su texto en el código fuente ni en nada que llegue al navegador** (ni comentarios, ni atributos, ni texto oculto).
3. `/home/djmike/.claude/plugins/cache/impeccable/impeccable/4.9.2/skills/impeccable/reference/craft-floor.md`: piso de calidad y prohibiciones. Recordatorio de lo que más se rompe: **ningún kicker/eyebrow sobre los títulos**, sin texto con degradado, sin glass decorativo, sin emojis como íconos, sin monospace como disfraz (solo números, referencias de caso y código), sin numerar secciones salvo los casos del reglamento (ahí la numeración es navegación real), sin tarjetas iguales de ícono+título+texto como estructura.
4. Dossiers verificados en `docs/v3/research/*.json`: hechos, stack, lo difícil y la lista `sensitive` de cada proyecto.

## Mundo (resumen operativo)

Un juego de mesa de construcción de motor sobre una mesa de nogal aceitado bajo una lámpara cálida. Cartas de cartulina con acabado lino, fichas troqueladas de cartón con el alma gris visible en cada canto, piezas de haya teñida. Cuatro palos, que son color y forma a la vez: **comercio** = carmín ◆, **core y datos** = cobalto ■, **agentes e IA** = maíz ▲, **móvil, medios y juegos** = jade ●. Tipografía: Hepta Slab para los títulos, Atkinson Hyperlegible Next para el texto, Atkinson Hyperlegible Mono solo para datos. El CV es el reglamento del juego: páginas blancas y secciones numeradas por caso.

Estado como forma: `live` = boca arriba con un cubo de producción encima; `active` = boca arriba; `private` = boca abajo con una banda de sellado; `archived` = girada 90°.

## Arquitectura y dueños de archivos

Stack: Vite 8, React 19, TS estricto, Tailwind 4, three, @react-three/fiber, drei, @react-three/postprocessing, gsap (ScrollTrigger, SplitText, Flip, CustomEase), @gsap/react, lenis, simple-icons y maath. **No agregues dependencias**; si de verdad hace falta una, dilo en tu reporte.

| Builder | Es dueño de (crear/editar solo esto) |
|---|---|
| `content` | `src/content/content.ts` (proyectos, servicios; puede pulir perfil), `tests/content.test.ts` |
| `three` | `src/three/**`, `public/models/**` (usar), `public/previews/tableau-poster.webp`, `public/og.jpg`, `tests/three-*.test.ts` |
| `engine` | `src/sections/Engine.tsx`, `src/components/project/**`, `tests/engine-*.test.tsx` |
| `board` | `src/sections/PlayerBoard.tsx`, `src/sections/Market.tsx`, `src/components/board/**`, `tests/board-*.test.tsx` |
| `rulebook` | `src/sections/Rulebook.tsx`, `src/cv/**`, `src/components/rulebook/**`, `scripts/build-cv-pdf.mjs`, `public/cv/*.pdf`, `tests/rulebook-*.test.tsx` |
| `chrome` | `src/sections/Hero.tsx`, `src/sections/Contact.tsx`, `src/components/chrome/**`, `src/notfound/**`, `public/favicon.svg`, `tests/chrome-*.test.tsx` |
| `previews` | `scripts/previews/**`, `public/previews/<id>.{webm,mp4,webp}` (no el póster del tablero), `src/content/previews.json` |

Compartidos (**solo lectura**: si necesitas un cambio, explícalo en tu reporte bajo «Necesito»): `src/styles/global.css`, `src/content/types.ts`, `src/content/ui.ts`, `src/content/preview.ts`, `src/lib/*`, `src/components/ui/*`, `src/components/icons/*`, `src/App.tsx`, `src/main.tsx`, `index.html`, `cv.html`, `404.html`, `vite.config.ts`, `package.json`.

Textos de interfaz propios de tu sección: decláralos dentro de tus archivos como objetos `L10n` (`{ es, en }`) y léelos con `t()`. No edites `ui.ts`.

CSS: Tailwind con los tokens del tema (`bg-walnut-900`, `text-ink`, `font-display`, `bg-carmine`...) o un `.css` propio junto al componente (`Engine.css`), importado desde el componente. Clases utilitarias globales disponibles: `.linen` (cartulina) y `.data` (números tabulares).

## Contratos

- **Contenido**: `import { content } from '../content/content'`; los tipos están en `src/content/types.ts`. `content.projects[0]` es la carta inicial (`kind: 'job'`, el banco). El resto de proyectos va en orden de lectura. Mientras corre el builder `content`, el archivo tiene borradores con la misma forma: programa contra los tipos, no contra los textos.
- **Idioma**: `const { t, tl, locale, setLocale } = useI18n()`; `t(l10n)` devuelve string y `tl(lista)` devuelve string[].
- **Puente DOM↔3D**: `stage` en `src/lib/stage.ts`. Desde el DOM se escribe con `stage.set({...})`; desde la escena se lee con `stage.get()` en `useFrame`; React lee con `useStage(s => s.primitivo)`.
  - Cada sección escribe `section` y `sectionProgress` (0..1) con su ScrollTrigger (`onUpdate`, `onEnter`/`onEnterBack`).
  - `engine` escribe `focusedProject`, `flipped` y `hoveredProject`. `board`/`market` escribe `highlightedTech` (la etiqueta de la tecnología; la escena compara con `techKey()` de `src/components/icons/tech.tsx` contra `project.stack`).
  - `three` escribe `loadProgress`, `ready` e `introDone`.
- **Movimiento**: `import { gsap, ScrollTrigger, SplitText, Flip, EASE, DUR, prefersReducedMotion } from '../lib/motion'` (los plugins ya están registrados). En React usa `useGSAP` de `@gsap/react` con `scope` y limpieza automática. Lenis ya sincroniza ScrollTrigger (`useLenis()`, `scrollToId(id, lenis)` en `src/lib/scroll.tsx`).
- **Entorno**: `useEnv()` → `{ tier: 'high'|'low'|'off', webgl, reducedMotion, coarsePointer }`; `?tier=off` lo fuerza. Con `tier === 'off'` no hay Canvas: todo debe verse y funcionar en DOM sobre la textura de nogal del body.
- **Aislar una sección**: `?only=engine` (o `hero,engine`) renderiza solo esas secciones.
- **Primitivas del mundo** (úsalas en lugar de botones genéricos): `Tile` (ficha troquelada: botón o enlace, `face` = palo/`stock`/`walnut`), `Token` (ficha de madera: etiquetas), `SuitIcon`, `ResourceIcon` (+ `RESOURCE_META`), `TechIcon`/`techIcon`/`techKey`, `SUIT_META` (color, color profundo, color de texto sobre el palo y nombre).
- **Previews**: `project.preview` → `{ webm?, mp4?, poster, synthetic, alt }`. Si `synthetic` es true, el preview muestra visible la etiqueta «Demostración con datos sintéticos» (`ui.synthetic`).
- **Anclas**: secciones `#hero #engine #board #market #rulebook #contact`; proyectos `#p-<id>` dentro de `#engine`.

## Especificación por sección

### Hero y chrome (`chrome`)
- **Hero `#hero`**: primer viewport según el contrato. En escritorio, el tercio izquierdo es un tablero de jugador de cartón (canto gris visible, sombra de lámpara) con estos datos impresos: `h1` con el nombre (Hepta Slab, peso 800, `clamp(3rem, 6vw, 5.75rem)`, tracking ≥ -0.04em), rol, tagline, la línea «Tegucigalpa · UTC−6 · ES/EN/FR» (desde `profile.location`, `timezone` y `languages`), el `Token` de disponibilidad y las fichas `Descargar CV` (palo comercio, primaria, `download`, PDF del idioma activo) y `Escribirme` (`mailto`), más un enlace discreto a `#engine`. Los dos tercios derechos quedan libres para la mesa 3D. Con `tier === 'off'`, esa zona muestra `/previews/tableau-poster.webp` (si no carga, el hueco queda con la textura de la mesa, nunca roto). El texto pinta sin esperar a WebGL. En móvil, primero el tablero y debajo un corredor de 3 cartas: la mesa 3D se ve por detrás de un espacio reservado.
- **Chrome** (`src/components/chrome/Chrome.tsx`, se monta fijo encima de todo):
  - Arriba a la izquierda, la ficha monograma «MC» que vuelve al inicio.
  - Arriba a la derecha, las fichas `ES|EN` con `aria-pressed`.
  - Índice del reglamento: en escritorio, una pestaña vertical en el borde derecho con las 6 secciones, la actual marcada (lee `useStage(s => s.section)`) y `aria-current`. En móvil, una ficha «Índice» abajo que despliega un panel no modal.
  - Mientras `!ready`, un cargador en forma de track de puntuación: una tira de casillas numeradas con un marcador de madera que avanza por casillas según `loadProgress`. Es un evento físico, sin dígitos que interpolan, y no bloquea el contenido. Se oculta con `tier === 'off'`.
  - Selección, foco y scrollbar ya vienen del tema. El enlace de salto ya está en App.
- **Contacto `#contact`**: un cierre real. Primero el «contenido de la caja», con las cuentas calculadas de `content`, nunca escritas a mano: cartas, proyectos en producción, servicios, palos. Luego la invitación, con un título propio en el registro del mundo (por ejemplo, ES «Siguiente turno: el tuyo» / EN «Your move»), el correo con botón de copiar (estado «Copiado» accesible con `aria-live`) y `mailto`, LinkedIn, GitHub y los CV en ES y EN. Al pie, «© 2026 Michael Chang».
- **404** (`src/notfound/main.tsx`): «Falta una pieza». El hueco vacío de una ficha en el inserto de la caja (honesto), la ficha de vuelta al inicio y la ficha al CV. Usa los tokens.
- **Favicon**: `public/favicon.svg`, un meeple o la ficha «MC» en el mundo, legible a 16 px.

### El motor `#engine` (`engine`)
- Arranca con un título y una línea que enseña a leer una carta: palo, coste (`consumes`), producción (`produces`) y efecto. Le sigue un glosario compacto de palos y recursos con `SuitIcon` y `ResourceIcon`, no tarjetas genéricas. Opcional: filtro por palo (fichas con `aria-pressed`; sincroniza `stage.highlightedTech = null` y resalta el palo).
- Un *spread* por proyecto, en orden de `content.projects`, con `id="p-<id>"`. Cada uno es una carta abierta sobre la mesa:
  - **Cara**: ventana de arte con el preview en video (`<video muted loop playsInline preload="none" poster>`, con webm y mp4), banda del palo con su forma, nombre (h3), periodo y estado como forma.
  - **Reverso**: el texto de reglas con `pitch`, `problem`, «Construí» (`built`), «Lo difícil» (`hard`), «Coste» (stack como `Token` + `TechIcon`, y los recursos de `consumes`), «Producción» (`produces`), los `facts` en posiciones fijas con números tabulares (`.data`) y el «contenido» (`components`) numerado como mapa, con huecos honestos para lo que falta.
  - **Enlaces**: `Tile` para «Ver en vivo» si hay `links.live` y para «Código» solo si hay `links.repo`.
  - **Etiqueta sintética**: visible si `preview.synthetic`.
- **Escritorio con `tier !== 'off'`**: secuencia fijada con ScrollTrigger. Un spread a la vez entra con la gramática del mundo (la carta se levanta 180 ms, se voltea 520 ms y se asienta 600 ms) y escribe `stage.focusedProject` y `flipped`. La mesa 3D detrás resalta esa carta y su corredor.
- **Móvil, `tier === 'off'` o movimiento reducido**: los spreads se apilan sin fijar y sin voltear, con las mismas piezas.
- **Video**: se reproduce solo con ≥ 50 % visible y sin movimiento reducido, y se pausa fuera de pantalla. Con movimiento reducido se queda en el póster y aparece un botón «Reproducir». Si el video falla, queda el póster; si falla el póster, una cara con el nombre y el palo, nunca un ícono roto.
- `hover`/`focus` en un spread escribe `stage.hoveredProject`.

### Tablero del jugador `#board` y mercado `#market` (`board`)
- **Tablero**: el puesto en BANHCAFE como tablero de jugador. Puesto, organización, ubicación, periodo y un track de turnos en el que cada casilla es un mes desde `start` hasta hoy (calculado), con un marcador de madera que muestra la duración como evento físico. El resumen, los `highlights` como habilidades impresas en cajas de regla y el stack como fichas, con acentos cobalto (core).
  - **Educación**: una loseta de logro para UNAH con «Cum Laude» (laurel en SVG propio, sin emoji) y su periodo.
  - **Idiomas**: tres fichas con el nivel en palabras.
- **Mercado**: un tablero de mercado de recursos. Filas = niveles en palabras (Principal, Sólido, En práctica, Aprendiendo; EN Primary, Solid, Practicing, Learning), columnas = grupos (Lenguajes, Frontend, Backend, Datos, DevOps, Prácticas), fichas = skills con `TechIcon`. **Sin porcentajes ni barras.**
  - Al hacer `hover`/`focus` en una ficha se escribe `stage.highlightedTech = skill.label` y se muestra «Se usa en: …» con los proyectos cuyo `stack` coincide (`techKey`). Si ninguno coincide, «Se usa en el trabajo» cuando está en el stack del rol, o nada.
  - En móvil, una lista por nivel.

### Reglamento `#rulebook` y `cv.html` (`rulebook`)
- **Sección `#rulebook`**: el CV como reglamento abierto sobre la mesa.
  - **Página izquierda**: el índice de casos (lomo visible) con progreso, que marca el caso actual con IntersectionObserver.
  - **Página derecha**: los casos `1.0 Perfil` (bio y competencias: adaptabilidad, trabajo en equipo, resolución de problemas, comunicación efectiva), `2.0 Experiencia`, `3.0 Proyectos seleccionados` (los `featured`), `4.0 Habilidades` (por grupo y nivel en palabras), `5.0 Educación` y `6.0 Idiomas`, con subcasos `2.1`… y referencias cruzadas («→ 3.2»).
  - **Lectura**: todo abierto, sin acordeones; papel `paper`, tinta `ink`, números de caso en `.data` cobalto; ancho de lectura de 65–75ch.
  - **Fichas**: «Descargar PDF» (ES y EN) y «Versión imprimible» (`/cv.html?lang=<locale>`).
  - **Móvil**: una sola página, con el índice como tira de casos fija arriba.
- **`cv.html`** (`src/cv/main.tsx` y sus componentes): CV imprimible, sin WebGL ni Lenis, sobre papel claro. El orden de lectura sirve a un ATS (texto real, encabezados reales), con `@page` A4 y márgenes, ES/EN con fichas y `?lang`, y el botón «Imprimir / Guardar PDF» oculto al imprimir. Mismos datos que `content`, sin teléfono y sin la imagen del registro del título.
- **`scripts/build-cv-pdf.mjs`** + script npm `cv:pdf` (pide en tu reporte que se agregue a `package.json`): construye o sirve `dist`, abre `/cv.html?lang=es|en` con `playwright-core` y Chromium de `~/.cache/ms-playwright` (copia `findChrome()` de git: `git show main:tests/e2e.mjs`), y genera `public/cv/CV_Michael_Chang_2026_ES.pdf` y `_EN.pdf`, que sustituyen las copias actuales. Puedes ejecutar Chromium solo para esto, en el puerto 4176.

### Mesa 3D (`three`)
- **Escena**: `src/three/Stage.tsx` (export default, props `{ tier, reducedMotion }`). Canvas fijo a pantalla completa detrás del DOM (`position: fixed; inset: 0; z-index: 0; pointer-events: none`). Toda la interacción entra por el DOM y el `stage`. Si quieres *hover* directo sobre cartas 3D en el hero, usa un `pointermove` en `window` con raycast.
- **Materiales**: nogal en la mesa; cartulina con normal de lino y cantos de cartón (`public/textures/*.webp`, que hornea en paralelo un agente de Blender). Cada carga lleva su respaldo procedural en canvas: si una textura no existe todavía o falla, la escena igual se ve bien. Las piezas de madera son haya teñida por palo. `public/models/meeple.glb` (altura 1, origen en la base; puede no existir aún: usa respaldo procedural extruido) va sobre la carta inicial.
- **Mesa**: lámpara cálida (spot con sombras suaves) y un charco de luz con viñeta.
- **Tableau** (todas las piezas de `content`):
  - **Cartas**: cajas redondeadas con cara en CanvasTexture compuesta del póster `/previews/<id>.webp` (con respaldo), banda del palo con su forma, nombre en Hepta Slab, coste y producción con pictogramas. Van en cuatro columnas por palo, y su estado se ve en la forma (boca abajo, girada, cubo encima).
  - **Hubs de servicio**: discos de madera con el pictograma del recurso.
  - **Vías**: rutas como diagrama de tránsito (solo tramos a 0/45/90°, intercambios en los hubs) incrustadas en la mesa y coloreadas por recurso.
  - **Cubos**: viajan a velocidad constante (`DUR.cubeSpeed`) y frenan solo en los hubs.
  - **Layout**: función pura `layoutTableau(content)` con tests (sin solapes, todo tramo múltiplo de 45°, cada servicio de un proyecto conectado a su hub).
- **Intro de troquelado**:
  - **Secuencia**: plancha troquelada → las cartas saltan con su canto gris visible → caen al tableau con un solo asentamiento → las vías se dibujan → arrancan los cubos. Dura unos 2,4 s y se puede saltar (clic o tecla). Al terminar escribe `introDone`.
  - **Movimiento reducido**: el estado final directo.
- **Cámara**: en el hero, unos 55° desde arriba con el tableau en los dos tercios derechos. Lee `section`/`sectionProgress` y `focusedProject`: en el motor se acerca a la carta enfocada, la levanta y resalta su corredor (el resto se atenúa sin perder legibilidad) con DOF (rack focus) en tier high. `hoveredProject` y `highlightedTech` también resaltan. En secciones de lectura (reglamento) la mesa queda de fondo tranquila y se puede bajar a `frameloop="demand"`.
- **Rendimiento y estado**:
  - **Tier high**: DPR ≤ 1,75, sombras y posproceso suave (DOF + SMAA o FXAA).
  - **Tier low**: DPR 1, sin posproceso y menos cubos.
  - **Siempre**: pausar cuando la pestaña no está visible, manejar `webglcontextlost` y escribir `loadProgress` (drei `useProgress`) y `ready` al primer frame.
- **Entregables extra**: `public/previews/tableau-poster.webp` (1600×1000, el tableau final, para `tier=off`) y `public/og.jpg` (1200×630).
- Puedes usar un único servidor de desarrollo en el **puerto 5181** y `playwright-core` + Chromium (WebGL por software, lento) para capturas de tu escena: pocas y por lotes. Ningún otro builder abre navegador salvo `previews` y `rulebook` (este último solo para los PDF).

### Previews (`previews`)
- Por cada id de `src/content/previews.json` (13 proyectos, incluida la carta `banhcafe`):
  - `public/previews/<id>.webm`: VP9, sin audio, bucle de 6–10 s, 1280×800 o 960×600, ≤ 1,2 MB.
  - `public/previews/<id>.mp4`: H.264 `+faststart`, ≤ 1,5 MB.
  - `public/previews/<id>.webp`: póster 1280×800, q≈80, el mejor fotograma.
- **Plan** (en el manifiesto):
  - **Material real**: graba los sitios en producción con `playwright-core` sin enviar formularios ni pedidos, o usa los videos existentes de los dossiers (por ejemplo `videos/exports/tours/aura-espanola.mp4` y `merge-balls.mp4`) y las capturas reales de QA o del repo animadas.
  - **Demos sintéticas**: para lo privado o con datos personales, páginas HTML propias en la identidad visual de cada proyecto (colores del dossier) con datos claramente inventados, grabadas con playwright.
  - **Banco**: nunca muestres datos ni marca del banco. Solo una abstracción AS/400 → API → Vue.
  - **Antes de usar una captura**, revisa que no tenga nada de la lista `sensitive` (correos, teléfonos, nombres reales, tokens, refs de Supabase); si duda, sintética.
- Actualiza `src/content/previews.json` con `synthetic`, `source` (de dónde sale exactamente cada archivo) y `video: false` si un proyecto queda solo con imagen.
- Documenta la procedencia en `scripts/previews/README.md`. Después corre `"/home/djmike/.claude/plugins/cache/impeccable/impeccable/4.9.2/skills/impeccable/scripts/impeccable" embed-prompt --scan public/previews` y resuelve lo que reporte, embebiendo el origen de cada raster.
- Chromium solo de a uno y en el **puerto 5190**. `ffmpeg`, `cwebp` y `magick` están instalados.

## Reglas para todos

- **Accesibilidad**: semántica real (secciones con encabezado, listas como listas, botones como `<button>`), foco visible, objetivos ≥ 44 px, contraste AA, `prefers-reduced-motion` con experiencia completa y nada que dependa solo del color o del movimiento.
- **Sin WebGL**: todo funciona con `tier=off`.
- **Rendimiento**: solo se anima lo que se ve; los loops se pausan fuera de pantalla; nada de `backdrop-filter` en superficies grandes; imágenes y videos con dimensiones para no provocar CLS.
- **Copy**: lenguaje propio del juego, pero claro, porque un reclutador tiene que entenderlo en segundos. Nada de afirmaciones que no estén en el contenido o los dossiers. Respeta las listas `sensitive`.
- **Verificación antes de reportar**:
  - Ejecuta `npx tsc -b`, `npx oxlint` y `npx vitest run` (los errores en archivos de otro builder no son tuyos: anótalos y sigue).
  - Escribe tests para la lógica no trivial.
  - Antes, `source ~/.nvm/nvm.sh`.
  - No ejecutes `vite build` (sale en `dist/` y choca con otros); el integrador construye.
- **Servidores y navegadores**: no levantes servidores ni navegadores salvo los permitidos arriba, porque la máquina tiene 9 GB de RAM.
- **Reporte final** (texto breve): archivos creados o cambiados, qué quedó hecho, qué quedó pendiente o falso, «Necesito» (cambios en archivos compartidos) y cómo verificaste.
