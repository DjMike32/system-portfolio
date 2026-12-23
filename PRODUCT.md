# Product

<!-- impeccable:product-schema 1 -->

> Escrito sin entrevista: el dueño delegó las decisiones ("si tienes duda en algo, lo dejo a tu criterio"). Lo marcado **[inferido]** sale del CV, de `job-hunter/data/profile.json` y del código de los proyectos; confírmalo o corrígelo.

## Platform

web

## Users

- **Principal [inferido]:** reclutadores técnicos, hiring managers y tech leads que evalúan a Michael para puestos remotos de full stack, DevOps o .NET (su perfil de búsqueda apunta a remoto, seniority mid). Llegan desde LinkedIn, una postulación o el enlace del CV, casi siempre en escritorio durante el filtrado y a veces en el móvil. Deciden en menos de un minuto si abren un proyecto, descargan el CV o escriben.
- **Secundario [inferido]:** pequeños negocios de Honduras que podrían encargarle una tienda o un panel (MixedGames y Aura Española son tiendas reales en producción).

## Product Purpose

Portafolio y CV personal de Michael Chang. Demuestra que construye sistemas completos que funcionan, de punta a punta: desde microservicios bancarios sobre AS/400 y DB2 hasta tiendas en producción, apps móviles y automatización con IA. Convierte esa prueba en un contacto o una entrevista.

Éxito: un reclutador entiende rol, nivel, stack y disponibilidad en segundos, explora al menos un proyecto y descarga el CV o le escribe.

## Positioning

De día, ingeniero de un banco que conecta un core de décadas (AS/400, RPG, IBM DB2) con servicios modernos (.NET Minimal APIs, Vue, React). Por su cuenta, construye y opera un ecosistema propio de sistemas que se hablan entre sí: dos tiendas en producción con sus back-offices, un sistema operativo personal, agentes que cazan ofertas de empleo y clasifican correo, una consola de agentes y un pipeline de video, conectados con Supabase, Vercel, Gemini, Gmail, Telegram y ntfy. Pocos candidatos pueden mostrar a la vez el core legado y el borde nativo de IA, hechos y operados por una sola persona.

## Operating Context

- El visitante filtra muchos candidatos: el portafolio compite con pestañas del ATS y LinkedIn.
- El CV también existe en PDF (ES y EN) y el sitio debe coincidir con él.
- Michael vive en Tegucigalpa, Honduras (UTC−6). Idiomas: español nativo, inglés B2, francés A2.
- Se despliega en Vercel (proyecto `michaelchang`) desde GitHub `DjMike32/system-portfolio`.

## Capabilities and Constraints

- Bilingüe ES/EN **[inferido]**: el CV existe en ambos idiomas y la búsqueda es remota e internacional.
- Debe funcionar sin WebGL, con movimiento reducido y en teléfonos de gama media: la capa inmersiva es progresiva, y el contenido siempre se puede leer e indexar.
- Los datos deben coincidir con el CV y con el código de cada proyecto: sin métricas, clientes ni testimonios inventados.
- Los proyectos privados (life-os, jobmail, job-hunter, agent-os) manejan datos personales: se muestra su arquitectura y demos sintéticas etiquetadas, nunca datos reales.
- Enlaces públicos: solo repos verificados como públicos y solo URLs de producción (los previews de Vercel están protegidos con SSO).
- El teléfono personal del CV no se publica en el sitio.

## Brand Commitments

- Nombre: Michael Chang (completo: Michael David Chang Oseguera). Usuario: DjMike32.
- Contacto público: mdchang21@gmail.com, LinkedIn `chang-michael-hn`, GitHub `DjMike32` (como en el CV).
- Los niveles de conocimiento se expresan con palabras, nunca con porcentajes ni barras (decisión heredada de la v2).

## Evidence on Hand

- CV en markdown y PDF (ES/EN): `CV_Michael_Chang_2026_ES.md`, `CV_Michael_Chang_2026_EN.md`, `public/CV_Michael_Chang_2026.pdf`.
- Fotos: `fototitulo.jpeg`, `fototitulo2.jpeg`, `cv_build/foto-michael.jpg`.
- `cv_build/registro.jpg` (registro del título): no se publica sin consentimiento.
- Dossiers de proyectos verificados contra el código: `docs/v3/research/*.json`.
- Sitios en producción: https://mixed-games-hn.vercel.app y https://aura-espanola.vercel.app.
- No hay testimonios, logos de clientes ni métricas de uso: no se fabrican.

## Product Principles

1. Pruebas, no promesas: cada afirmación lleva a algo que funciona, a código o a un dato verificable.
2. Contratable en segundos: rol, stack, ubicación y zona horaria, disponibilidad y CV nunca están a más de un vistazo, por grande que sea el espectáculo.
3. Sistemas, no fragmentos: se muestra cómo se conectan las piezas.
4. El espectáculo es progresivo: enriquece el contenido, nunca lo bloquea.

## Accessibility & Inclusion

WCAG 2.2 AA en contenido y controles. `prefers-reduced-motion` ofrece una experiencia completa sin animación. Todo se puede navegar con teclado. Ninguna información depende solo del movimiento o de WebGL.
