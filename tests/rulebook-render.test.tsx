import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CvPage } from '../src/cv/CvPage'
import { I18nProvider } from '../src/lib/i18n'

const PHONE = /\+\s?504|\b\d{4}[-\s]\d{4}\b|\b\d{8}\b/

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
