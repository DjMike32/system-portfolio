import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { content } from '../src/content/content'
import { LOCALES, RESOURCES, SKILL_GROUPS, SKILL_LEVELS, SUITS, type L10n } from '../src/content/types'

/** Recorre el contenido y devuelve cada L10n encontrado con su ruta. */
function collectL10n(value: unknown, path = 'content', out: [string, L10n][] = []): [string, L10n][] {
  if (Array.isArray(value)) value.forEach((v, i) => collectL10n(v, `${path}[${i}]`, out))
  else if (value && typeof value === 'object') {
    const keys = Object.keys(value)
    if (keys.length === 2 && keys.includes('es') && keys.includes('en')) out.push([path, value as L10n])
    else for (const [k, v] of Object.entries(value)) collectL10n(v, `${path}.${k}`, out)
  }
  return out
}

describe('contenido', () => {
  it('todo texto traducido existe en ambos idiomas y no está vacío', () => {
    for (const [path, text] of collectL10n(content)) {
      for (const locale of LOCALES) {
        const v = text[locale]
        const ok = Array.isArray(v) ? v.every((s) => typeof s === 'string' && s.trim()) : typeof v === 'string' && v.trim().length > 0
        expect(ok, `${path}.${locale}`).toBe(true)
      }
    }
  })

  it('las listas traducidas tienen el mismo largo en ES y EN', () => {
    for (const p of content.projects) {
      expect(p.built.es.length, `${p.id}.built`).toBe(p.built.en.length)
      expect(p.hard.es.length, `${p.id}.hard`).toBe(p.hard.en.length)
    }
    for (const r of content.roles) expect(r.highlights.es.length, r.id).toBe(r.highlights.en.length)
  })

  it('ids de proyecto únicos, con palo, recursos y servicios válidos', () => {
    const ids = content.projects.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
    const services = new Set(content.services.map((s) => s.id))
    for (const p of content.projects) {
      expect(SUITS).toContain(p.suit)
      for (const r of [...p.consumes, ...p.produces]) expect(RESOURCES, `${p.id}: ${r}`).toContain(r)
      for (const s of p.services) expect(services.has(s), `${p.id}: servicio ${s}`).toBe(true)
    }
  })

  it('exactamente una carta inicial (el trabajo) y va primero', () => {
    expect(content.projects.filter((p) => p.kind === 'job')).toHaveLength(1)
    expect(content.projects[0].kind).toBe('job')
  })

  it('niveles y grupos de skills válidos, sin porcentajes', () => {
    for (const s of content.skills) {
      expect(SKILL_LEVELS).toContain(s.level)
      expect(SKILL_GROUPS).toContain(s.group)
      expect(s.label).not.toMatch(/%/)
    }
  })

  it('no publica el teléfono personal', () => {
    expect(JSON.stringify(content)).not.toMatch(/\+?504[\s-]?\d{4}/)
  })

  it('las 13 cartas en orden de lectura, con el banco primero', () => {
    expect(content.projects.map((p) => p.id)).toEqual([
      'banhcafe', 'mixedgames', 'aura-espanola', 'life-os', 'job-hunter', 'jobmail', 'agent-os',
      'videos', 'meal-plater', 'ortonova', 'nutriplan', 'merge-balls', 'dotfiles',
    ])
  })

  it('exactamente 5 proyectos destacados y ninguno es el trabajo', () => {
    const featured = content.projects.filter((p) => p.featured)
    expect(featured).toHaveLength(5)
    expect(featured.every((p) => p.kind === 'project')).toBe(true)
  })

  it('cada carta respeta los tamaños del texto de reglas', () => {
    for (const p of content.projects) {
      for (const locale of LOCALES) {
        expect(p.pitch[locale].length, `${p.id}.pitch.${locale}`).toBeLessThanOrEqual(110)
        expect(p.built[locale].length, `${p.id}.built`).toBeGreaterThanOrEqual(3)
        expect(p.built[locale].length, `${p.id}.built`).toBeLessThanOrEqual(5)
        expect(p.hard[locale].length, `${p.id}.hard`).toBeGreaterThanOrEqual(1)
        expect(p.hard[locale].length, `${p.id}.hard`).toBeLessThanOrEqual(3)
      }
      expect(p.stack.length, `${p.id}.stack`).toBeGreaterThanOrEqual(3)
      expect(p.stack.length, `${p.id}.stack`).toBeLessThanOrEqual(7)
      expect(p.facts.length, `${p.id}.facts`).toBeGreaterThanOrEqual(2)
      expect(p.facts.length, `${p.id}.facts`).toBeLessThanOrEqual(4)
      expect(p.facts.every((f) => f.source), `${p.id}.facts sin fuente`).toBe(true)
      expect(p.components.length, `${p.id}.components`).toBeGreaterThanOrEqual(4)
      expect(p.components.length, `${p.id}.components`).toBeLessThanOrEqual(6)
      for (const c of p.components) if (!c.present) expect(c.note, `${p.id}: falta sin motivo`).toBeDefined()
    }
  })

  it('los enlaces coinciden con el contenido de la caja y el estado', () => {
    const has = (p: (typeof content.projects)[number], es: string) => p.components.find((c) => c.label.es === es)?.present ?? false
    for (const p of content.projects) {
      // Ningún repo verificado como público (gh repo view): sin enlace a código.
      expect(p.links.repo, `${p.id}.repo`).toBeUndefined()
      expect(has(p, 'Repositorio público'), `${p.id}: repo`).toBe(Boolean(p.links.repo))
      expect(has(p, 'Sitio en producción'), `${p.id}: live`).toBe(Boolean(p.links.live))
      expect(p.status === 'live', `${p.id}: estado live`).toBe(Boolean(p.links.live))
      if (p.links.live) expect(p.links.live).toMatch(/^https:\/\/[a-z0-9-]+\.vercel\.app$/)
    }
  })

  it('lo privado y el banco se muestran solo con demos sintéticas', () => {
    for (const p of content.projects) {
      if (p.status === 'private' || p.kind === 'job') expect(p.preview.synthetic, `${p.id}.preview`).toBe(true)
      expect(p.preview.poster).toBe(`/previews/${p.id}.webp`)
    }
  })

  it('cada servicio del motor lo usa al menos un proyecto', () => {
    const used = new Set(content.projects.flatMap((p) => p.services))
    for (const s of content.services) expect(used.has(s.id), s.id).toBe(true)
  })

  it('respeta las listas sensibles de los dossiers', () => {
    const text = JSON.stringify(content)
    expect(text).not.toMatch(/wa\.me|\.supabase\.co|supabase\.com\/dashboard|admin\.vercel|-admin\./i)
    expect(text).not.toMatch(/pago en l[ií]nea|online payment|calificaci[oó]n|rating|reseña|cobertura de env[ií]o|shipping coverage|nationwide/i)
    expect(text).not.toMatch(/service_role_key|eyJ[a-zA-Z0-9]{20}/)
  })

  it('los archivos públicos referenciados existen', () => {
    const pub = (p: string) => resolve(__dirname, '../public', p.replace(/^\//, ''))
    for (const locale of LOCALES) expect(existsSync(pub(content.profile.cv[locale])), content.profile.cv[locale]).toBe(true)
  })
})
