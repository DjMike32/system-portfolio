import { ArrowUpRight, ChevronDown } from 'lucide-react'
import type { Project } from '../../content/types'
import { ui } from '../../content/ui'
import { useI18n } from '../../lib/i18n'
import { SuitIcon, SUIT_META } from '../icons/suits'
import { TechIcon } from '../icons/tech'
import { Tile } from '../ui/Tile'
import { ArtWindow } from './ArtWindow'
import { engineCopy as copy } from './copy'
import './project.css'

/**
 * Un proyecto: arte, qué hace, con qué y sus enlaces. El detalle técnico queda
 * tras «Cómo está hecho». `compact` = tarjeta pequeña, sin video.
 */
export function ProjectSpread({ project: p, compact = false }: { project: Project; compact?: boolean }) {
  const { t, tl } = useI18n()
  const hard = tl(p.hard)
  const nameId = `p-${p.id}-name`

  return (
    <article id={`p-${p.id}`} aria-labelledby={nameId} className={`spread linen${compact ? ' spread--compact' : ''}`}>
      <ArtWindow project={p} still={compact} />

      <div className="spread__text">
        <h3 id={nameId} className="spread__name">
          <SuitIcon suit={p.suit} size={compact ? 14 : 18} />
          {p.name}
        </h3>
        <p className="spread__meta">
          {t(SUIT_META[p.suit].label)} · <span className="data">{p.period}</span> · <strong>{t(copy.status[p.status])}</strong>
        </p>
        <p className="spread__pitch">{t(p.pitch)}</p>
        {!compact && (
          <p className="spread__stack">
            <span className="sr-only">{t(copy.stack)}: </span>
            {p.stack.join(' · ')}
          </p>
        )}
        {compact && p.preview.synthetic && <p className="spread__note">{t(ui.synthetic)}</p>}
        <ProjectLinks project={p} />
      </div>

      <details className="spread__more">
        <summary>
          {t(copy.details)}
          <span className="sr-only"> · {p.name}</span>
          <ChevronDown size={18} strokeWidth={2} aria-hidden />
        </summary>
        <div className="rules">
          <p>{t(p.problem)}</p>
          {compact && (
            <p className="spread__stack">
              <span className="sr-only">{t(copy.stack)}: </span>
              {p.stack.join(' · ')}
            </p>
          )}
          <RulesList title={t(copy.built)} items={tl(p.built)} />
          {hard.length > 0 && <RulesList title={t(copy.hard)} items={hard} />}
          {p.facts.length > 0 && (
            <section>
              <h4>{t(copy.facts)}</h4>
              <dl className="facts">
                {p.facts.map((f) => (
                  <div key={f.label.en}>
                    <dt>{t(f.label)}</dt>
                    <dd className="data">{f.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>
      </details>
    </article>
  )
}

function RulesList({ title, items }: { title: string; items: string[] }) {
  return (
    <section>
      <h4>{title}</h4>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  )
}

function ProjectLinks({ project: p }: { project: Project }) {
  const { t } = useI18n()
  if (!p.links.live && !p.links.repo) return null
  return (
    <p className="spread__links">
      {p.links.live && (
        <Tile face={p.suit} href={p.links.live} icon={<ArrowUpRight size={18} strokeWidth={1.75} />}>
          {t(copy.live)}
          <span className="sr-only">
            {' '}
            · {p.name} {t(copy.newTab)}
          </span>
        </Tile>
      )}
      {p.links.repo && (
        <Tile href={p.links.repo} icon={<TechIcon label="GitHub" size={18} />}>
          {t(copy.repo)}
          <span className="sr-only">
            {' '}
            · {p.name} {t(copy.newTab)}
          </span>
        </Tile>
      )}
    </p>
  )
}
