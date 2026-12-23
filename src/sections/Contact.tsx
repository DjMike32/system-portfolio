import { Check, Copy, Download } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { boxContents, type BoxContents } from '../components/chrome/box'
import { useSectionTrigger } from '../components/chrome/useSectionTrigger'
import { ResourceIcon } from '../components/icons/resources'
import { SuitIcon } from '../components/icons/suits'
import { TechIcon } from '../components/icons/tech'
import { Tile } from '../components/ui/Tile'
import { content } from '../content/content'
import { SUITS, type L10n, type Locale } from '../content/types'
import { ui } from '../content/ui'
import { useI18n } from '../lib/i18n'
import '../components/chrome/Contact.css'

type Plural = Record<Locale, [one: string, other: string]>

const T = {
  boxTitle: { es: 'Contenido de la caja', en: 'In the box' },
  title: { es: 'Siguiente turno: el tuyo', en: 'Your move' },
  lead: {
    es: 'El correo es la vía más directa. También estoy en LinkedIn y GitHub, y el CV está en español y en inglés.',
    en: 'Email is the most direct way to reach me. I am also on LinkedIn and GitHub, and the CV comes in Spanish and English.',
  },
  emailLabel: { es: 'Correo', en: 'Email' },
  copy: { es: 'Copiar correo', en: 'Copy email' },
  copied: { es: 'Copiado', en: 'Copied' },
  copiedLive: { es: 'Correo copiado al portapapeles', en: 'Email copied to the clipboard' },
  copyFailed: {
    es: 'No se pudo copiar: el correo quedó seleccionado para copiarlo a mano.',
    en: 'Could not copy: the address is selected so you can copy it by hand.',
  },
  cvEs: { es: 'CV en español', en: 'CV in Spanish' },
  cvEn: { es: 'CV en inglés', en: 'CV in English' },
} satisfies Record<string, L10n>

const BOX: Record<keyof BoxContents, Plural> = {
  cards: { es: ['carta', 'cartas'], en: ['card', 'cards'] },
  live: { es: ['proyecto en producción', 'proyectos en producción'], en: ['project in production', 'projects in production'] },
  services: { es: ['servicio conectado', 'servicios conectados'], en: ['connected service', 'connected services'] },
  suits: { es: ['palo', 'palos'], en: ['suit', 'suits'] },
}

/** Pieza física que representa cada línea del contenido de la caja. */
const BOX_PIECE: Record<keyof BoxContents, ReactNode> = {
  cards: <span className="box__card" />,
  live: <span className="box__cube" />,
  services: (
    <span className="box__disc">
      <ResourceIcon id="data" size={16} />
    </span>
  ),
  suits: (
    <span className="box__suits">
      {SUITS.map((s) => (
        <SuitIcon key={s} suit={s} size={12} />
      ))}
    </span>
  ),
}

type CopyState = 'idle' | 'copied' | 'failed'

function CopyEmail({ email, targetId }: { email: string; targetId: string }) {
  const { t } = useI18n()
  const [state, setState] = useState<CopyState>('idle')

  useEffect(() => {
    if (state !== 'copied') return
    const id = window.setTimeout(() => setState('idle'), 2400)
    return () => window.clearTimeout(id)
  }, [state])

  async function copy() {
    try {
      await navigator.clipboard.writeText(email)
      setState('copied')
    } catch {
      // sin permiso o sin API: se deja el correo seleccionado para copiarlo a mano
      const node = document.getElementById(targetId)
      const sel = window.getSelection()
      if (node && sel) {
        const range = document.createRange()
        range.selectNodeContents(node)
        sel.removeAllRanges()
        sel.addRange(range)
      }
      setState('failed')
    }
  }

  return (
    <>
      <Tile
        onClick={copy}
        icon={
          state === 'copied' ? (
            <Check size={18} strokeWidth={2} aria-hidden />
          ) : (
            <Copy size={18} strokeWidth={1.75} aria-hidden />
          )
        }
      >
        {state === 'copied' ? t(T.copied) : t(T.copy)}
      </Tile>
      <p className={state === 'failed' ? 'contact__copy-error' : 'sr-only'} aria-live="polite">
        {state === 'copied' ? t(T.copiedLive) : state === 'failed' ? t(T.copyFailed) : ''}
      </p>
    </>
  )
}

export default function Contact() {
  const ref = useRef<HTMLElement>(null)
  const { t, locale } = useI18n()
  const { profile } = content
  const box = boxContents(content)
  const social = (id: 'github' | 'linkedin') => profile.socials.find((s) => s.id === id)
  const github = social('github')
  const linkedin = social('linkedin')
  useSectionTrigger(ref, 'contact')

  return (
    <section id="contact" ref={ref} aria-labelledby="contact-title" className="contact">
      <div className="contact__box linen">
        <h2 className="contact__box-title">{t(T.boxTitle)}</h2>
        <ul className="box" role="list">
          {(Object.keys(BOX) as (keyof BoxContents)[]).map((k) => {
            const n = box[k]
            return (
              <li key={k} className="box__row">
                <span className="box__piece" aria-hidden>
                  {BOX_PIECE[k]}
                </span>
                <span className="box__count data">{n}</span>
                <span className="box__label">{BOX[k][locale][n === 1 ? 0 : 1]}</span>
              </li>
            )
          })}
        </ul>
      </div>

      <div className="contact__invite">
        <h2 id="contact-title" className="contact__title">
          {t(T.title)}
        </h2>
        <p className="contact__lead">{t(T.lead)}</p>

        <div className="contact__email linen">
          <span className="contact__email-label">{t(T.emailLabel)}</span>
          <a id="contact-email" className="contact__address" href={`mailto:${profile.email}`}>
            {profile.email}
          </a>
          <CopyEmail email={profile.email} targetId="contact-email" />
        </div>

        <ul className="contact__links" role="list">
          <li>
            <Tile face="commerce" size="lg" href={`mailto:${profile.email}`} icon={<ResourceIcon id="mail" size={18} />}>
              {t(ui.writeMe)}
            </Tile>
          </li>
          {linkedin && (
            <li>
              <Tile size="lg" href={linkedin.url} icon={<TechIcon label="in" size={18} />}>
                {linkedin.label}
              </Tile>
            </li>
          )}
          {github && (
            <li>
              <Tile size="lg" href={github.url} icon={<TechIcon label="GitHub" size={18} />}>
                {github.label}
              </Tile>
            </li>
          )}
        </ul>

        <ul className="contact__links" role="list">
          {(['es', 'en'] as const).map((l) => (
            <li key={l}>
              <Tile
                face="walnut"
                href={profile.cv[l]}
                download
                type="application/pdf"
                hrefLang={l}
                icon={<Download size={18} strokeWidth={1.75} aria-hidden />}
              >
                {t(l === 'es' ? T.cvEs : T.cvEn)}
              </Tile>
            </li>
          ))}
        </ul>
      </div>

      <footer className="contact__footer">
        <p>© 2026 {profile.name}</p>
      </footer>
    </section>
  )
}
