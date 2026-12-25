import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { Content, Project } from '../src/content/types'

// content.ts lo escribe otro builder: la sección se prueba con una baraja propia
const card = (id: string, suit: Project['suit'], kind: Project['kind'] = 'project'): Project => ({
  id,
  name: `Card ${id}`,
  suit,
  kind,
  period: '2025',
  status: kind === 'job' ? 'active' : 'live',
  featured: id === 'store',
  pitch: { es: `Efecto ${id}`, en: `Effect ${id}` },
  problem: { es: 'p', en: 'p' },
  built: { es: ['b'], en: ['b'] },
  hard: { es: [], en: [] },
  stack: ['React'],
  consumes: ['data'],
  produces: ['deploy'],
  services: [],
  facts: [],
  components: [],
  links: {},
  preview: { poster: `/previews/${id}.webp`, synthetic: false, alt: { es: 'a', en: 'a' } },
})

vi.mock('../src/content/content', () => ({
  content: { projects: [card('bank', 'core', 'job'), card('tool', 'agents'), card('store', 'commerce')] } as Partial<Content>,
}))

const { default: Engine } = await import('../src/sections/Engine')
const { I18nProvider, useI18n } = await import('../src/lib/i18n')

function Switch() {
  const { setLocale } = useI18n()
  return (
    <button type="button" onClick={() => setLocale('en')}>
      switch
    </button>
  )
}

describe('Engine', () => {
  it('muestra primero los destacados, cada uno con su ancla, y deja el puesto para Experiencia', () => {
    render(
      <I18nProvider initial="es">
        <Engine />
      </I18nProvider>,
    )
    const ids = [...document.getElementById('engine')!.querySelectorAll('article')].map((a) => a.id)
    expect(ids).toEqual(['p-store', 'p-tool'])
    expect(within(document.getElementById('p-store')!).getByText('En producción')).toBeInTheDocument()
  })

  it('traduce el título, los subtítulos y las cartas', () => {
    render(
      <I18nProvider initial="es">
        <Switch />
        <Engine />
      </I18nProvider>,
    )
    expect(screen.getByRole('heading', { level: 2, name: 'Proyectos' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: 'Más proyectos' })).toBeInTheDocument()
    fireEvent.click(screen.getByText('switch'))
    expect(screen.getByRole('heading', { level: 2, name: 'Projects' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: 'More projects' })).toBeInTheDocument()
    expect(screen.getByText('Effect store')).toBeInTheDocument()
  })
})
