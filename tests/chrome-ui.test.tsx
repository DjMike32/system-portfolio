import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// Contenido de prueba con cuentas conocidas: así se ve que la caja cuenta, no copia números.
const fixture = vi.hoisted(() => {
  const l = (es: string, en: string) => ({ es, en })
  const project = (id: string, suit: string, status: string) => ({ id, name: id, suit, status })
  return {
    profile: {
      name: 'Michael Chang',
      role: l('Ingeniero de software', 'Software engineer'),
      tagline: l('Construyo sistemas', 'I build systems'),
      availability: l('Abierto a oportunidades remotas', 'Open to remote roles'),
      location: l('Tegucigalpa, Honduras', 'Tegucigalpa, Honduras'),
      timezone: 'UTC−6',
      email: 'test@example.com',
      socials: [
        { id: 'github', label: 'GitHub', url: 'https://github.com/x' },
        { id: 'linkedin', label: 'LinkedIn', url: 'https://linkedin.com/in/x' },
      ],
      cv: { es: '/cv/es.pdf', en: '/cv/en.pdf' },
      languages: [
        { name: l('Español', 'Spanish'), level: l('Nativo', 'Native') },
        { name: l('Inglés', 'English'), level: l('B2', 'B2') },
        { name: l('Francés', 'French'), level: l('A2', 'A2') },
      ],
    },
    services: [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
    projects: [
      project('p1', 'core', 'live'),
      project('p2', 'commerce', 'live'),
      project('p3', 'commerce', 'private'),
      project('p4', 'agents', 'archived'),
      project('p5', 'core', 'active'),
    ],
  }
})

vi.mock('../src/content/content', () => ({ content: fixture }))

// jsdom no tiene WebGL (tier off); el cargador se prueba forzando el nivel.
const env = vi.hoisted(() => ({ tier: 'off' as 'off' | 'high' }))
vi.mock('../src/lib/env', () => ({
  useEnv: () => ({ tier: env.tier, webgl: env.tier !== 'off', reducedMotion: false, coarsePointer: false }),
}))

import Chrome, { ScoreTrack } from '../src/components/chrome/Chrome'
import { boxContents } from '../src/components/chrome/box'
import { I18nProvider } from '../src/lib/i18n'
import { stage } from '../src/lib/stage'
import Contact from '../src/sections/Contact'
import Hero from '../src/sections/Hero'

describe('boxContents', () => {
  it('cuenta cartas, producción, servicios y palos desde el contenido', () => {
    expect(boxContents(fixture as never)).toEqual({ cards: 5, live: 2, services: 3, suits: 3 })
  })
})

describe('track de puntuación', () => {
  const at = (progress: number, done = false) => {
    const { unmount } = render(
      <I18nProvider initial="es">
        <ScoreTrack progress={progress} done={done} />
      </I18nProvider>,
    )
    const now = screen.getByRole('progressbar').getAttribute('aria-valuenow')
    unmount()
    return now
  }

  it('avanza por casillas enteras (una por carta) según loadProgress', () => {
    expect(at(0)).toBe('1')
    expect(at(0.5)).toBe('3')
    expect(at(0.6)).toBe('3')
    expect(at(1.4)).toBe('5')
    expect(at(0.1, true)).toBe('5')
  })

  it('se retira al quedar lista la escena, o solo si la escena nunca avisa', () => {
    vi.useFakeTimers()
    env.tier = 'high'
    try {
      const view = () =>
        render(
          <I18nProvider initial="es">
            <Chrome />
          </I18nProvider>,
        )
      const first = view()
      expect(screen.getByRole('progressbar')).toBeInTheDocument()
      act(() => stage.set({ ready: true }))
      act(() => {
        vi.advanceTimersByTime(1000)
      })
      expect(screen.queryByRole('progressbar')).toBeNull()
      first.unmount()

      act(() => stage.reset())
      view()
      act(() => {
        vi.advanceTimersByTime(19000)
      })
      expect(screen.getByRole('progressbar')).toBeInTheDocument()
      act(() => {
        vi.advanceTimersByTime(1500)
      })
      expect(screen.queryByRole('progressbar')).toBeNull()
    } finally {
      env.tier = 'off'
      stage.reset()
      vi.useRealTimers()
    }
  })

  it('no aparece sin WebGL (tier off)', () => {
    render(
      <I18nProvider initial="es">
        <Chrome />
      </I18nProvider>,
    )
    expect(screen.queryByRole('progressbar')).toBeNull()
  })
})

describe('idioma', () => {
  it('las fichas ES|EN cambian html[lang], aria-pressed y el texto', () => {
    render(
      <I18nProvider initial="es">
        <Chrome />
        <Hero />
      </I18nProvider>,
    )
    expect(document.documentElement.lang).toBe('es')
    expect(screen.getByRole('link', { name: /Descargar CV/ })).toHaveAttribute('href', '/cv/es.pdf')

    const en = screen.getByRole('button', { name: 'English' })
    expect(en).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(en)

    expect(document.documentElement.lang).toBe('en')
    expect(en).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Español' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.queryByText('Descargar CV')).toBeNull()
    expect(screen.getByRole('link', { name: /Download CV/ })).toHaveAttribute('href', '/cv/en.pdf')
    expect(screen.getByText('Open to remote roles')).toBeInTheDocument()
  })

  it('el índice marca la sección actual con aria-current', () => {
    render(
      <I18nProvider initial="es">
        <Chrome />
      </I18nProvider>,
    )
    const current = screen.getAllByRole('link', { current: 'location' })
    expect(current.length).toBeGreaterThan(0)
    current.forEach((a) => expect(a).toHaveAttribute('href', '#hero'))
  })
})

describe('contacto', () => {
  beforeEach(() => {
    vi.useRealTimers()
  })

  it('muestra las cuentas de la caja calculadas', () => {
    render(
      <I18nProvider initial="es">
        <Contact />
      </I18nProvider>,
    )
    const box = within(screen.getByRole('heading', { name: 'Contenido de la caja' }).parentElement!)
    expect(box.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      '5cartas',
      '2proyectos en producción',
      '3servicios conectados',
      '3palos',
    ])
    expect(screen.getByText('© 2026 Michael Chang')).toBeInTheDocument()
  })

  it('copiar el correo anuncia «Copiado» por aria-live y vuelve al reposo', async () => {
    vi.useFakeTimers()
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    render(
      <I18nProvider initial="es">
        <Contact />
      </I18nProvider>,
    )
    const button = screen.getByRole('button', { name: /Copiar correo/ })
    await act(async () => {
      fireEvent.click(button)
    })
    expect(writeText).toHaveBeenCalledWith('test@example.com')
    expect(button).toHaveTextContent('Copiado')
    const live = document.querySelector('[aria-live="polite"]')
    expect(live).toHaveTextContent('Correo copiado al portapapeles')

    act(() => {
      vi.advanceTimersByTime(2500)
    })
    expect(button).toHaveTextContent('Copiar correo')
  })

  it('si el portapapeles falla, lo dice y deja el correo seleccionado', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
    })
    render(
      <I18nProvider initial="en">
        <Contact />
      </I18nProvider>,
    )
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Copy email/ }))
    })
    expect(screen.getByText(/Could not copy/)).toBeInTheDocument()
    expect(window.getSelection()?.toString()).toBe('test@example.com')
  })
})
