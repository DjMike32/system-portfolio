import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import Rulebook from '../src/sections/Rulebook'
import { CvPage } from '../src/cv/CvPage'
import { I18nProvider } from '../src/lib/i18n'

const PHONE = /\+\s?504|\b\d{4}[-\s]\d{4}\b|\b\d{8}\b/

describe('Reglamento renderizado', () => {
  it('cada referencia cruzada y cada pestaña del índice apunta a un caso que existe en la página', () => {
    render(
      <I18nProvider initial="es">
        <Rulebook />
      </I18nProvider>,
    )
    const section = document.getElementById('rulebook')!
    const links = [...section.querySelectorAll<HTMLAnchorElement>('a[href^="#case-"]')]
    expect(links.length).toBeGreaterThan(6)
    for (const a of links) expect(document.getElementById(a.hash.slice(1)), a.hash).not.toBeNull()
    expect(section.querySelectorAll('[aria-current="location"]')).toHaveLength(1)
    // todo abierto: ningún acordeón ni contenido colapsado
    expect(section.querySelector('details, [aria-expanded="false"], [hidden]')).toBeNull()
  })
})

describe('cv.html', () => {
  it('lee en orden de ATS: nombre, contacto y los seis casos, sin teléfono ni imágenes', () => {
    render(
      <I18nProvider initial="en">
        <CvPage />
      </I18nProvider>,
    )
    const sheet = document.querySelector('main')!
    expect(sheet.querySelector('h1')).not.toBeNull()
    expect([...sheet.querySelectorAll('h2')].map((h) => h.textContent)).toEqual([
      '1.0 Profile',
      '2.0 Experience',
      '3.0 Selected projects',
      '4.0 Skills',
      '5.0 Education',
      '6.0 Languages',
    ])
    expect(sheet.querySelector('a[href^="mailto:"]')).not.toBeNull()
    expect(sheet.querySelector('img')).toBeNull()
    expect(PHONE.test(sheet.textContent ?? '')).toBe(false)
    expect(screen.getByRole('button', { name: 'Print / Save as PDF' })).toBeInTheDocument()
  })
})
