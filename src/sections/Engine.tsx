import { useGSAP } from '@gsap/react'
import { useRef, useState, useSyncExternalStore } from 'react'
import { content } from '../content/content'
import { RESOURCES, SUITS, type ProjectStatus } from '../content/types'
import { ui } from '../content/ui'
import { RESOURCE_META, ResourceIcon } from '../components/icons/resources'
import { SuitIcon, SUIT_META } from '../components/icons/suits'
import { engineCopy as copy } from '../components/project/copy'
import { ProjectSpread } from '../components/project/ProjectSpread'
import { StatusMark } from '../components/project/StatusMark'
import { Tile } from '../components/ui/Tile'
import { useEnv } from '../lib/env'
import { useI18n } from '../lib/i18n'
import { DUR, EASE, gsap, ScrollTrigger } from '../lib/motion'
import { useLenis } from '../lib/scroll'
import { stage } from '../lib/stage'
import '../components/project/engine.css'

const STATES: ProjectStatus[] = ['live', 'active', 'private', 'archived']
/** La secuencia fijada necesita sitio para una carta abierta completa. */
const PIN_QUERY = '(min-width: 1100px) and (min-height: 700px)'
/** Recorrido de scroll por carta, en altos de pantalla. */
const STEP_VH = 0.8

function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(query)
      mq.addEventListener('change', onChange)
      return () => mq.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}

