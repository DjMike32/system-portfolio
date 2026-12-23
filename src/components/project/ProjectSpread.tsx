import { ArrowUpRight } from 'lucide-react'
import type { CSSProperties } from 'react'
import type { Project, ResourceId } from '../../content/types'
import { useI18n } from '../../lib/i18n'
import { stage } from '../../lib/stage'
import { RESOURCE_META, ResourceIcon } from '../icons/resources'
import { SuitIcon, SUIT_META } from '../icons/suits'
import { TechIcon } from '../icons/tech'
import { Tile } from '../ui/Tile'
import { Token } from '../ui/Token'
import { ArtWindow } from './ArtWindow'
import { engineCopy as copy } from './copy'
import { StatusMark } from './StatusMark'
import './project.css'

/**
 * Una carta abierta sobre la mesa: la cara (arte, palo, nombre, estado,
 * efecto) y su reverso con el texto de reglas. `active` = la carta en juego
 * (en la secuencia fijada solo hay una; apiladas, todas).
 */
export function ProjectSpread({
  project: p,
  active = true,
  pinned = false,
}: {
  project: Project
  active?: boolean
  /** En la secuencia fijada el reverso puede desplazarse por dentro. */
  pinned?: boolean
}) {
  const { t, tl } = useI18n()
  const meta = SUIT_META[p.suit]
  const hard = tl(p.hard)
  const nameId = `p-${p.id}-name`
  const suitVars = { '--suit': meta.color, '--suit-deep': meta.deep, '--on-suit': meta.onColor } as CSSProperties

  return (
    <article
      id={`p-${p.id}`}
      data-spread={p.id}
      data-status={p.status}
      aria-labelledby={nameId}
      className="spread"
      style={suitVars}
      onPointerEnter={() => stage.set({ hoveredProject: p.id })}
      onPointerLeave={() => stage.set({ hoveredProject: null })}
      onFocus={() => stage.set({ hoveredProject: p.id })}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) stage.set({ hoveredProject: null })
      }}
    >
      <div className="leaf leaf--face linen" data-leaf="face">
        <div className="face__band">
          <SuitIcon suit={p.suit} size={20} color="currentColor" />
          <h3 id={nameId}>{p.name}</h3>
          <span className="face__cost">
            <span className="sr-only">{t(copy.cost)}:</span>
            {p.consumes.map((r) => (
              <span key={r} className="pip">
                <ResourceIcon id={r} size={15} title={t(RESOURCE_META[r].label)} />
              </span>
            ))}
          </span>
        </div>

        <p className="face__meta">
          <span>{t(meta.label)}</span>
          <span className="data">{p.period}</span>
          <span className="face__status">
            <StatusMark status={p.status} size={20} />
            {t(p.kind === 'job' && p.status === 'active' ? copy.currentRole : copy.status[p.status])}
          </span>
          {p.kind === 'job' && <span className="face__starter">{t(copy.starter)}</span>}
        </p>

        <div className="face__art">
          <ArtWindow project={p} active={active} />
          {p.status === 'live' && <span className="face__cube" aria-hidden />}
        </div>

        <div className="face__effect">
          <span className="sr-only">{t(copy.effect)}:</span>
          <p>{t(p.pitch)}</p>
        </div>

        <div className="face__foot">
          <ResourceRow label={copy.production} ids={p.produces} />
          <ProjectLinks project={p} />
        </div>
      </div>

      <div className="leaf leaf--back" data-leaf="back">
        <div className="leaf__reverse" aria-hidden>
          <SuitIcon suit={p.suit} size={72} color={meta.onColor} />
        </div>
        <div className="leaf__front linen" data-lenis-prevent={pinned || undefined}>
          <div className="rules__col">
            <p className="rules__problem">{t(p.problem)}</p>
            <RulesList title={t(copy.built)} items={tl(p.built)} suit={p.suit} />
            {hard.length > 0 && <RulesList title={t(copy.hard)} items={hard} suit={p.suit} />}
          </div>

          <div className="rules__col">
            <section className="rules__block">
              <h4>{t(copy.cost)}</h4>
              <ul className="token-row" aria-label={t(copy.stack)}>
                {p.stack.map((tech) => (
                  <li key={tech}>
                    <Token icon={<TechIcon label={tech} size={14} />}>{tech}</Token>
                  </li>
                ))}
              </ul>
              {p.consumes.length > 0 && (
                <ul className="token-row" aria-label={t(copy.consumes)}>
                  {p.consumes.map((r) => (
                    <li key={r}>
                      <Token icon={<ResourceIcon id={r} size={14} />}>{t(RESOURCE_META[r].label)}</Token>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {p.produces.length > 0 && (
              <section className="rules__block">
                <h4>{t(copy.production)}</h4>
                <ul className="token-row">
                  {p.produces.map((r) => (
                    <li key={r}>
                      <Token wood={p.suit} icon={<ResourceIcon id={r} size={14} />}>
                        {t(RESOURCE_META[r].label)}
                      </Token>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {p.facts.length > 0 && (
              <section className="rules__block">
                <h4>{t(copy.facts)}</h4>
                <dl className="facts">
                  {p.facts.map((f) => (
                    <div key={f.label.en} className="fact">
                      <dt>{t(f.label)}</dt>
                      <dd className="data">{f.value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}

            {p.components.length > 0 && (
              <section className="rules__block">
                <h4>{t(copy.contents)}</h4>
                <ol className="contents">
                  {p.components.map((c, i) => (
                    <li key={c.label.en} className="slot" data-present={c.present}>
                      <span className="slot__n data" aria-hidden>
                        {i + 1}
                      </span>
                      <span className="slot__label">{t(c.label)}</span>
                      {!c.present && (
                        <span className="slot__note">
                          {t(copy.missing)}
                          {c.note ? ` · ${t(c.note)}` : ''}
                        </span>
                      )}
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}

function RulesList({ title, items, suit }: { title: string; items: string[]; suit: Project['suit'] }) {
  return (
    <section className="rules__block">
      <h4>{title}</h4>
      <ul className="rules__list">
        {items.map((item) => (
          <li key={item}>
            <SuitIcon suit={suit} size={10} className="rules__bullet" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function ResourceRow({ label, ids }: { label: { es: string; en: string }; ids: ResourceId[] }) {
  const { t } = useI18n()
  if (ids.length === 0) return null
  return (
    <p className="face__produce">
      <span className="face__produce-label">{t(label)}</span>
      {ids.map((r) => (
        <span key={r} className="pip pip--out">
          <ResourceIcon id={r} size={15} title={t(RESOURCE_META[r].label)} />
        </span>
      ))}
    </p>
  )
}

function ProjectLinks({ project: p }: { project: Project }) {
  const { t } = useI18n()
  if (!p.links.live && !p.links.repo) return null
  return (
    <p className="face__links">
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
