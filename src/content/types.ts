/* ════════════════════════════════════════════════════════════════
   Contrato de contenido (v3). Todo texto visible sale de aquí.
   Los builders programan contra estos tipos; content.ts los llena.
   ════════════════════════════════════════════════════════════════ */

export type Locale = 'es' | 'en'
export const LOCALES: readonly Locale[] = ['es', 'en'] as const

/** Texto traducido. Nunca se muestra un idioma mezclado con otro. */
export type L10n = Record<Locale, string>
export type L10nList = Record<Locale, string[]>

/**
 * Palos del juego = categorías de proyecto. Cada palo tiene color Y forma,
 * así la categoría no depende solo del color.
 * - commerce: tiendas y back-offices (carmín, rombo)
 * - core: core bancario, datos y paneles de gestión (cobalto, cuadrado)
 * - agents: agentes, automatización e IA (maíz, triángulo)
 * - craft: móvil, medios y juegos (jade, círculo)
 */
export type Suit = 'commerce' | 'core' | 'agents' | 'craft'
export const SUITS: readonly Suit[] = ['commerce', 'core', 'agents', 'craft'] as const

/**
 * Recursos que fluyen por el motor: lo que un proyecto consume o produce.
 * Corresponden a servicios reales (ver `services` en content.ts).
 */
export type ResourceId = 'data' | 'deploy' | 'ai' | 'mail' | 'signal' | 'media' | 'core'
export const RESOURCES: readonly ResourceId[] = ['data', 'deploy', 'ai', 'mail', 'signal', 'media', 'core'] as const

/**
 * Estado como forma, no solo como color:
 * - live: en producción, carta boca arriba con un cubo de producción encima
 * - active: en desarrollo activo, boca arriba
 * - private: privado o con datos personales, boca abajo con banda de sellado
 * - archived: pausado o sin base de datos, carta girada 90° («girada»)
 */
export type ProjectStatus = 'live' | 'active' | 'private' | 'archived'

/** Servicio externo real: un nodo de intercambio del motor. */
export interface Service {
  id: string // 'supabase', 'vercel', 'gemini', 'gmail', 'ntfy', 'telegram', ...
  name: string // nombre visible de la marca
  resource: ResourceId
}

/** Dato verificable. `source` dice de dónde sale (archivo, git log...). */
export interface Fact {
  label: L10n
  value: string // ya formateado, p. ej. '214', '2025–2026', '9 tablas'
  source?: string
}

/** Pieza del «contenido de la caja»: honesta también cuando falta. */
export interface ComponentSlot {
  label: L10n
  present: boolean
  note?: L10n // por qué falta (repo privado, base fuera de línea...)
}

export interface Preview {
  /** Video en bucle (webm VP9). Ausente si solo hay imagen. */
  webm?: string
  /** Respaldo H.264 para Safari. */
  mp4?: string
  /** Imagen fija 16:10: póster del video y textura de la carta 3D. */
  poster: string
  /** true si es una demostración con datos sintéticos (se etiqueta). */
  synthetic: boolean
  alt: L10n
}

export interface Project {
  id: string // slug estable: se usa en anclas (#p-<id>), 3D y previews
  name: string // no se traduce
  suit: Suit
  /** 'job' solo para la carta inicial (el trabajo en el banco). */
  kind: 'project' | 'job'
  period: string // '2025', '2025–2026'
  status: ProjectStatus
  featured: boolean
  /** Una línea: el «efecto» impreso en la cara de la carta. */
  pitch: L10n
  /** Para quién y qué problema resuelve (2–3 frases). */
  problem: L10n
  /** Qué construyó, verificado en el código (3–5 viñetas). */
  built: L10nList
  /** Lo más difícil de ingeniería (1–3 viñetas). */
  hard: L10nList
  /** Tecnologías: nombres que entiende `TechIcon` (src/components/icons/tech.tsx). */
  stack: string[]
  /** Coste: recursos que consume. */
  consumes: ResourceId[]
  /** Producción: recursos que genera. */
  produces: ResourceId[]
  /** Ids de `services` a los que se conecta (rutas del motor). */
  services: string[]
  facts: Fact[]
  components: ComponentSlot[]
  links: { live?: string; repo?: string }
  preview: Preview
}

export interface Role {
  id: string
  org: string
  role: L10n
  location: L10n
  start: string // 'YYYY-MM'
  end?: string // ausente = actualidad
  summary: L10n
  highlights: L10nList
  stack: string[]
}

export interface Education {
  id: string
  degree: L10n
  org: string
  period: string
  honors?: L10n
}

export type SkillLevel = 'primary' | 'solid' | 'practicing' | 'learning'
export const SKILL_LEVELS: readonly SkillLevel[] = ['primary', 'solid', 'practicing', 'learning'] as const

export type SkillGroup = 'languages' | 'frontend' | 'backend' | 'data' | 'devops' | 'practices'
export const SKILL_GROUPS: readonly SkillGroup[] = ['languages', 'frontend', 'backend', 'data', 'devops', 'practices'] as const

export interface Skill {
  id: string
  label: string // nombre visible; también clave de `TechIcon`
  level: SkillLevel
  group: SkillGroup
}

export interface Language {
  name: L10n
  level: L10n
}

export interface Social {
  id: 'github' | 'linkedin' | 'mail'
  label: string
  url: string
}

export interface Profile {
  name: string
  fullName: string
  handle: string
  role: L10n
  /** La tesis en una línea, bajo el nombre. */
  tagline: L10n
  bio: L10n
  availability: L10n
  location: L10n
  timezone: string // 'UTC−6'
  email: string
  socials: Social[]
  /** PDF del CV por idioma (rutas públicas). */
  cv: Record<Locale, string>
  languages: Language[]
}

export interface Content {
  profile: Profile
  roles: Role[]
  education: Education[]
  skills: Skill[]
  services: Service[]
  /** Orden = orden de lectura en «El motor». La carta 'job' va primero. */
  projects: Project[]
}
