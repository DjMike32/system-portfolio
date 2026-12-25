import { useEffect, useRef, useState } from 'react'
import type { L10n, Locale } from '../../content/types'
import { SECTION_IDS, ui, type SectionId } from '../../content/ui'
import { useI18n } from '../../lib/i18n'
import { Tile } from '../ui/Tile'
import './Chrome.css'

const T = {
  home: { es: 'Michael Chang: volver al inicio', en: 'Michael Chang: back to the start' },
  index: { es: 'Índice', en: 'Index' },
} satisfies Record<string, L10n>

const LANGS: { id: Locale; label: string; name: string }[] = [
  { id: 'es', label: 'ES', name: 'Español' },
  { id: 'en', label: 'EN', name: 'English' },
]

/** La sección que cruza el centro de la pantalla. */
function useCurrentSection(): SectionId {
  const [current, setCurrent] = useState<SectionId>('hero')
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setCurrent(e.target.id as SectionId)
      },
      { rootMargin: '-50% 0px -50% 0px' },
    )
    for (const id of SECTION_IDS) {
      const el = document.getElementById(id)
      if (el) io.observe(el)
    }
    return () => io.disconnect()
  }, [])
  return current
}

/** Barra fija: monograma, secciones e idioma. En pantallas angostas las secciones van tras «Índice». */
export default function Chrome() {
  const { t, locale, setLocale } = useI18n()
  const current = useCurrentSection()
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      toggle.current?.querySelector('button')?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <header className="bar">
      <a href="#hero" className="bar__mono" aria-label={t(T.home)}>
        MC
      </a>
      <nav id="bar-nav" className="bar__nav" aria-label={t(T.index)} data-open={open || undefined}>
        <ul role="list">
          {SECTION_IDS.slice(1).map((id) => (
            <li key={id}>
              <a href={`#${id}`} aria-current={current === id ? 'location' : undefined} onClick={() => setOpen(false)}>
                {t(ui.sections[id])}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="bar__lang" role="group" aria-label={t(ui.language)}>
        {LANGS.map((l) => (
          <button
            key={l.id}
            type="button"
            aria-pressed={locale === l.id}
            aria-label={l.name}
            lang={l.id}
            onClick={() => setLocale(l.id)}
          >
            {l.label}
          </button>
        ))}
      </div>
      <span ref={toggle} className="bar__toggle">
        <Tile face="walnut" aria-expanded={open} aria-controls="bar-nav" onClick={() => setOpen((o) => !o)}>
          {t(T.index)}
        </Tile>
      </span>
    </header>
  )
}
