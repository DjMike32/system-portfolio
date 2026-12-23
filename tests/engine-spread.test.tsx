import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { ProjectSpread } from '../src/components/project/ProjectSpread'
import type { Project } from '../src/content/types'
import { I18nProvider, useI18n } from '../src/lib/i18n'
import { stage } from '../src/lib/stage'

const base: Project = {
  id: 'demo',
  name: 'Demo Card',
  suit: 'agents',
  kind: 'project',
  period: '2025–2026',
  status: 'private',
  featured: true,
  pitch: { es: 'Clasifica el correo entrante', en: 'Sorts incoming mail' },
  problem: { es: 'Problema en español', en: 'Problem in English' },
  built: { es: ['Hice el clasificador'], en: ['Built the classifier'] },
  hard: { es: ['Lo difícil fue el ruido'], en: ['Noise was the hard part'] },
  stack: ['TypeScript', 'Supabase'],
  consumes: ['mail', 'ai'],
  produces: ['signal'],
  services: ['gmail'],
  facts: [{ label: { es: 'Tablas', en: 'Tables' }, value: '9' }],
  components: [
    { label: { es: 'Base de datos', en: 'Database' }, present: true },
    {
      label: { es: 'Repositorio público', en: 'Public repository' },
      present: false,
      note: { es: 'Repositorio privado', en: 'Private repository' },
    },
  ],
  links: {},
  preview: {
    webm: '/previews/demo.webm',
    mp4: '/previews/demo.mp4',
    poster: '/previews/demo.webp',
    synthetic: true,
    alt: { es: 'Bandeja de prueba', en: 'Test inbox' },
  },
}

function Switch() {
  const { setLocale } = useI18n()
  return (
    <button type="button" onClick={() => setLocale('en')}>
      switch
    </button>
  )
}

function renderSpread(project: Project = base) {
  return render(
    <I18nProvider initial="es">
      <Switch />
      <ProjectSpread project={project} />
    </I18nProvider>,
  )
}

beforeEach(() => stage.reset())

describe('ProjectSpread', () => {
  it('cambia todo el texto de la carta al pasar de ES a EN', () => {
    renderSpread()
    expect(screen.getByRole('heading', { level: 3, name: 'Demo Card' })).toBeInTheDocument()
    expect(screen.getByText('Clasifica el correo entrante')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Construí' })).toBeInTheDocument()
    expect(screen.getByText('Tablas')).toBeInTheDocument()

    fireEvent.click(screen.getByText('switch'))

    expect(screen.getByText('Sorts incoming mail')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'What I built' })).toBeInTheDocument()
    expect(screen.getByText('Built the classifier')).toBeInTheDocument()
    expect(screen.getByText('Tables')).toBeInTheDocument()
    expect(screen.queryByText('Clasifica el correo entrante')).not.toBeInTheDocument()
    expect(screen.queryByText('Construí')).not.toBeInTheDocument()
  })

  it('muestra la etiqueta sintética solo si el preview es sintético', () => {
    const { unmount } = renderSpread()
    expect(screen.getByText('Demostración con datos sintéticos')).toBeInTheDocument()
    unmount()
    renderSpread({ ...base, preview: { ...base.preview, synthetic: false } })
    expect(screen.queryByText('Demostración con datos sintéticos')).not.toBeInTheDocument()
  })

  it('deja un hueco numerado y rotulado para cada pieza que falta', () => {
    renderSpread()
    const map = screen.getByRole('heading', { name: 'Contenido de la carta' }).parentElement!
    const slots = within(map).getAllByRole('listitem')
    expect(slots).toHaveLength(2)
    expect(slots[0]).toHaveAttribute('data-present', 'true')
    expect(slots[0]).not.toHaveTextContent('No incluido')
    expect(slots[1]).toHaveAttribute('data-present', 'false')
    expect(slots[1]).toHaveTextContent('2')
    expect(slots[1]).toHaveTextContent('Repositorio público')
    expect(slots[1]).toHaveTextContent('No incluido · Repositorio privado')
  })

  it('enlaza el código solo cuando hay repo, y en vivo solo cuando hay sitio', () => {
    const { unmount } = renderSpread()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    unmount()

    renderSpread({ ...base, links: { live: 'https://demo.example', repo: 'https://github.com/DjMike32/demo' } })
    const live = screen.getByRole('link', { name: /Ver en vivo/ })
    const repo = screen.getByRole('link', { name: /Código/ })
    expect(live).toHaveAttribute('href', 'https://demo.example')
    expect(live).toHaveAttribute('rel', 'noopener noreferrer')
    expect(repo).toHaveAttribute('href', 'https://github.com/DjMike32/demo')
  })

  it('enlaza en vivo sin inventar un repo', () => {
    renderSpread({ ...base, links: { live: 'https://demo.example' } })
    expect(screen.getAllByRole('link')).toHaveLength(1)
    expect(screen.queryByRole('link', { name: /Código/ })).not.toBeInTheDocument()
  })

  it('escribe hoveredProject al tomar la carta y lo suelta al salir', () => {
    renderSpread()
    const card = document.getElementById('p-demo')!
    fireEvent.pointerEnter(card)
    expect(stage.get().hoveredProject).toBe('demo')
    fireEvent.pointerLeave(card)
    expect(stage.get().hoveredProject).toBeNull()
  })

  it('si falla el póster queda una cara con nombre, nunca una imagen rota', () => {
    renderSpread()
    act(() => {
      fireEvent.error(screen.getByRole('img', { name: 'Bandeja de prueba' }))
    })
    const face = screen.getByRole('img', { name: 'Bandeja de prueba' })
    expect(face.tagName).toBe('DIV')
    expect(face).toHaveTextContent('Demo Card')
  })

  it('el video arranca mudo, en bucle, sin precarga y con póster', () => {
    renderSpread()
    const video = document.querySelector('video')!
    expect(video.muted).toBe(true)
    expect(video).toHaveAttribute('loop')
    expect(video).toHaveAttribute('preload', 'none')
    expect(video).toHaveAttribute('poster', '/previews/demo.webp')
    expect([...video.querySelectorAll('source')].map((s) => s.type)).toEqual(['video/webm', 'video/mp4'])
  })
})
