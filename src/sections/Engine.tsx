import { engineCopy as copy } from '../components/project/copy'
import { ProjectSpread } from '../components/project/ProjectSpread'
import { content } from '../content/content'
import { ui } from '../content/ui'
import { useI18n } from '../lib/i18n'
import '../components/project/engine.css'

export default function Engine() {
  const { t } = useI18n()
  // el puesto en el banco (kind 'job') tiene su propia sección
  const projects = content.projects.filter((p) => p.kind === 'project')
  const featured = projects.filter((p) => p.featured)
  const rest = projects.filter((p) => !p.featured)

  return (
    <section id="engine" aria-labelledby="engine-title" className="engine">
      <header className="section-head">
        <h2 id="engine-title">{t(ui.sections.engine)}</h2>
        <p>{t(copy.intro)}</p>
      </header>

      <ol className="deck">
        {featured.map((p) => (
          <li key={p.id}>
            <ProjectSpread project={p} />
          </li>
        ))}
      </ol>

      {rest.length > 0 && (
        <>
          <h3 className="engine__more">{t(copy.more)}</h3>
          <ol className="deck deck--compact">
            {rest.map((p) => (
              <li key={p.id}>
                <ProjectSpread project={p} compact />
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  )
}
