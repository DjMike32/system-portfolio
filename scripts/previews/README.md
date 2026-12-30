# Previews de los proyectos

Cada carta del portafolio tiene tres archivos en `public/previews/`:

| Archivo | Formato | Límite |
|---|---|---|
| `<id>.webm` | VP9, sin audio, 1280×800, bucle de 9 s | ≤ 1,2 MB |
| `<id>.mp4` | H.264, sin audio, `+faststart`, 1280×800 | ≤ 1,5 MB |
| `<id>.webp` | póster 1280×800, q 80, con su procedencia incrustada (`<id>.webp.json`) | — |

`src/content/previews.json` dice, por id, si el preview es una demostración sintética (`synthetic`, que muestra la etiqueta en la carta), de dónde sale exactamente (`source`) y `video: false` si solo hubiera imagen (hoy ninguno).

## Cómo se generan

Requisitos: `ffmpeg`, `cwebp`, `playwright-core` y el Chromium de `~/.cache/ms-playwright`. Solo se abre un Chromium a la vez, con el puerto de depuración 5190. Los intermedios van a `~/.cache/portfolio-previews/<id>/` (o `PREVIEWS_WORK`).

```bash
node scripts/previews/record-live.mjs      # mixedgames, aura-espanola, ortonova
node scripts/previews/compose.mjs          # videos, merge-balls
node scripts/previews/render-synthetic.mjs # las páginas de pages/*.html
npx vitest run scripts/previews            # manifiesto, presupuesto y procedencia
```

Cada script acepta ids sueltos (`node scripts/previews/compose.mjs videos`).

- **`record-live.mjs`**: abre el sitio a 1280×800 y recorre una lista de claves (scroll, puntero y clics de navegación) en el reloj del video, con una captura por cuadro, así el scroll queda suave aunque la página pinte lento. Solo navega, hace scroll y pasa el puntero: nunca envía formularios, ni agrega al carrito, ni crea pedidos.
- **`compose.mjs`**: Chromium pinta la mesa y las cartas una vez; ffmpeg mete cada recorte vertical, sin audio, en la ventana de arte de su carta.
- **`render-synthetic.mjs`**: cada página de `pages/` anima solo con CSS y Web Animations sobre un único reloj (`data-loop`); el script congela todas las animaciones en cada cuadro, así que el render es determinista y el bucle cierra sin salto. `pages/_table.css` es la mesa de nogal, el teléfono, la cartulina y la ficha de madera «Datos inventados · Invented data» (con la forma del palo del proyecto); `pages/_timeline.js` da los cambios por tiempo (`data-at`, `data-cue`).
- **`lib.mjs`**: el bucle sin costura (los últimos 1 s se funden con el inicio), la codificación dentro del presupuesto (sube el CRF hasta que cabe), el póster, la procedencia incrustada con `impeccable embed-prompt` y `check()`, que valida todo lo de la tabla de arriba.

## Procedencia por proyecto

| id | Tipo | Origen exacto |
|---|---|---|
| `banhcafe` | sintético | `pages/banhcafe.html`: flujo abstracto IBM i (AS/400) → .NET Minimal API → Vue. Sin nombre, marca, pantallas ni datos del banco; el registro «0001 / Registro demo» es inventado. |
| `mixedgames` | real | Grabación de https://mixed-games-hn.vercel.app el 2026-12-29, con el rediseño morado: portada, catálogo filtrado por 6 jugadores y tutoriales. |
| `aura-espanola` | real | Grabación de https://aura-espanola.vercel.app el 2026-12-05: portada, categorías y más vendidos. |
| `ortonova` | real en modo demo | El repo `dental-clinic-admin` copiado sin ningún `.env` y compilado: arranca en su modo demo con los datos ficticios sembrados en `src/lib/api.js`. Se sirve desde memoria con intercepción de peticiones y toda otra conexión se bloquea. Vistas: Procedimientos, Inventario y Caja. Va marcado como sintético porque los datos lo son. |
| `videos` | real | Recortes sin audio de `videos/exports/juegos/cabo-tutorial.mp4` (desde 4 s), `sushi-go-tutorial.mp4` (desde 62 s) y `deep-sea-adventure-tutorial.mp4` (desde 42 s). |
| `merge-balls` | real | Dos recortes sin audio de `videos/exports/merge-balls.mp4` (semilla 7): desde 52 s (mitad de la partida) y desde 89,8 s (se forma Catán). |
| `life-os` | sintético | `pages/life-os.html`, paleta de la PWA; eventos, correos y ofertas inventados. |
| `job-hunter` | sintético | `pages/job-hunter.html`, paleta de `web/src/styles.css`; las 8 fuentes y las etapas son las reales, las ofertas y empresas (Acme, Globex, Initech, Umbrella) son inventadas. |
| `jobmail` | sintético | `pages/jobmail.html`, paleta del diagrama; las líneas siguen los `print` reales de `scripts/sync` y `scripts/classify`, con la dirección de ejemplo del README y correos inventados. |
| `agent-os` | sintético | `pages/agent-os.html`, paleta y estructura de `public/index.html`; proyecto `demo-app` y sesiones inventadas. |
| `nutriplan` | sintético | `pages/nutriplan.html`, tokens de `src/styles/tokens.css`; comidas del día demo ficticio de `src/constants/demo.ts`, cliente y chat inventados. |
| `meal-plater` | sintético | `pages/meal-plater.html`, reproducción de la cocina en la paleta clay con valores por porción de `src/data/ingredients.ts`. |
| `dotfiles` | real (recreado) | `pages/dotfiles.html`: terminal con la paleta Midnight Glass y el formato de `starship/starship.toml`, y líneas citadas de `bin/help.md`. El usuario y la carpeta del prompt son genéricos. |

## Qué se revisó contra las listas `sensitive` de los dossiers

- **Tiendas**: el número de WhatsApp de cada tienda solo está en el `href` de los enlaces, nunca en texto visible, y un video no muestra URLs. No se graba el panel admin, ni `/pedido` o `/factura`, ni el checkout. En Aura Española el recorrido termina antes de las reseñas de clientes (nombres reales) y el aviso de cookies se oculta sin aceptarlo ni rechazarlo.
- **Ortonova**: la foto de pagos de la clínica (`*.jpeg`) y cualquier `.env` se excluyen de la copia; la vista Doctores (teléfonos de ejemplo) no aparece. El panel muestra su propio aviso «Modo demo».
- **Agent OS**: no se usan `docs/agentos-board.png` ni las capturas `f4-*` (títulos de sesiones y carpetas reales, y emoji rotos); todo es inventado.
- **Meal Plater**: las capturas de `docs/qa` son de la versión anterior y sus íconos salen como cajas vacías, así que se reprodujo la cocina en lugar de animarlas.
- **Videos y Merge Balls**: recortes cortos de los exports terminados (el arte de terceros aparece dentro del juego, como en el video original), sin audio y sin la voz.
- **Privados** (life-os, job-hunter, jobmail, agent-os, nutriplan): ningún dato real, token, ref de Supabase, tailnet, ruta personal ni dirección de correo real.

## Procedencia incrustada

`deliver()` llama a `impeccable embed-prompt <id>.webp --prompt "origin: <source>"` para cada póster. Comprobación:

```bash
"$HOME/.claude/plugins/cache/impeccable/impeccable/4.9.2/skills/impeccable/scripts/impeccable" embed-prompt --scan public/previews
```
