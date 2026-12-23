import { useEffect, useMemo } from 'react'
import { content } from '../content/content'
import { LOCALES, SUITS, type Locale } from '../content/types'
import { ui } from '../content/ui'
import { useI18n } from '../lib/i18n'
import { buildRulebook, rolePeriod, type AnyCase } from '../components/rulebook/cases'
import { Glyph } from '../components/rulebook/glyphs'
import { COMPETENCIES, LEVEL_LABEL, RB, STATUS_LABEL } from '../components/rulebook/labels'
import { SuitIcon, SUIT_META } from '../components/icons/suits'
import { Tile } from '../components/ui/Tile'
import '../components/rulebook/pips.css'
import './cv.css'

// Los PDF se imprimen en papel: el enlace tiene que leerse como texto.
const bare = (url: string) => url.replace(/^(https?:\/\/|mailto:)/, '').replace(/\/$/, '')

// Viñetas por proyecto en papel: el CV cabe en dos páginas A4.
const BUILT_PER_PROJECT = 3

function CaseHeading({ c }: { c: AnyCase }) {
  const { t } = useI18n()
  return (
    <h2 id={`cv-${c.anchor}`} className="cv-case__title">
      <span className="data cv-num">{c.num}</span> {t(c.title)}
    </h2>
  )
}

