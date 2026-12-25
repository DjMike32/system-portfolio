---
version: 1
slug: "index-html"
primary_target: "index.html"
related_targets: ["src/App.tsx","cv.html"]
---

Scope: portfolio home (index.html → src/App.tsx) plus the printable CV page (cv.html). Visitor mode: Experience (the work leads from the first viewport), with hire-ability within seconds.

Audience and job: technical recruiters, hiring managers and tech leads screening Michael for remote full-stack / DevOps / .NET roles; they decide in under a minute whether to open a project, download the CV or write. Action: Download CV (primary) or email. Proof: the real projects (two live stores, private agents shown with labeled synthetic demos), the bank role, verified facts from docs/v3/research/*.json. Constraints: progressive WebGL (works with no WebGL and with reduced motion), bilingual ES/EN, no invented claims, no personal phone, private data never shown.

Memorable moment: the cards punching out of a die-cut sheet and landing on the walnut table as a working engine, with wooden cubes flowing along transit-routed tracks between his real projects.

Unresolved decisions (owner to confirm): ES as default language; whether to publish his photo; deployment to Vercel.

## Revision 2026-12-25 (owner feedback: less cluttered, more fluid)

This overrides the contract below wherever they disagree:

- The 3D table lives only in the hero: it scrolls away with the page and stops rendering off screen. Phones, tablets and machines without a GPU get the poster instead. No depth of field, no scroll-driven camera.
- Native scroll. No pinned sequence, no card flips, no scroll or animation library.
- Projects: featured ones full width, the rest in a compact grid; the technical detail folds behind "Cómo está hecho". The bank role appears only under Experiencia.
- Plain section names (Proyectos, Experiencia, Habilidades, Contacto) in one solid top bar; nothing floats over the content.
- Removed: reading aid, cost/production/contents blocks, turn track, box contents, score-track loader, and the rulebook section (the full CV stays in cv.html and the PDFs).

## Direction contract

THESIS: His work is an engine, not a gallery. Every project is a card on a live tableau, wired to the services it consumes and produces, with data visibly flowing between them. It refuses the category default: a hero headline over a grid of equal project cards and skill chips.

OWN-WORLD: A modern engine-building board game on a dark oiled-walnut table under one warm pendant lamp. Linen-finish card stock, die-cut chipboard tiles whose grey core shows on every cut edge, dyed beech pieces (cubes, discs, meeples) in four suits that are colour and shape at once: carmine diamond (commerce), cobalt square (core and data), maize triangle (agents and AI), jade circle (mobile, media, games). Hepta Slab for box-title lettering, Atkinson Hyperlegible Next for rules text, Atkinson Hyperlegible Mono only for numbers, case references and code. The CV is the game's rulebook: bright white pages, case-numbered sections.

STORY: The visitor sees the whole system at once, understands that one person built and runs all of it, from the bank's AS/400 core to live stores and AI agents, picks up any card to see it working, and leaves with the CV or an email.

FIRST VIEWPORT: Desktop: the walnut table fills the screen under the lamp pool. The right two-thirds hold the live tableau seen from about 55° above: twelve cards in four suit columns, transit-routed resource tracks (45°/90° bends only) meeting at wooden service hubs, cubes flowing along them. The left third is a chipboard player board printed with "Michael Chang" in Hepta Slab around 5.5rem, the role line, "Tegucigalpa · UTC−6 · ES/EN/FR", an availability token, and two tiles: "Descargar CV" (primary, carmine) and "Escribirme". ES|EN tiles sit top right. Mobile: the board text first, then the tableau cropped to a three-card corridor.

FORM: Engine-builder tabletop, position 4 of 7 on my ordered list; seed:01e9d460161de275.

SIGNATURE INTERACTION: Punch-out. On load the cards punch out of a die-cut sheet (chipboard edges visible), drop into the tableau with one damped settle, the tracks draw along their routes, and the first cubes start to flow. Picking up a card (hover or focus) lifts it toward the lamp; opening it flips it to its back (rules text) while its art window plays the project's preview.

MOTION GRAMMAR: Weighted and tactile; pieces have mass. Lift 180ms expo-out, flip 520ms power3.inOut, drop and settle 600ms with one small overshoot, cubes at constant speed easing only at hubs, numbers change as physical events. No floating, no idle wobble, no parallax for its own sake. Reduced motion: final states and cross-fades only.

RAISES:
- From the midnight transit diagram (competitive): connections are routed like a transit diagram: 45° and 90° bends only, interchange hubs where one service feeds several projects, the selected corridor burns brightest while the rest stays legible.
- From the nixie laboratory counter (declined): every number lives in a fixed position and changes as a visible physical event, never a tween of floating digits.
- From the emission-line rail (declined): state is form, not only colour: live is face-up with a production cube on it, private is face-down with a sealed band, archived is tapped (rotated 90°).
- From the ekiben wrapper kiosk (declined): each card's back carries a numbered contents map that indexes its case study; what is missing (private repo, offline database) stays visible as an empty labelled slot.
- From the multiplane cel dawn (declined): interactive text lives on its own plane above the 3D scene, always crisp and never distorted; focus racks (depth of field) to the active card.
- From the Coptic exposed binding (declined): the rulebook shows its structure: a visible case index (spine) of every section with progress; sections open flat, nothing hides in accordions.

Not built, for the record: Impeccable's pick was Lempira banknote security printing (guilloche, intaglio, colour-shifting foil); the competitive challenger was the midnight transit diagram. Unattended run: the owner delegated every decision, so no decision page was served.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
