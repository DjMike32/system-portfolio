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
  featured: false,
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
  content: { projects: [card('bank', 'core', 'job'), card('store', 'commerce')] } as Partial<Content>,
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
  it('apila una carta por proyecto, en orden, con su ancla', () => {
    render(
      <I18nProvider initial="es">
        <Engine />
      </I18nProvider>,
    )
    const section = document.getElementById('engine')!
    expect(section.querySelector('[data-mode]')).toHaveAttribute('data-mode', 'stacked')
    const ids = [...section.querySelectorAll('article')].map((a) => a.id)
    expect(ids).toEqual(['p-bank', 'p-store'])
    expect(screen.getByText('Carta inicial')).toBeInTheDocument()
    // la carta del banco es el puesto de hoy, no un proyecto «en desarrollo»
    expect(within(document.getElementById('p-bank')!).getByText('Puesto actual')).toBeInTheDocument()
    expect(within(document.getElementById('p-store')!).queryByText('Puesto actual')).not.toBeInTheDocument()
  })

  it('traduce el título, la guía de lectura y los palos', () => {
    render(
      <I18nProvider initial="es">
        <Switch />
        <Engine />
      </I18nProvider>,
    )
    expect(screen.getByRole('heading', { level: 2, name: 'El motor' })).toBeInTheDocument()
    expect(screen.getByText('Agentes e IA')).toBeInTheDocument()
    fireEvent.click(screen.getByText('switch'))
    expect(screen.getByRole('heading', { level: 2, name: 'The engine' })).toBeInTheDocument()
    expect(screen.getByText('Agents & AI')).toBeInTheDocument()
    expect(screen.getByText('Effect store')).toBeInTheDocument()
  })
})
