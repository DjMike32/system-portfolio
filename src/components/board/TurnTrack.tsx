import { useGSAP } from '@gsap/react'
import { useMemo, useRef, useState } from 'react'
import { useI18n } from '../../lib/i18n'
import { gsap, prefersReducedMotion, ScrollTrigger } from '../../lib/motion'
import { boardCopy as copy } from './copy'
import { turnMonths } from './logic'

/**
 * Track de turnos: una casilla por mes en el puesto. El marcador de madera
 * avanza casilla por casilla la primera vez que el track entra en pantalla;
 * sin JS o con movimiento reducido ya está en la última.
 */
export function TurnTrack({ start, end }: { start: string; end?: string }) {
  const { t, locale } = useI18n()
  const months = useMemo(() => turnMonths(start, end), [start, end])
  const last = months.length - 1
  const [pos, setPos] = useState(last)
  const ref = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      if (prefersReducedMotion() || !ref.current) return
      const step = { v: 0 }
      const st = ScrollTrigger.create({
        trigger: ref.current,
        start: 'top 80%',
        once: true,
        onEnter: () => {
          gsap.to(step, {
            v: last,
            duration: Math.min(1.8, 0.07 * last),
            ease: 'none',
            onUpdate: () => setPos(Math.round(step.v)),
          })
        },
      })
      // todavía bajo el pliegue: el marcador espera en la casilla de salida
      if (st.progress === 0 && !st.isActive) setPos(0)
    },
    { scope: ref, dependencies: [last] },
  )

  const narrow = new Intl.DateTimeFormat(locale, { month: 'narrow' })
  const long = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' })
  const summary = t(copy.trackSummary)
    .replace('{n}', String(months.length))
    .replace('{start}', long.format(months[0]))

  return (
    <div ref={ref} className="track">
      <h4 className="track__title">{t(copy.trackLabel)}</h4>
      <p className="sr-only">{summary}</p>
      <div className="track__body" aria-hidden>
        <ol className="track__path">
          {months.map((m, i) => (
            <li key={i} className={`track__cell${i <= pos ? ' is-passed' : ''}`}>
              {(i === 0 || m.getMonth() === 0) && <span className="track__year data">{m.getFullYear()}</span>}
              <span className="track__month">{narrow.format(m)}</span>
              {i === pos && <span className="track__marker" />}
            </li>
          ))}
        </ol>
        <p className="track__count">
          <span className="data track__n">{pos + 1}</span>
          <span className="track__unit">{t(copy.months)}</span>
        </p>
      </div>
    </div>
  )
}
