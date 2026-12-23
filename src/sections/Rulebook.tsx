import { useGSAP } from '@gsap/react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import { content } from '../content/content'
import { useI18n } from '../lib/i18n'
import { ScrollTrigger } from '../lib/motion'
import { scrollToId, useLenis } from '../lib/scroll'
import { stage } from '../lib/stage'
import { buildRulebook, caseList, subIndex } from '../components/rulebook/cases'
import { CaseSubs } from '../components/rulebook/CaseSubs'
import { Glyph } from '../components/rulebook/glyphs'
import { RB } from '../components/rulebook/labels'
import { Tile } from '../components/ui/Tile'
import '../components/rulebook/pips.css'
import '../components/rulebook/Rulebook.css'

/** El CV como reglamento abierto sobre la mesa: índice con lomo a la izquierda, casos a la derecha. */
export default function Rulebook() {
  const { t, locale } = useI18n()
  const lenis = useLenis()
  const rb = useMemo(() => buildRulebook(content), [])
  const cases = caseList(rb)
  const subs = useMemo(() => subIndex(rb), [rb])
  const [current, setCurrent] = useState(0)
  const [marker, setMarker] = useState({ x: 0, y: 0 })
  const root = useRef<HTMLElement>(null)
  const strip = useRef<HTMLOListElement>(null)
  const tabs = useRef<(HTMLAnchorElement | null)[]>([])

  useGSAP(
    () => {
      ScrollTrigger.create({
        trigger: root.current,
        start: 'top center',
        end: 'bottom center',
        onEnter: () => stage.set({ section: 'rulebook' }),
        onEnterBack: () => stage.set({ section: 'rulebook' }),
        onUpdate: (self) => stage.set({ sectionProgress: self.progress }),
      })
    },
    { scope: root },
  )

  // El caso actual es el que cruza una franja fina a 40 % de la altura de la ventana.
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setCurrent(Number((e.target as HTMLElement).dataset.case))
      },
      { rootMargin: '-40% 0px -59% 0px' },
    )
    root.current?.querySelectorAll('[data-case]').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  // La pieza de madera avanza hasta la pestaña del caso actual (y la tira móvil la sigue).
  useLayoutEffect(() => {
    const tab = tabs.current[current]
    if (!tab) return
    setMarker({ x: tab.offsetLeft, y: tab.offsetTop })
    const s = strip.current
    if (s && s.scrollWidth > s.clientWidth) s.scrollTo({ left: tab.offsetLeft - 16 })
  }, [current, locale])

  const jump = (e: MouseEvent<HTMLAnchorElement>) => {
    const id = e.currentTarget.getAttribute('href')?.slice(1)
    if (!id || !document.getElementById(id)) return
    e.preventDefault()
    scrollToId(id, lenis)
  }

  const other = locale === 'es' ? 'en' : 'es'
  const pdfLabel = { es: RB.pdfEs, en: RB.pdfEn }

  return (
    <section id="rulebook" ref={root} aria-labelledby="rulebook-title" className="rb">
      <div className="rb-book">
        <div className="rb-page rb-page--left">
          <header className="rb-head">
            <h2 id="rulebook-title" className="rb-head__title">
              {t(RB.title)}
            </h2>
            <p className="rb-head__edition">{t(RB.edition)}</p>
            <div className="rb-head__tiles">
              <Tile href={content.profile.cv[locale]} download hrefLang={locale} face="commerce" icon={<Glyph name="download" />}>
                {t(pdfLabel[locale])}
              </Tile>
              <Tile href={content.profile.cv[other]} download hrefLang={other} icon={<Glyph name="download" />}>
                {t(pdfLabel[other])}
              </Tile>
              <Tile href={`/cv.html?lang=${locale}`} face="walnut" icon={<Glyph name="print" />}>
                {t(RB.printable)}
              </Tile>
            </div>
          </header>

          <nav className="rb-index" aria-labelledby="rb-index-title">
            <h3 id="rb-index-title" className="rb-index__title">
              {t(RB.index)}
            </h3>
            <ol
              ref={strip}
              className="rb-index__list"
              style={{ '--mx': `${marker.x}px`, '--my': `${marker.y}px` } as CSSProperties}
            >
              {cases.map((c, i) => (
                <li key={c.key} className="rb-index__item">
                  <a
                    ref={(el) => {
                      tabs.current[i] = el
                    }}
                    href={`#${c.anchor}`}
                    onClick={jump}
                    aria-current={i === current ? 'location' : undefined}
                    className={`rb-tab${i === current ? ' linen' : ''}`}
                  >
                    <span className="data rb-tab__num">{c.num}</span>
                    <span className="rb-tab__title">{t(c.title)}</span>
                  </a>
                  {c.subs.length > 0 ? (
                    <ol className="rb-index__subs">
                      {c.subs.map((s) => (
                        <li key={s.num}>
                          <span className="data">{s.num}</span> {t(s.label)}
                        </li>
                      ))}
                    </ol>
                  ) : null}
                </li>
              ))}
              <li className="rb-track" aria-hidden>
                <span className="rb-track__fill" />
                <span className="rb-marker" />
              </li>
            </ol>
            <p className="rb-progress">
              {t(RB.progress)}: <span className="data">{cases[current].num}</span> {t(RB.of)}{' '}
              <span className="data">{cases[cases.length - 1].num}</span>
            </p>
          </nav>
        </div>

        <div className="rb-page rb-page--right">
          {cases.map((c, i) => (
            <article key={c.key} id={c.anchor} data-case={i} tabIndex={-1} aria-labelledby={`${c.anchor}-h`} className="rb-case">
              <h3 id={`${c.anchor}-h`} className="rb-case__title">
                <span className="data rb-num">{c.num}</span> {t(c.title)}
              </h3>
              <CaseSubs c={c} subs={subs} onJump={jump} />
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
