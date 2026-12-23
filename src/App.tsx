import { lazy, Suspense } from 'react'
import Chrome from './components/chrome/Chrome'
import { useEnv } from './lib/env'
import { I18nProvider, useI18n } from './lib/i18n'
import { ScrollProvider } from './lib/scroll'
import type { SectionId } from './lib/stage'
import { ui } from './content/ui'
import Contact from './sections/Contact'
import Engine from './sections/Engine'
import Hero from './sections/Hero'
import Market from './sections/Market'
import PlayerBoard from './sections/PlayerBoard'
import Rulebook from './sections/Rulebook'

// La escena 3D es un chunk aparte: el texto del hero pinta antes que WebGL.
const Stage = lazy(() => import('./three/Stage'))

/** `?only=engine` aísla una sección (desarrollo y capturas por sección). */
function visibleSections(): Set<SectionId> | null {
  const only = new URLSearchParams(window.location.search).get('only')
  return only ? new Set(only.split(',') as SectionId[]) : null
}

function Page() {
  const env = useEnv()
  const { t } = useI18n()
  const only = visibleSections()
  const show = (id: SectionId) => !only || only.has(id)

  return (
    <>
      <a className="skip-link" href="#main">
        {t(ui.skip)}
      </a>
      {env.tier !== 'off' && (
        <Suspense fallback={null}>
          <Stage tier={env.tier} reducedMotion={env.reducedMotion} />
        </Suspense>
      )}
      <Chrome />
      <main id="main" tabIndex={-1} className="relative z-10 outline-none">
        {show('hero') && <Hero />}
        {show('engine') && <Engine />}
        {show('board') && <PlayerBoard />}
        {show('market') && <Market />}
        {show('rulebook') && <Rulebook />}
        {show('contact') && <Contact />}
      </main>
    </>
  )
}

export default function App() {
  return (
    <I18nProvider>
      <ScrollProvider>
        <Page />
      </ScrollProvider>
    </I18nProvider>
  )
}
