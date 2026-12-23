import { useEffect, useRef, useState, type FocusEvent } from 'react'
import { useSectionTrigger } from '../components/chrome/useSectionTrigger'
import { GROUP_LABEL, LEVEL_LABEL, marketCopy as copy } from '../components/board/copy'
import { stackHas, usedIn } from '../components/board/logic'
import { SuitIcon } from '../components/icons/suits'
import { TechIcon } from '../components/icons/tech'
import { Tile } from '../components/ui/Tile'
import { Token } from '../components/ui/Token'
import { content } from '../content/content'
import { SKILL_GROUPS, SKILL_LEVELS, type Skill } from '../content/types'
import { ui } from '../content/ui'
import { useI18n } from '../lib/i18n'
import { stage } from '../lib/stage'
import '../components/board/board.css'

export default function Market() {
  const ref = useRef<HTMLElement>(null)
  const { t } = useI18n()
  const [active, setActive] = useState<Skill | null>(null)
  useSectionTrigger(ref, 'market')
  useEffect(() => () => stage.set({ highlightedTech: null }), [])

  const pick = (skill: Skill) => {
    setActive(skill)
    stage.set({ highlightedTech: skill.label })
  }
  const release = () => stage.set({ highlightedTech: null })
  const onBlur = (e: FocusEvent) => {
    if (!ref.current?.contains(e.relatedTarget as Node | null)) release()
  }

  const { skills, projects, roles } = content
  const cards = active ? usedIn(active, projects) : []
  const atWork = active !== null && cards.length === 0 && roles.some((r) => stackHas(r.stack, active.label))

  return (
    <section
      id="market"
      ref={ref}
      aria-labelledby="market-title"
      className="market"
      onPointerLeave={release}
      onBlur={onBlur}
    >
      <header className="board__head">
        <h2 id="market-title" className="board__title">
          {t(ui.sections.market)}
        </h2>
        <p className="board__lead">{t(copy.lead)}</p>
      </header>

      <div className="market__sheet linen">
        <table className="market__grid">
          <thead>
            <tr>
              <td />
              {SKILL_GROUPS.map((g) => (
                <th key={g} scope="col">
                  {t(GROUP_LABEL[g])}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SKILL_LEVELS.map((level) => (
              <tr key={level}>
                <th scope="row" className="market__level">
                  {t(LEVEL_LABEL[level])}
                </th>
                {SKILL_GROUPS.map((group) => {
                  const here = skills.filter((s) => s.level === level && s.group === group)
                  return (
                    <td key={group} className={here.length ? undefined : 'is-empty'}>
                      <span className="market__group">{t(GROUP_LABEL[group])}</span>
                      <ul className="market__lot" role="list">
                        {here.map((s) => (
                          <li key={s.id}>
                            <button
                              type="button"
                              className="market__chip"
                              data-active={active?.id === s.id || undefined}
                              onPointerEnter={() => pick(s)}
                              onFocus={() => pick(s)}
                              onClick={() => pick(s)}
                            >
                              <Token wood={active?.id === s.id ? 'ink' : 'natural'} icon={<TechIcon label={s.label} size={14} />}>
                                {s.label}
                              </Token>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>

        <div id="market-readout" className="market__readout" aria-live="polite">
          {active ? (
            <>
              <p className="market__pick">
                <TechIcon label={active.label} size={18} />
                <strong>{active.label}</strong>
                <span>
                  {t(LEVEL_LABEL[active.level])} · {t(GROUP_LABEL[active.group])}
                </span>
              </p>
              {cards.length > 0 && (
                <>
                  <p className="market__used">{t(copy.usedIn)}:</p>
                  <ul className="market__cards" role="list">
                    {cards.map((p) => (
                      <li key={p.id}>
                        <Tile href={`#p-${p.id}`} icon={<SuitIcon suit={p.suit} size={14} />}>
                          {p.name}
                        </Tile>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {atWork && (
                <Tile href="#board" icon={<SuitIcon suit="core" size={14} />}>
                  {t(copy.atWork)}
                </Tile>
              )}
            </>
          ) : (
            <p className="market__idle">{t(copy.idle)}</p>
          )}
        </div>
      </div>
    </section>
  )
}
