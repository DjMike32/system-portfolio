import { useEffect, useId, useState, type MouseEvent } from 'react'
import { content } from '../../content/content'
import type { L10n, Locale } from '../../content/types'
import { ui } from '../../content/ui'
import { useEnv } from '../../lib/env'
import { useI18n } from '../../lib/i18n'
import { scrollToId, useLenis } from '../../lib/scroll'
import { SECTION_IDS, useStage, type SectionId } from '../../lib/stage'
import { Tile } from '../ui/Tile'
import { Meeple } from './Meeple'
import './Chrome.css'

const T = {
  home: { es: 'Michael Chang: volver al inicio', en: 'Michael Chang: back to the start' },
  index: { es: 'Índice', en: 'Index' },
  loading: { es: 'Preparando la mesa', en: 'Setting up the table' },
} satisfies Record<string, L10n>

const LANGS: { id: Locale; label: string; name: string }[] = [
  { id: 'es', label: 'ES', name: 'Español' },
  { id: 'en', label: 'EN', name: 'English' },
]

/** Navega a un ancla con Lenis (o scroll nativo) sin saltos bruscos. */
function useGoTo() {
  const lenis = useLenis()
  return (id: SectionId) => (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault()
    scrollToId(id, lenis)
    history.replaceState(null, '', id === 'hero' ? window.location.pathname + window.location.search : `#${id}`)
  }
}

function LanguageTiles() {
  const { t, locale, setLocale } = useI18n()
  return (
    <div className="chrome-lang" role="group" aria-label={t(ui.language)}>
      {LANGS.map((l) => (
        <Tile
          key={l.id}
          face={locale === l.id ? 'walnut' : 'stock'}
          aria-pressed={locale === l.id}
          aria-label={l.name}
          lang={l.id}
          onClick={() => setLocale(l.id)}
        >
          {l.label}
        </Tile>
      ))}
    </div>
  )
}

function SectionLinks({ current, onPick }: { current: SectionId; onPick?: () => void }) {
  const { t } = useI18n()
  const goTo = useGoTo()
  return (
    <ul role="list">
      {SECTION_IDS.map((id) => (
        <li key={id}>
          <a
            href={`#${id}`}
            aria-current={current === id ? 'location' : undefined}
            onClick={(e) => {
              goTo(id)(e)
              onPick?.()
            }}
          >
            <svg className="chrome-pip" viewBox="0 0 10 10" width="10" height="10" aria-hidden>
              <rect x="1" y="1" width="8" height="8" rx="1" />
            </svg>
            <span>{t(ui.sections[id])}</span>
          </a>
        </li>
      ))}
    </ul>
  )
}

/** Índice móvil: una ficha abajo que despliega un panel no modal. */
function MobileIndex({ current }: { current: SectionId }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const toggleId = useId()

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      document.getElementById(toggleId)?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, toggleId])

  return (
    <div className="chrome-mobile">
      <nav id={panelId} className="chrome-mobile__panel linen" aria-label={t(T.index)} hidden={!open}>
        <SectionLinks current={current} onPick={() => setOpen(false)} />
      </nav>
      <Tile
        id={toggleId}
        face="walnut"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
      >
        {t(T.index)}
      </Tile>
    </div>
  )
}

/**
 * Track de puntuación: el marcador de madera salta de casilla en casilla
 * según `loadProgress`. Una casilla por carta del tableau.
 */
export function ScoreTrack({ progress, done }: { progress: number; done: boolean }) {
  const { t } = useI18n()
  const squares = content.projects.length
  const step = done ? squares - 1 : Math.min(squares - 1, Math.round(Math.max(0, progress) * (squares - 1)))
  return (
    <div
      className={`chrome-track${done ? ' is-done' : ''}`}
      role="progressbar"
      aria-label={t(T.loading)}
      aria-valuemin={1}
      aria-valuemax={squares}
      aria-valuenow={step + 1}
      style={{ '--count': squares } as React.CSSProperties}
    >
      <ol className="chrome-track__strip" aria-hidden style={{ '--step': step } as React.CSSProperties}>
        {Array.from({ length: squares }, (_, i) => (
          <li key={i} className={i <= step ? 'is-scored' : undefined}>
            <span className="data">{i + 1}</span>
          </li>
        ))}
        <Meeple className="chrome-track__marker" size={22} />
      </ol>
      <p className="chrome-track__caption">{t(T.loading)}</p>
    </div>
  )
}

function Loader() {
  const ready = useStage((s) => s.ready)
  const progress = useStage((s) => s.loadProgress)
  const [gone, setGone] = useState(false)
  useEffect(() => {
    // Si la escena nunca avisa (contexto perdido, chunk caído), el track no se queda pegado.
    const id = window.setTimeout(() => setGone(true), ready ? 900 : 20000)
    return () => window.clearTimeout(id)
  }, [ready])
  return gone ? null : <ScoreTrack progress={progress} done={ready} />
}

export default function Chrome() {
  const { t } = useI18n()
  const { tier } = useEnv()
  const current = useStage((s) => s.section)
  const goTo = useGoTo()

  return (
    <div className="chrome">
      <Tile href="#hero" className="chrome-mono" aria-label={t(T.home)} onClick={goTo('hero')}>
        <span aria-hidden>MC</span>
      </Tile>
      <LanguageTiles />
      <nav className="chrome-tabs" aria-label={t(T.index)}>
        <SectionLinks current={current} />
      </nav>
      <MobileIndex current={current} />
      {tier !== 'off' && <Loader />}
    </div>
  )
}
