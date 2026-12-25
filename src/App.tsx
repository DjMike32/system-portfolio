import { useEffect } from 'react'
import Chrome from './components/chrome/Chrome'
import { I18nProvider, useI18n } from './lib/i18n'
import { ui, type SectionId } from './content/ui'
import Contact from './sections/Contact'
import Engine from './sections/Engine'
import Hero from './sections/Hero'
import Market from './sections/Market'
import PlayerBoard from './sections/PlayerBoard'

/** `?only=engine` aísla una sección (desarrollo y capturas por sección). */
function visibleSections(): Set<SectionId> | null {
  const only = new URLSearchParams(window.location.search).get('only')
  return only ? new Set(only.split(',') as SectionId[]) : null
}

function Page() {
  const { t } = useI18n()
  const only = visibleSections()
  const show = (id: SectionId) => !only || only.has(id)

  // El navegador busca el #ancla antes de que React monte las secciones.
  useEffect(() => {
    document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' })
  }, [])

  return (
    <>
      <a className="skip-link" href="#main">
        {t(ui.skip)}
      </a>
      <Chrome />
      <main id="main" tabIndex={-1} className="outline-none">
        {show('hero') && <Hero />}
        {show('engine') && <Engine />}
        {show('board') && <PlayerBoard />}
        {show('market') && <Market />}
        {show('contact') && <Contact />}
      </main>
    </>
  )
}

export default function App() {
  return (
    <I18nProvider>
      <Page />
    </I18nProvider>
  )
}
