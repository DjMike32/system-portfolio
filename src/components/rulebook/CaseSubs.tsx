import type { MouseEvent, ReactNode } from 'react'
import { useI18n } from '../../lib/i18n'
import { SuitIcon, SUIT_META } from '../icons/suits'
import { TechIcon } from '../icons/tech'
import { Tile } from '../ui/Tile'
import { Token } from '../ui/Token'
import type { AnyCase, AnySub } from './cases'
import { rolePeriod } from './cases'
import { Glyph } from './glyphs'
import { COMPETENCIES, LEVEL_LABEL, RB, STATUS_LABEL } from './labels'
import { content } from '../../content/content'

type Jump = (e: MouseEvent<HTMLAnchorElement>) => void

/** Subcaso: encabezado numerado, cuerpo y la línea de referencias cruzadas. */
function Sub({
  sub,
  title,
  meta,
  subs,
  onJump,
  children,
}: {
  sub: AnySub
  title: string
  meta?: ReactNode
  subs: Map<string, AnySub>
  onJump: Jump
  children?: ReactNode
}) {
  const { t } = useI18n()
  const refs = sub.refs.map((n) => subs.get(n)).filter((s): s is AnySub => s !== undefined)
  return (
    <section id={sub.anchor} tabIndex={-1} aria-labelledby={`${sub.anchor}-h`} className="rb-sub">
      <h4 id={`${sub.anchor}-h`} className="rb-sub__title">
        <span className="data rb-num">{sub.num}</span> {title}
      </h4>
      {meta ? <p className="rb-sub__meta">{meta}</p> : null}
      {children}
      {refs.length > 0 ? (
        <div className="rb-refs">
          <span className="rb-refs__label">{t(RB.seeAlso)}</span>
          <ul className="rb-refs__list">
            {refs.map((r) => (
              <li key={r.num}>
                <a href={`#${r.anchor}`} className="rb-ref linen" onClick={onJump}>
                  <Glyph name="ref" size={14} />
                  <span className="sr-only">{t(RB.seeCase)} </span>
                  <span className="data rb-ref__num">{r.num}</span>
                  <span className="rb-ref__label">{t(r.label)}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  )
}

export function StackTokens({ stack }: { stack: string[] }) {
  return (
    <ul className="rb-stack">
      {stack.map((s) => (
        <li key={s}>
          <Token icon={<TechIcon label={s} size={14} />}>{s}</Token>
        </li>
      ))}
    </ul>
  )
}

export function CaseSubs({ c, subs, onJump }: { c: AnyCase; subs: Map<string, AnySub>; onJump: Jump }) {
  const { t, tl, locale } = useI18n()
  const p = { subs, onJump }

  switch (c.key) {
    case 'profile':
      return c.subs.map((sub) => (
        <Sub key={sub.num} sub={sub} title={t(sub.label)} {...p}>
          {sub.item === 'summary' ? (
            <>
              <p className="rb-lead">{t(content.profile.bio)}</p>
              <p className="rb-sub__meta">
                {t(content.profile.role)} · {t(content.profile.location)} · <span className="data">{content.profile.timezone}</span>
              </p>
            </>
          ) : (
            <ul className="rb-stack">
              {tl(COMPETENCIES).map((x) => (
                <li key={x}>
                  <Token wood="ink">{x}</Token>
                </li>
              ))}
            </ul>
          )}
        </Sub>
      ))

    case 'experience':
      return c.subs.map((sub) => {
        const r = sub.item
        return (
          <Sub
            key={sub.num}
            sub={sub}
            title={`${t(r.role)} · ${r.org}`}
            meta={
              <>
                {t(r.location)} · <span className="data">{rolePeriod(r, locale)}</span>
              </>
            }
            {...p}
          >
            <p>{t(r.summary)}</p>
            <ul className="pip-list" data-suit="core">
              {tl(r.highlights).map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
            <StackTokens stack={r.stack} />
          </Sub>
        )
      })

    case 'projects':
      if (c.subs.length === 0) return <p className="rb-empty">{t(RB.noProjects)}</p>
      return c.subs.map((sub) => {
        const pr = sub.item
        return (
          <Sub
            key={sub.num}
            sub={sub}
            title={pr.name}
            meta={
              <>
                <SuitIcon suit={pr.suit} size={14} /> {t(SUIT_META[pr.suit].label)} · <span className="data">{pr.period}</span> ·{' '}
                {t(STATUS_LABEL[pr.status])}
              </>
            }
            {...p}
          >
            <p className="rb-lead">{t(pr.pitch)}</p>
            <ul className="pip-list" data-suit={pr.suit}>
              {tl(pr.built).map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
            <StackTokens stack={pr.stack} />
            <div className="rb-actions">
              {pr.links.live ? (
                <Tile href={pr.links.live} face={pr.suit}>
                  {t(RB.live)}
                </Tile>
              ) : null}
              {pr.links.repo ? <Tile href={pr.links.repo}>{t(RB.repo)}</Tile> : null}
              <Tile href={`#p-${pr.id}`} face="walnut" onClick={onJump}>
                {t(RB.seeCard)}
              </Tile>
            </div>
          </Sub>
        )
      })

    case 'skills':
      return c.subs.map((sub) => (
        <Sub key={sub.num} sub={sub} title={t(sub.label)} {...p}>
          <dl className="rb-shelf">
            {sub.item.levels.map((l) => (
              <div key={l.level} className="rb-shelf__row">
                <dt>{t(LEVEL_LABEL[l.level])}</dt>
                <dd>
                  <StackTokens stack={l.skills.map((s) => s.label)} />
                </dd>
              </div>
            ))}
          </dl>
        </Sub>
      ))

    case 'education':
      return c.subs.map((sub) => {
        const e = sub.item
        return (
          <Sub
            key={sub.num}
            sub={sub}
            title={t(e.degree)}
            meta={
              <>
                {e.org} · <span className="data">{e.period}</span>
              </>
            }
            {...p}
          >
            {e.honors ? (
              <p>
                <Token wood="agents">{t(e.honors)}</Token>
              </p>
            ) : null}
          </Sub>
        )
      })

    case 'languages':
      return (
        <dl className="rb-langs">
          {c.subs.map((sub) => (
            <div key={sub.num} id={sub.anchor} tabIndex={-1} className="rb-langs__row">
              <dt>
                <span className="data rb-num">{sub.num}</span> {t(sub.item.name)}
              </dt>
              <dd>{t(sub.item.level)}</dd>
            </div>
          ))}
        </dl>
      )
  }
}
