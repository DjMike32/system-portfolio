import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Content, Project, Skill } from '../src/content/types'
import { stackHas, usedIn } from '../src/components/board/logic'

const card = (id: string, stack: string[], kind: Project['kind'] = 'project'): Project => ({
  id,
  name: `Card ${id}`,
  suit: 'core',
  kind,
  period: '2025',
  status: 'live',
  featured: false,
  pitch: { es: 'e', en: 'e' },
  problem: { es: 'p', en: 'p' },
  built: { es: [], en: [] },
  hard: { es: [], en: [] },
  stack,
  consumes: [],
  produces: [],
  services: [],
  facts: [],
  components: [],
  links: {},
  preview: { poster: '', synthetic: false, alt: { es: 'a', en: 'a' } },
})

const skill = (id: string, label: string): Skill => ({ id, label, level: 'primary', group: 'languages' })

const projects = [
  card('bank', ['.NET', 'RPG', 'Vue'], 'job'),
  card('store', ['Vue 3', 'Supabase', 'JavaScript']),
  card('app', ['React Native', 'TypeScript']),
]

describe('used-in mapping', () => {
  const ids = (label: string) => usedIn({ label }, projects).map((p) => p.id)

  it('matches on the normalized key', () => {
    expect(ids('TypeScript')).toEqual(['app'])
    expect(ids('Supabase')).toEqual(['store'])
  })

  it('matches each part of a combined label and drops versions', () => {
    expect(ids('React / React Native')).toEqual(['app'])
    expect(ids('Vue 3')).toEqual(['bank', 'store'])
    expect(ids('RPG (IBM i)')).toEqual(['bank'])
  })

  it('matches the same brand mark (.NET family)', () => {
    expect(ids('.NET Minimal APIs')).toEqual(['bank'])
  })

  it('does not confuse prefixes', () => {
    expect(ids('Java')).toEqual([])
    expect(stackHas(['JavaScript'], 'Java')).toBe(false)
    expect(ids('Kubernetes')).toEqual([])
  })
})

vi.mock('../src/content/content', () => ({
  content: {
    projects,
    roles: [{ id: 'r', org: 'Bank', stack: ['C#', '.NET'] }],
    skills: [skill('ts', 'TypeScript'), skill('cs', 'C#'), skill('k8s', 'Kubernetes')],
  } as unknown as Partial<Content>,
}))

const { default: Market } = await import('../src/sections/Market')
const { I18nProvider } = await import('../src/lib/i18n')
const { stage } = await import('../src/lib/stage')

// render en jsdom con la máquina cargada: más margen que los 5 s por defecto
describe('Market', { timeout: 20_000 }, () => {
  beforeEach(() => stage.reset())
  const setup = () =>
    render(
      <I18nProvider initial="es">
        <Market />
      </I18nProvider>,
    )

  it('lays the market out by level and group, words only', () => {
    setup()
    expect(screen.getByRole('rowheader', { name: 'Principal' })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Lenguajes' })).toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(/%/)
  })

  it('focus writes highlightedTech and lists the cards that use the skill', () => {
    setup()
    fireEvent.focus(screen.getByRole('button', { name: 'TypeScript' }))
    expect(stage.get().highlightedTech).toBe('TypeScript')
    const readout = document.getElementById('market-readout')!
    expect(within(readout).getByText('Se usa en:')).toBeInTheDocument()
    expect(within(readout).getByRole('link', { name: 'Card app' })).toHaveAttribute('href', '#p-app')
  })

  it('falls back to the role stack, then to nothing', () => {
    setup()
    const readout = document.getElementById('market-readout')!
    fireEvent.pointerEnter(screen.getByRole('button', { name: 'C#' }))
    expect(within(readout).getByRole('link', { name: 'Se usa en el trabajo' })).toHaveAttribute('href', '#board')

    fireEvent.click(screen.getByRole('button', { name: 'Kubernetes' }))
    expect(stage.get().highlightedTech).toBe('Kubernetes')
    expect(within(readout).queryByRole('link')).toBeNull()
  })

  it('leaving the market clears the highlight', () => {
    const { container } = setup()
    fireEvent.focus(screen.getByRole('button', { name: 'TypeScript' }))
    fireEvent.pointerLeave(container.querySelector('#market')!)
    expect(stage.get().highlightedTech).toBeNull()
  })
})
