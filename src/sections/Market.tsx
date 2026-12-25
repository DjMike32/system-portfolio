import { useState } from 'react'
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
import '../components/board/board.css'

export default function Market() {
  const { t } = useI18n()
  const [active, setActive] = useState<Skill | null>(null)
  const { skills, projects, roles } = content
  const cards = active ? usedIn(active, projects) : []
  const atWork = active !== null && cards.length === 0 && roles.some((r) => stackHas(r.stack, active.label))

  return (
    <section id="market" aria-labelledby="market-title" className="market">
      <header className="section-head">
        <h2 id="market-title">{t(ui.sections.market)}</h2>
        <p>{t(copy.lead)}</p>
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
                      <ul className="market__lot" role="list">
                        {here.map((s) => (
                          <li key={s.id}>
                            <button
                              type="button"
                              className="market__chip"
                              data-active={active?.id === s.id || undefined}
                              onPointerEnter={() => setActive(s)}
                              onFocus={() => setActive(s)}
                              onClick={() => setActive(s)}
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

        <div id="market-readout" className="market__readout" data-active={active !== null || undefined} aria-live="polite">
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
                        <Tile href={p.kind === 'job' ? '#board' : `#p-${p.id}`} icon={<SuitIcon suit={p.suit} size={14} />}>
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
