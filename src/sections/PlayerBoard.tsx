import { useRef } from 'react'
import { useSectionTrigger } from '../components/chrome/useSectionTrigger'
import { boardCopy as copy } from '../components/board/copy'
import { Laurel } from '../components/board/Laurel'
import { TurnTrack } from '../components/board/TurnTrack'
import { SuitIcon } from '../components/icons/suits'
import { TechIcon } from '../components/icons/tech'
import { Token } from '../components/ui/Token'
import { content } from '../content/content'
import { ui } from '../content/ui'
import { useI18n } from '../lib/i18n'
import '../components/board/board.css'

export default function PlayerBoard() {
  const ref = useRef<HTMLElement>(null)
  const { t, tl, locale } = useI18n()
  useSectionTrigger(ref, 'board')
  const role = content.roles[0]
  const edu = content.education[0]
  const month = new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric' })
  const fmt = (ym: string) => month.format(new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)) - 1, 1))

  return (
    <section id="board" ref={ref} aria-labelledby="board-title" className="board">
      <header className="board__head">
        <h2 id="board-title" className="board__title">
          {t(ui.sections.board)}
        </h2>
        <p className="board__lead">{t(copy.lead)}</p>
      </header>

      {role && (
        <article className="pboard linen" aria-labelledby="pboard-org">
          <div className="pboard__band">
            <SuitIcon suit="core" size={18} color="#fff" />
            <h3 id="pboard-org" className="pboard__org">
              {role.org}
            </h3>
          </div>
          <div className="pboard__face">
            <p className="pboard__role">{t(role.role)}</p>
            <p className="pboard__meta">
              <span>{t(role.location)}</span>
              <span className="pboard__period">
                {fmt(role.start)} – {role.end ? fmt(role.end) : t(copy.now)}
              </span>
            </p>
            <p className="pboard__summary">{t(role.summary)}</p>

            <TurnTrack start={role.start} end={role.end} />

            <h4 className="pboard__h">{t(copy.actions)}</h4>
            <ul className="rules" role="list">
              {tl(role.highlights).map((h) => (
                <li key={h} className="rules__box">
                  <SuitIcon suit="core" size={12} className="rules__pip" />
                  <p>{h}</p>
                </li>
              ))}
            </ul>

            <h4 className="pboard__h">{t(copy.stack)}</h4>
            <ul className="pboard__stack" role="list">
              {role.stack.map((s) => (
                <li key={s}>
                  <Token wood="core" icon={<TechIcon label={s} size={14} />}>
                    {s}
                  </Token>
                </li>
              ))}
            </ul>
          </div>
        </article>
      )}

      <div className="board__side">
        {edu && (
          <article className="feat linen" aria-labelledby="feat-degree">
            {edu.honors && (
              <div className="feat__wreath" role="img" aria-label={t(edu.honors)}>
                <Laurel className="feat__laurel" />
                <span className="feat__honor" aria-hidden>
                  Cum
                  <br />
                  Laude
                </span>
              </div>
            )}
            <h3 id="feat-degree" className="feat__degree">
              {t(edu.degree)}
            </h3>
            <p className="feat__org">{edu.org}</p>
            <p className="feat__period data">{edu.period}</p>
          </article>
        )}

        <div className="langs">
          <h3 className="langs__title">{t(copy.languages)}</h3>
          <ul className="langs__list" role="list">
            {content.profile.languages.map((l) => (
              <li key={l.name.en}>
                <Token>
                  <strong>{t(l.name)}</strong> · {t(l.level)}
                </Token>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
