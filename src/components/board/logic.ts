import type { Project, Skill } from '../../content/types'
import { techIcon, techKey } from '../icons/tech'

/** Primer día de cada mes desde `start` ('YYYY-MM') hasta `end` o `now`, ambos incluidos. */
export function turnMonths(start: string, end?: string, now: Date = new Date()): Date[] {
  const [sy, sm] = start.split('-').map(Number)
  const [ey, em] = end ? end.split('-').map(Number) : [now.getFullYear(), now.getMonth() + 1]
  const count = Math.max(1, (ey - sy) * 12 + (em - sm) + 1)
  return Array.from({ length: count }, (_, i) => new Date(sy, sm - 1 + i, 1))
}

/** Claves con las que una etiqueta puede aparecer en un stack: «RPG (IBM i)» → rpg, ibmi; «Vue 3» → vue3, vue. */
function keys(label: string): string[] {
  const parts = [label, ...label.split(/[/()]/)].map((p) => p.trim()).filter(Boolean)
  return parts.flatMap((p) => [techKey(p), techKey(p.replace(/\s+\d+$/, ''))]).filter(Boolean)
}

/** ¿Esta entrada del stack es la habilidad? Misma clave normalizada o la misma marca (Vue / Vue 3). */
export function stackHas(stack: readonly string[], label: string): boolean {
  const mine = keys(label)
  const icon = techIcon(label)
  return stack.some((s) => keys(s).some((k) => mine.includes(k)) || (icon !== undefined && techIcon(s) === icon))
}

/** Cartas cuyo stack usa la habilidad, en orden de lectura del motor. */
export function usedIn(skill: Pick<Skill, 'label'>, projects: readonly Project[]): Project[] {
  return projects.filter((p) => stackHas(p.stack, skill.label))
}
