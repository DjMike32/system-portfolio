import { ArrowDown, Download } from 'lucide-react'
import { useRef, useState } from 'react'
import { Meeple } from '../components/chrome/Meeple'
import { useSectionTrigger } from '../components/chrome/useSectionTrigger'
import { ResourceIcon } from '../components/icons/resources'
import { SuitIcon } from '../components/icons/suits'
import { Tile } from '../components/ui/Tile'
import { Token } from '../components/ui/Token'
import { content } from '../content/content'
import { SUITS, type L10n } from '../content/types'
import { ui } from '../content/ui'
import { useEnv } from '../lib/env'
import { useI18n } from '../lib/i18n'
import { scrollToId, useLenis } from '../lib/scroll'
import '../components/chrome/Hero.css'

const T = {
  seeEngine: { es: 'Ver cómo encajan los proyectos', en: 'See how the projects fit together' },
  poster: {
    es: 'La mesa con las cartas de los proyectos en cuatro columnas por palo, unidas por vías de recursos.',
    en: 'The table with the project cards in four suit columns, joined by resource tracks.',
  },
} satisfies Record<string, L10n>

/** Código de idioma a partir del nombre en inglés (ES/EN/FR). */
const LANG_CODE: Record<string, string> = { Spanish: 'ES', English: 'EN', French: 'FR' }

export default function Hero() {
  const ref = useRef<HTMLElement>(null)
  const { t, locale } = useI18n()
  const { tier } = useEnv()
  const lenis = useLenis()
  const [posterOk, setPosterOk] = useState(true)
  const { profile } = content
  useSectionTrigger(ref, 'hero')

  const city = t(profile.location).split(',')[0]

  return (
    <section id="hero" ref={ref} aria-labelledby="hero-title" className="hero">
      <div className="hero__board linen">
        {SUITS.map((s) => (
          <SuitIcon key={s} suit={s} size={12} className={`hero__corner hero__corner--${s}`} />
        ))}
        <h1 id="hero-title" className="hero__name">
          {profile.name}
        </h1>
        <p className="hero__role">{t(profile.role)}</p>
        <p className="hero__tagline">{t(profile.tagline)}</p>
        <p className="hero__where">
          {city} · {profile.timezone} ·{' '}
          {profile.languages.map((l, i) => (
            <span key={l.name.en}>
              {i > 0 && '/'}
              <abbr title={`${t(l.name)}: ${t(l.level)}`}>{LANG_CODE[l.name.en] ?? l.name.en.slice(0, 2).toUpperCase()}</abbr>
            </span>
          ))}
        </p>
        <Token className="hero__availability" icon={<Meeple size={14} />}>
          {t(profile.availability)}
        </Token>
        <div className="hero__actions">
          <Tile
            face="commerce"
            size="lg"
            href={profile.cv[locale]}
            download
            type="application/pdf"
            hrefLang={locale}
            icon={<Download size={18} strokeWidth={1.75} aria-hidden />}
          >
            {t(ui.downloadCv)}
          </Tile>
          <Tile size="lg" href={`mailto:${profile.email}`} icon={<ResourceIcon id="mail" size={18} />}>
            {t(ui.writeMe)}
          </Tile>
        </div>
        <a
          className="hero__next"
          href="#engine"
          onClick={(e) => {
            e.preventDefault()
            scrollToId('engine', lenis)
          }}
        >
          {t(T.seeEngine)}
          <ArrowDown size={16} strokeWidth={1.75} aria-hidden />
        </a>
      </div>

      {/* Hueco de la mesa: la escena 3D se ve detrás; sin WebGL, el póster del tableau */}
      <div className="hero__table">
        {tier === 'off' && posterOk && (
          <img
            src="/previews/tableau-poster.webp"
            alt={t(T.poster)}
            width={1600}
            height={1000}
            decoding="async"
            onError={() => setPosterOk(false)}
          />
        )}
      </div>
    </section>
  )
}
