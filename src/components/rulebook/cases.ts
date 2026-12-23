import { techIcon, techKey } from '../icons/tech'
import {
  SKILL_GROUPS,
  SKILL_LEVELS,
  type Content,
  type Education,
  type L10n,
  type Language,
  type Locale,
  type Project,
  type Role,
  type Skill,
  type SkillGroup,
  type SkillLevel,
} from '../../content/types'
import { GROUP_LABEL } from './labels'

/**
 * El CV como reglamento: casos 1.0–6.0 con subcasos numerados y referencias
 * cruzadas entre ellos. Función pura de `content`: el reglamento del sitio y
 * cv.html leen la misma numeración.
 */

export type CaseKey = 'profile' | 'experience' | 'projects' | 'skills' | 'education' | 'languages'
export const CASE_ORDER: readonly CaseKey[] = ['profile', 'experience', 'projects', 'skills', 'education', 'languages']

export type ProfileTopic = 'summary' | 'competencies'
export interface SkillShelf {
  group: SkillGroup
  levels: { level: SkillLevel; skills: Skill[] }[]
}

export interface SubCase<T> {
  num: string // '3.2'
  anchor: string // 'case-3-2'
  label: L10n // nombre corto para el índice y las referencias
  item: T
  refs: string[] // números de otros subcasos
}

export interface Case<K extends CaseKey, T> {
  key: K
  num: string // '3.0'
  anchor: string
  title: L10n
  subs: SubCase<T>[]
}

export interface Rulebook {
  profile: Case<'profile', ProfileTopic>
  experience: Case<'experience', Role>
  projects: Case<'projects', Project>
  skills: Case<'skills', SkillShelf>
  education: Case<'education', Education>
  languages: Case<'languages', Language>
}

export type AnyCase = Rulebook[CaseKey]
export type AnySub = AnyCase['subs'][number]

export const CASE_TITLE: Record<CaseKey, L10n> = {
  profile: { es: 'Perfil', en: 'Profile' },
  experience: { es: 'Experiencia', en: 'Experience' },
  projects: { es: 'Proyectos seleccionados', en: 'Selected projects' },
  skills: { es: 'Habilidades', en: 'Skills' },
  education: { es: 'Educación', en: 'Education' },
  languages: { es: 'Idiomas', en: 'Languages' },
}

const PROFILE_LABEL: Record<ProfileTopic, L10n> = {
  summary: { es: 'Resumen', en: 'Summary' },
  competencies: { es: 'Competencias', en: 'Core competencies' },
}

export const anchorFor = (num: string) => `case-${num.replace('.', '-')}`

/**
 * ¿El stack menciona esta habilidad? Compara la clave normalizada de la
 * etiqueta y de cada parte separada por «/», y la marca: «Vue» y «Vue 3»
 * comparten logo, «React Native» cae en «React / React Native».
 */
export function usesSkill(stack: readonly string[], skill: Skill): boolean {
  const parts = [skill.label, ...skill.label.split('/')].map((p) => p.trim()).filter(Boolean)
  return stack.some((s) =>
    parts.some((p) => {
      if (techKey(p) === techKey(s)) return true
      const icon = techIcon(p)
      return icon !== undefined && icon === techIcon(s)
    }),
  )
}

function numbered<K extends CaseKey, T>(
  index: number,
  key: K,
  items: { item: T; label: L10n }[],
): Case<K, T> {
  const num = `${index + 1}.0`
  return {
    key,
    num,
    anchor: anchorFor(num),
    title: CASE_TITLE[key],
    subs: items.map(({ item, label }, i) => {
      const sub = `${index + 1}.${i + 1}`
      return { num: sub, anchor: anchorFor(sub), label, item, refs: [] }
    }),
  }
}

const same = (s: string): L10n => ({ es: s, en: s })

export function buildRulebook(content: Content): Rulebook {
  const featured = content.projects.filter((p) => p.kind === 'project' && p.featured)
  const shelves: SkillShelf[] = SKILL_GROUPS.map((group) => ({
    group,
    levels: SKILL_LEVELS.map((level) => ({
      level,
      skills: content.skills.filter((s) => s.group === group && s.level === level),
    })).filter((l) => l.skills.length > 0),
  })).filter((shelf) => shelf.levels.length > 0)

  const rb: Rulebook = {
    profile: numbered(0, 'profile', (['summary', 'competencies'] as const).map((t) => ({ item: t, label: PROFILE_LABEL[t] }))),
    experience: numbered(1, 'experience', content.roles.map((r) => ({ item: r, label: same(r.org) }))),
    projects: numbered(2, 'projects', featured.map((p) => ({ item: p, label: same(p.name) }))),
    skills: numbered(3, 'skills', shelves.map((s) => ({ item: s, label: GROUP_LABEL[s.group] }))),
    education: numbered(4, 'education', content.education.map((e) => ({ item: e, label: e.degree }))),
    languages: numbered(5, 'languages', content.profile.languages.map((l) => ({ item: l, label: l.name }))),
  }

  const shelfSkills = (shelf: SkillShelf) => shelf.levels.flatMap((l) => l.skills)
  const shelvesFor = (stack: readonly string[]) =>
    rb.skills.subs.filter((s) => shelfSkills(s.item).some((skill) => usesSkill(stack, skill))).map((s) => s.num)

  const summary = rb.profile.subs.find((s) => s.item === 'summary')
  if (summary) summary.refs = [...rb.experience.subs, ...rb.education.subs].map((s) => s.num)
  for (const sub of rb.experience.subs) sub.refs = shelvesFor(sub.item.stack)
  for (const sub of rb.projects.subs) sub.refs = shelvesFor(sub.item.stack)
  for (const sub of rb.skills.subs) {
    const skills = shelfSkills(sub.item)
    sub.refs = rb.projects.subs.filter((p) => skills.some((skill) => usesSkill(p.item.stack, skill))).map((p) => p.num)
  }
  return rb
}

export function caseList(rb: Rulebook): AnyCase[] {
  return CASE_ORDER.map((k) => rb[k])
}

/** Todos los subcasos por número, para resolver referencias. */
export function subIndex(rb: Rulebook): Map<string, AnySub> {
  return new Map(caseList(rb).flatMap((c) => (c.subs as AnySub[]).map((s) => [s.num, s] as const)))
}

/** «dic 2024 – actualidad» / «Dec 2024 – Present». */
export function rolePeriod(role: Pick<Role, 'start' | 'end'>, locale: Locale): string {
  const fmt = new Intl.DateTimeFormat(locale === 'es' ? 'es-HN' : 'en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })
  const month = (ym: string) => fmt.format(new Date(`${ym}-01T12:00:00Z`)).replace('.', '')
  const end = role.end ? month(role.end) : locale === 'es' ? 'actualidad' : 'Present'
  return `${month(role.start)} – ${end}`
}
