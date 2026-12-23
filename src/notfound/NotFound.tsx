import { ArrowLeft, FileText } from 'lucide-react'
import { Meeple } from '../components/chrome/Meeple'
import { SuitIcon } from '../components/icons/suits'
import { Tile } from '../components/ui/Tile'
import type { L10n, Suit } from '../content/types'
import { I18nProvider, useI18n } from '../lib/i18n'
import './NotFound.css'

const T = {
  title: { es: 'Falta una pieza', en: 'A piece is missing' },
  body: {
    es: 'Esta página no está en la caja. Puede que el enlace tenga un error o que la pieza se haya movido.',
    en: 'This page is not in the box. The link may have a typo, or the piece has moved.',
  },
  insert: { es: 'Inserto de la caja con un hueco vacío', en: 'Box insert with one empty slot' },
  home: { es: 'Volver a la mesa', en: 'Back to the table' },
  cv: { es: 'Ver el CV', en: 'View the CV' },
} satisfies Record<string, L10n>

const WELLS: (Suit | 'empty' | 'meeple')[] = ['commerce', 'core', 'agents', 'craft', 'empty', 'meeple']

function Page() {
  const { t, locale } = useI18n()
  return (
    <main className="nf">
      <div className="nf__insert" role="img" aria-label={t(T.insert)}>
        {WELLS.map((w) => (
          <span key={w} className={`nf__well${w === 'empty' ? ' nf__well--empty' : ''}`}>
            {w === 'meeple' ? (
              <Meeple size={34} className="nf__meeple" />
            ) : w !== 'empty' ? (
              <span className="nf__tile">
                <SuitIcon suit={w} size={22} />
              </span>
            ) : null}
          </span>
        ))}
      </div>
      <h1 className="nf__title">{t(T.title)}</h1>
      <p className="nf__body">{t(T.body)}</p>
      <div className="nf__actions">
        <Tile face="commerce" size="lg" href="/" icon={<ArrowLeft size={18} strokeWidth={1.75} aria-hidden />}>
          {t(T.home)}
        </Tile>
        <Tile size="lg" href={`/cv.html?lang=${locale}`} icon={<FileText size={18} strokeWidth={1.75} aria-hidden />}>
          {t(T.cv)}
        </Tile>
      </div>
    </main>
  )
}

export default function NotFound() {
  return (
    <I18nProvider>
      <Page />
    </I18nProvider>
  )
}
