import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const fixture = vi.hoisted(() => {
  const l = (es: string, en: string) => ({ es, en })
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
  }
})

vi.mock('../src/content/content', () => ({ content: fixture }))

import Chrome from '../src/components/chrome/Chrome'
import { I18nProvider } from '../src/lib/i18n'
import Contact from '../src/sections/Contact'
import Hero from '../src/sections/Hero'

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

  it('«Índice» abre las secciones; Escape o elegir una lo cierra', () => {
    render(
      <I18nProvider initial="es">
        <Chrome />
      </I18nProvider>,
    )
    const toggle = screen.getByRole('button', { name: 'Índice' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(toggle).toHaveFocus()

    fireEvent.click(toggle)
    fireEvent.click(screen.getByRole('link', { name: 'Proyectos' }))
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })
})

describe('contacto', () => {
  beforeEach(() => {
    vi.useRealTimers()
  })

  it('da los dos PDF y el CV en la web, en el idioma activo', () => {
    render(
      <I18nProvider initial="es">
        <Contact />
      </I18nProvider>,
    )
    const href = (name: RegExp) => screen.getByRole('link', { name }).getAttribute('href')
    expect(href(/CV en español/)).toBe('/cv/es.pdf')
    expect(href(/CV en inglés/)).toBe('/cv/en.pdf')
    expect(href(/CV completo/)).toBe('/cv.html?lang=es')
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
