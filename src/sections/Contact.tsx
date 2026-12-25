import { Check, Copy } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ResourceIcon } from '../components/icons/resources'
import { TechIcon } from '../components/icons/tech'
import { Tile } from '../components/ui/Tile'
import { content } from '../content/content'
import type { L10n } from '../content/types'
import { ui } from '../content/ui'
import { useI18n } from '../lib/i18n'
import '../components/chrome/Contact.css'

const T = {
  title: { es: 'Siguiente turno: el tuyo', en: 'Your move' },
  lead: {
    es: 'El correo es la vía más directa.',
    en: 'Email is the most direct way to reach me.',
  },
  copy: { es: 'Copiar correo', en: 'Copy email' },
  copied: { es: 'Copiado', en: 'Copied' },
  copiedLive: { es: 'Correo copiado al portapapeles', en: 'Email copied to the clipboard' },
  copyFailed: {
    es: 'No se pudo copiar: el correo quedó seleccionado para copiarlo a mano.',
    en: 'Could not copy: the address is selected so you can copy it by hand.',
  },
  cvEs: { es: 'CV en español (PDF)', en: 'CV in Spanish (PDF)' },
  cvEn: { es: 'CV en inglés (PDF)', en: 'CV in English (PDF)' },
  cvWeb: { es: 'CV completo en la web', en: 'Full CV on the web' },
} satisfies Record<string, L10n>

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
  const { t, locale } = useI18n()
  const { profile } = content
  const social = (id: 'github' | 'linkedin') => profile.socials.find((s) => s.id === id)
  const github = social('github')
  const linkedin = social('linkedin')

  return (
    <section id="contact" aria-labelledby="contact-title" className="contact">
      <div className="contact__invite">
        <h2 id="contact-title" className="contact__title">
          {t(T.title)}
        </h2>
        <p className="contact__lead">{t(T.lead)}</p>

        <div className="contact__email linen">
          <a id="contact-email" className="contact__address" href={`mailto:${profile.email}`}>
            {profile.email}
          </a>
          <Tile face="commerce" href={`mailto:${profile.email}`} icon={<ResourceIcon id="mail" size={18} />}>
            {t(ui.writeMe)}
          </Tile>
          <CopyEmail email={profile.email} targetId="contact-email" />
        </div>

        <ul className="contact__links" role="list">
          {linkedin && (
            <li>
              <Tile href={linkedin.url} icon={<TechIcon label="in" size={18} />}>
                {linkedin.label}
              </Tile>
            </li>
          )}
          {github && (
            <li>
              <Tile href={github.url} icon={<TechIcon label="GitHub" size={18} />}>
                {github.label}
              </Tile>
            </li>
          )}
        </ul>

        <ul className="contact__cv" role="list">
          <li>
            <a href={`/cv.html?lang=${locale}`}>{t(T.cvWeb)}</a>
          </li>
          {(['es', 'en'] as const).map((l) => (
            <li key={l}>
              <a href={profile.cv[l]} download type="application/pdf" hrefLang={l}>
                {t(l === 'es' ? T.cvEs : T.cvEn)}
              </a>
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