/** CV imprimible: mismo reglamento que el sitio, en orden de lectura para un ATS. */
export function CvPage() {
  const { t, tl, locale, setLocale } = useI18n()
  const rb = useMemo(() => buildRulebook(content), [])
  const { profile } = content
  const github = profile.socials.find((s) => s.id === 'github')
  const linkedin = profile.socials.find((s) => s.id === 'linkedin')

  useEffect(() => {
    document.title = t(RB.cvTitle)
    const url = new URL(window.location.href)
    url.searchParams.set('lang', locale)
    window.history.replaceState(null, '', url)
  }, [locale, t])

  const pick = (l: Locale) => () => setLocale(l)

  return (
    <>
      <nav className="cv-controls" aria-label={t(RB.controls)}>
        <Tile href="/" face="walnut" icon={<Glyph name="back" />}>
          {t(RB.back)}
        </Tile>
        <div className="cv-controls__group" role="group" aria-label={t(ui.language)}>
          {LOCALES.map((l) => (
            <Tile key={l} face={l === locale ? 'core' : 'stock'} aria-pressed={l === locale} lang={l} onClick={pick(l)}>
              {l.toUpperCase()}
            </Tile>
          ))}
        </div>
        <Tile face="commerce" icon={<Glyph name="print" />} onClick={() => window.print()}>
          {t(RB.print)}
        </Tile>
      </nav>

      <main className="cv-sheet">
        <header className="cv-head">
          <h1 className="cv-head__name">{profile.fullName}</h1>
          <p className="cv-head__role">{t(profile.role)}</p>
          <ul className="cv-head__contact">
            <li>
              {t(profile.location)} · <span className="data">{profile.timezone}</span>
            </li>
            <li>
              <a href={`mailto:${profile.email}`}>{profile.email}</a>
            </li>
            {github ? (
              <li>
                <a href={github.url}>{bare(github.url)}</a>
              </li>
            ) : null}
            {linkedin ? (
              <li>
                <a href={linkedin.url}>{bare(linkedin.url)}</a>
              </li>
            ) : null}
          </ul>
          <p className="cv-head__availability">
            <span className="cv-suits" aria-hidden>
              {SUITS.map((s) => (
                <SuitIcon key={s} suit={s} size={10} />
              ))}
            </span>
            {t(profile.availability)}
          </p>
        </header>

        <section className="cv-case" aria-labelledby={`cv-${rb.profile.anchor}`}>
          <CaseHeading c={rb.profile} />
          <p>{t(profile.bio)}</p>
          <p className="cv-inline">
            <strong>{t(rb.profile.subs[1]?.label ?? RB.seeAlso)}:</strong> {tl(COMPETENCIES).join(' · ')}
          </p>
        </section>

        <section className="cv-case" aria-labelledby={`cv-${rb.experience.anchor}`}>
          <CaseHeading c={rb.experience} />
          {rb.experience.subs.map(({ num, item: r }) => (
            <article key={num} className="cv-entry">
              <h3 className="cv-entry__title">
                <span className="data cv-num">{num}</span> {t(r.role)} · {r.org}
              </h3>
              <p className="cv-entry__meta">
                {t(r.location)} · <span className="data">{rolePeriod(r, locale)}</span>
              </p>
              <ul className="pip-list" data-suit="core">
                {tl(r.highlights).map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
              <p className="cv-inline">
                <strong>{t(RB.stack)}:</strong> {r.stack.join(', ')}
              </p>
            </article>
          ))}
        </section>

        {rb.projects.subs.length > 0 ? (
          <section className="cv-case" aria-labelledby={`cv-${rb.projects.anchor}`}>
            <CaseHeading c={rb.projects} />
            {rb.projects.subs.map(({ num, item: p }) => (
              <article key={num} className="cv-entry">
                <h3 className="cv-entry__title">
                  <span className="data cv-num">{num}</span> {p.name}
                </h3>
                <p className="cv-entry__meta">
                  <SuitIcon suit={p.suit} size={10} /> {t(SUIT_META[p.suit].label)} · <span className="data">{p.period}</span> ·{' '}
                  {t(STATUS_LABEL[p.status])}
                </p>
                <p>{t(p.pitch)}</p>
                <ul className="pip-list" data-suit={p.suit}>
                  {tl(p.built)
                    .slice(0, BUILT_PER_PROJECT)
                    .map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                </ul>
                <p className="cv-inline">
                  <strong>{t(RB.stack)}:</strong> {p.stack.join(', ')}
                </p>
                {p.links.live || p.links.repo ? (
                  <p className="cv-inline">
                    {p.links.live ? (
                      <>
                        <strong>{t(RB.live)}:</strong> <a href={p.links.live}>{bare(p.links.live)}</a>
                      </>
                    ) : null}
                    {p.links.live && p.links.repo ? ' · ' : null}
                    {p.links.repo ? (
                      <>
                        <strong>{t(RB.repo)}:</strong> <a href={p.links.repo}>{bare(p.links.repo)}</a>
                      </>
                    ) : null}
                  </p>
                ) : null}
              </article>
            ))}
          </section>
        ) : null}

        <section className="cv-case" aria-labelledby={`cv-${rb.skills.anchor}`}>
          <CaseHeading c={rb.skills} />
          <dl className="cv-skills">
            {rb.skills.subs.map(({ num, label, item }) => (
              <div key={num} className="cv-skills__row">
                <dt>{t(label)}</dt>
                <dd>
                  {item.levels.map((l, i) => (
                    <span key={l.level}>
                      {i > 0 ? ' · ' : null}
                      <em>{t(LEVEL_LABEL[l.level])}:</em> {l.skills.map((s) => s.label).join(', ')}
                    </span>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="cv-case" aria-labelledby={`cv-${rb.education.anchor}`}>
          <CaseHeading c={rb.education} />
          {rb.education.subs.map(({ num, item: e }) => (
            <article key={num} className="cv-entry">
              <h3 className="cv-entry__title">
                <span className="data cv-num">{num}</span> {t(e.degree)}
              </h3>
              <p className="cv-entry__meta">
                {e.org} · <span className="data">{e.period}</span>
              </p>
              {e.honors ? <p>{t(e.honors)}</p> : null}
            </article>
          ))}
        </section>

        <section className="cv-case" aria-labelledby={`cv-${rb.languages.anchor}`}>
          <CaseHeading c={rb.languages} />
          <ul className="cv-langs">
            {rb.languages.subs.map(({ num, item }) => (
              <li key={num}>
                <strong>{t(item.name)}</strong> · {t(item.level)}
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  )
}
