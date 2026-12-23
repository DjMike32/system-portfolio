import { describe, expect, it } from 'vitest'
import { anchorFor, buildRulebook, caseList, rolePeriod, subIndex, usesSkill } from '../src/components/rulebook/cases'
import type { Content, Project, Skill } from '../src/content/types'

// Fixture propia: content.ts lo edita otro builder en paralelo y aquí se prueba la numeración, no los textos.
const l = (s: string) => ({ es: s, en: s })
const ll = (...s: string[]) => ({ es: s, en: s })

function project(id: string, stack: string[], over: Partial<Project> = {}): Project {
  return {
    id,
    name: id.toUpperCase(),
    suit: 'commerce',
    kind: 'project',
    period: '2025',
    status: 'live',
    featured: true,
    pitch: l('pitch'),
    problem: l('problem'),
    built: ll('a', 'b'),
    hard: ll('h'),
    stack,
    consumes: [],
    produces: [],
    services: [],
    facts: [],
    components: [],
    links: {},
    preview: { poster: '/x.webp', synthetic: false, alt: l('alt') },
    ...over,
  }
}

const skill = (id: string, label: string, group: Skill['group'], level: Skill['level']): Skill => ({ id, label, group, level })

const fixture: Content = {
  profile: {
    name: 'M',
    fullName: 'M C',
    handle: 'm',
    role: l('role'),
    tagline: l('tag'),
    bio: l('bio'),
    availability: l('av'),
    location: l('loc'),
    timezone: 'UTC−6',
    email: 'm@example.com',
    socials: [],
    cv: { es: '/es.pdf', en: '/en.pdf' },
    languages: [
      { name: l('Español'), level: l('Nativo') },
      { name: l('Inglés'), level: l('B2') },
    ],
  },
  roles: [
    { id: 'bank', org: 'BANK', role: l('Dev'), location: l('loc'), start: '2024-12', summary: l('s'), highlights: ll('x'), stack: ['.NET', 'Docker'] },
  ],
  education: [{ id: 'unah', degree: l('Ing.'), org: 'UNAH', period: '2019 – 2025' }],
  skills: [
    skill('ts', 'TypeScript', 'languages', 'primary'),
    skill('cs', 'C#', 'languages', 'solid'),
    skill('react', 'React / React Native', 'frontend', 'primary'),
    skill('vue', 'Vue 3', 'frontend', 'solid'),
    skill('dotnet', '.NET Minimal APIs', 'backend', 'primary'),
    skill('docker', 'Docker', 'devops', 'solid'),
  ],
  services: [],
  projects: [
    project('job', ['.NET'], { kind: 'job' }),
    project('store', ['Vue', 'TypeScript']),
    project('hidden', ['Go'], { featured: false }),
    project('app', ['React Native', 'Expo']),
  ],
}

describe('buildRulebook: numeración', () => {
  const rb = buildRulebook(fixture)
  const cases = caseList(rb)

  it('numera los seis casos 1.0–6.0 en orden de lectura', () => {
    expect(cases.map((c) => [c.num, c.key])).toEqual([
      ['1.0', 'profile'],
      ['2.0', 'experience'],
      ['3.0', 'projects'],
      ['4.0', 'skills'],
      ['5.0', 'education'],
      ['6.0', 'languages'],
    ])
  })

  it('numera los subcasos desde .1 dentro de cada caso, con anclas únicas', () => {
    for (const c of cases) {
      const major = c.num.split('.')[0]
      c.subs.forEach((s, i) => {
        expect(s.num).toBe(`${major}.${i + 1}`)
        expect(s.anchor).toBe(anchorFor(s.num))
      })
    }
    const anchors = cases.flatMap((c) => [c.anchor, ...c.subs.map((s) => s.anchor)])
    expect(new Set(anchors).size).toBe(anchors.length)
    expect(anchorFor('3.2')).toBe('case-3-2')
  })

  it('3.0 lleva solo proyectos destacados, sin la carta del trabajo', () => {
    expect(rb.projects.subs.map((s) => [s.num, s.item.id])).toEqual([
      ['3.1', 'store'],
      ['3.2', 'app'],
    ])
  })

  it('4.0 agrupa por grupo en el orden de SKILL_GROUPS y omite grupos vacíos', () => {
    expect(rb.skills.subs.map((s) => [s.num, s.item.group])).toEqual([
      ['4.1', 'languages'],
      ['4.2', 'frontend'],
      ['4.3', 'backend'],
      ['4.4', 'devops'],
    ])
    expect(rb.skills.subs[0].item.levels.map((x) => x.level)).toEqual(['primary', 'solid'])
  })

  it('sin destacados, 3.0 existe sin subcasos y nadie apunta a él', () => {
    const empty = buildRulebook({ ...fixture, projects: fixture.projects.map((p) => ({ ...p, featured: false })) })
    expect(empty.projects.num).toBe('3.0')
    expect(empty.projects.subs).toHaveLength(0)
    expect(caseList(empty).flatMap((c) => c.subs.flatMap((s) => s.refs)).some((r) => r.startsWith('3.'))).toBe(false)
  })
})

describe('buildRulebook: referencias cruzadas', () => {
  const rb = buildRulebook(fixture)
  const index = subIndex(rb)
  const all = caseList(rb).flatMap((c) => c.subs)

  it('toda referencia apunta a un subcaso que existe y nunca a sí misma', () => {
    for (const s of all) {
      for (const r of s.refs) {
        expect(index.has(r), `${s.num} → ${r}`).toBe(true)
        expect(r).not.toBe(s.num)
      }
    }
  })

  it('1.1 Resumen remite a la experiencia y la educación', () => {
    expect(rb.profile.subs[0].refs).toEqual(['2.1', '5.1'])
  })

  it('cada proyecto remite a los grupos de habilidades de su stack', () => {
    expect(rb.projects.subs[0].refs).toEqual(['4.1', '4.2']) // TypeScript, Vue
    expect(rb.projects.subs[1].refs).toEqual(['4.2']) // React Native
  })

  it('la experiencia remite a sus habilidades (.NET → backend, Docker → devops)', () => {
    expect(rb.experience.subs[0].refs).toEqual(['4.3', '4.4'])
  })

  it('las referencias entre proyectos y habilidades son recíprocas', () => {
    for (const p of rb.projects.subs) for (const r of p.refs) expect(index.get(r)?.refs).toContain(p.num)
    for (const s of rb.skills.subs) for (const r of s.refs) expect(index.get(r)?.refs).toContain(s.num)
  })
})

describe('usesSkill y rolePeriod', () => {
  it('compara por marca y por partes separadas con «/»', () => {
    expect(usesSkill(['Vue'], skill('v', 'Vue 3', 'frontend', 'solid'))).toBe(true)
    expect(usesSkill(['React Native'], skill('r', 'React / React Native', 'frontend', 'primary'))).toBe(true)
    expect(usesSkill(['.NET'], skill('d', '.NET Minimal APIs', 'backend', 'primary'))).toBe(true)
    expect(usesSkill(['Go'], skill('ts', 'TypeScript', 'languages', 'primary'))).toBe(false)
  })

  it('escribe el periodo en el idioma activo', () => {
    expect(rolePeriod({ start: '2024-12' }, 'es')).toBe('dic 2024 – actualidad')
    expect(rolePeriod({ start: '2024-12' }, 'en')).toBe('Dec 2024 – Present')
    expect(rolePeriod({ start: '2023-01', end: '2024-06' }, 'en')).toBe('Jan 2023 – Jun 2024')
  })
})