export default function Engine() {
  const { t } = useI18n()
  const env = useEnv()
  const lenis = useLenis()
  const wide = useMedia(PIN_QUERY)
  const pinned = wide && env.tier !== 'off' && !env.reducedMotion
  const projects = content.projects

  const rootRef = useRef<HTMLElement>(null)
  const deckRef = useRef<HTMLDivElement>(null)
  const pinRef = useRef<ScrollTrigger | null>(null)
  const [active, setActive] = useState(0)

  /** Posición de scroll en la que la carta `i` queda abierta. */
  const jumpTo = (i: number, immediate = false) => {
    const st = pinRef.current
    if (!st) return
    const y = st.start + ((i + 0.5) / projects.length) * (st.end - st.start)
    if (lenis) lenis.scrollTo(y, { immediate })
    else window.scrollTo({ top: y, behavior: immediate ? 'auto' : 'smooth' })
  }

  useGSAP(
    () => {
      const root = rootRef.current!
      const spreads = gsap.utils.toArray<HTMLElement>('[data-spread]', root)
      const ids = spreads.map((el) => el.dataset.spread!)

      if (pinned) {
        const n = spreads.length
        const faces = spreads.map((el) => el.querySelector<HTMLElement>('[data-leaf="face"]')!)
        const backs = spreads.map((el) => el.querySelector<HTMLElement>('[data-leaf="back"]')!)
        let current = -1
        let tl: gsap.core.Timeline | null = null

        gsap.set(spreads, { opacity: 0 })
        gsap.set(spreads[0], { opacity: 1 })
        gsap.set(backs, { rotationY: 180 })

        // levantar 180 ms → voltear 520 ms → asentar 600 ms
        const show = (i: number) => {
          if (i === current) return
          const prev = current >= 0 ? spreads[current] : null
          current = i
          setActive(i)
          stage.set({ focusedProject: ids[i], flipped: false })
          tl?.kill()
          gsap.set(
            spreads.filter((el, k) => k !== i && el !== prev),
            { opacity: 0, y: 0 },
          )
          const pair = [faces[i], backs[i]]
          tl = gsap.timeline()
          if (prev) tl.to(prev, { opacity: 0, y: 16, duration: DUR.lift, ease: EASE.lift })
          tl.set(spreads[i], { opacity: 1, y: 0 })
            .set(backs[i], { rotationY: 180 })
            .set(pair, { y: 0, '--lift': 0 })
            .to(pair, { y: -12, '--lift': 1, duration: DUR.lift, ease: EASE.lift })
            .to(backs[i], { rotationY: 0, duration: DUR.flip, ease: EASE.flip })
            .call(() => stage.set({ flipped: true }), [], `-=${DUR.flip / 2}`)
            .to(pair, { y: 0, '--lift': 0, duration: DUR.settle, ease: EASE.settle })
        }

        pinRef.current = ScrollTrigger.create({
          trigger: deckRef.current,
          pin: true,
          start: 'top top',
          end: () => `+=${n * window.innerHeight * STEP_VH}`,
          invalidateOnRefresh: true,
          anticipatePin: 1,
          onUpdate: (self) => show(Math.min(n - 1, Math.floor(self.progress * n))),
          onToggle: (self) => {
            if (!self.isActive) stage.set({ focusedProject: null, flipped: false })
            else if (current >= 0) stage.set({ focusedProject: ids[current], flipped: true })
          },
        })
      } else {
        spreads.forEach((el, i) =>
          ScrollTrigger.create({
            trigger: el,
            start: 'top center',
            end: 'bottom center',
            onToggle: (self) => {
              if (self.isActive) stage.set({ focusedProject: ids[i], flipped: false })
            },
          }),
        )
      }

      ScrollTrigger.create({
        trigger: root,
        start: 'top center',
        end: 'bottom center',
        onUpdate: (self) => stage.set({ sectionProgress: self.progress }),
        onToggle: (self) => {
          if (self.isActive) stage.set({ section: 'engine', sectionProgress: self.progress })
          else stage.set({ focusedProject: null, flipped: false })
        },
      })

      return () => {
        pinRef.current = null
        stage.set({ focusedProject: null, flipped: false, hoveredProject: null })
      }
    },
    { scope: rootRef, dependencies: [pinned], revertOnUpdate: true },
  )

  return (
    <section id="engine" ref={rootRef} aria-labelledby="engine-title" className="engine">
      <div className="engine__head">
        <div className="engine__lede">
          <h2 id="engine-title">{t(ui.sections.engine)}</h2>
          <p>{t(copy.intro)}</p>
        </div>

        <dl className="aid linen" aria-label={t(copy.aid)}>
          <div className="aid__group">
            <dt>{t(copy.suits)}</dt>
            <dd>
              <ul>
                {SUITS.map((s) => (
                  <li key={s}>
                    <SuitIcon suit={s} size={16} />
                    {t(SUIT_META[s].label)}
                  </li>
                ))}
              </ul>
            </dd>
          </div>
          <div className="aid__group">
            <dt>{t(copy.resources)}</dt>
            <dd>
              <ul>
                {RESOURCES.map((r) => (
                  <li key={r}>
                    <span className="pip pip--sm">
                      <ResourceIcon id={r} size={14} />
                    </span>
                    {t(RESOURCE_META[r].label)}
                  </li>
                ))}
              </ul>
            </dd>
          </div>
          <div className="aid__group">
            <dt>{t(copy.states)}</dt>
            <dd>
              <ul>
                {STATES.map((s) => (
                  <li key={s}>
                    <StatusMark status={s} size={22} />
                    <span>
                      <strong>{t(copy.status[s])}</strong> · {t(copy.statusForm[s])}
                    </span>
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        </dl>
      </div>

      <div ref={deckRef} className="deck" data-mode={pinned ? 'pinned' : 'stacked'}>
        {pinned && (
          <nav className="deck__nav" aria-label={t(copy.deck)}>
            <ol>
              {projects.map((p, i) => (
                <li key={p.id}>
                  <Tile
                    face={i === active ? p.suit : 'stock'}
                    className="deck__pick"
                    title={p.name}
                    aria-current={i === active ? 'true' : undefined}
                    icon={<SuitIcon suit={p.suit} size={16} color="currentColor" />}
                    onClick={() => jumpTo(i)}
                  >
                    <span className="sr-only">{p.name}</span>
                  </Tile>
                </li>
              ))}
            </ol>
            <p className="deck__count data" aria-hidden>
              {active + 1} / {projects.length}
            </p>
          </nav>
        )}
        <ol
          className="deck__list"
          onFocus={(e) => {
            // en la secuencia fijada, el foco de teclado lleva a su carta
            if (!pinned) return
            const i = projects.findIndex((p) => e.target.closest(`#p-${p.id}`))
            if (i >= 0 && i !== active) jumpTo(i, true)
          }}
        >
          {projects.map((p, i) => (
            <li key={p.id} data-active={!pinned || i === active}>
              <ProjectSpread project={p} active={!pinned || i === active} pinned={pinned} />
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
