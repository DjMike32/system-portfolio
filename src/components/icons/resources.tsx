import type { L10n, ResourceId } from '../../content/types'

/**
 * Iconografía de recursos del juego: pictogramas propios, mismo trazo
 * (1.75, puntas redondas) y la misma retícula de 24.
 */
export const RESOURCE_META: Record<ResourceId, { label: L10n }> = {
  data: { label: { es: 'Datos', en: 'Data' } },
  deploy: { label: { es: 'Despliegue', en: 'Deploy' } },
  ai: { label: { es: 'IA', en: 'AI' } },
  mail: { label: { es: 'Correo', en: 'Mail' } },
  signal: { label: { es: 'Avisos', en: 'Signals' } },
  media: { label: { es: 'Medios', en: 'Media' } },
  core: { label: { es: 'Core bancario', en: 'Banking core' } },
}

const GLYPHS: Record<ResourceId, React.ReactNode> = {
  data: (
    <>
      <ellipse cx="12" cy="6" rx="7" ry="2.5" />
      <path d="M5 6v12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V6" />
      <path d="M5 12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5" />
    </>
  ),
  deploy: (
    <>
      <path d="M12 15V4" />
      <path d="m7.5 8.5 4.5-4.5 4.5 4.5" />
      <path d="M4 14v4.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V14" />
    </>
  ),
  ai: (
    <>
      <path d="M11 3.5c.6 4 2.6 6 6.5 6.5-3.9.5-5.9 2.5-6.5 6.5-.6-4-2.6-6-6.5-6.5 3.9-.5 5.9-2.5 6.5-6.5Z" />
      <path d="M18.5 15c.25 1.5.95 2.25 2.5 2.5-1.55.25-2.25 1-2.5 2.5-.25-1.5-.95-2.25-2.5-2.5 1.55-.25 2.25-1 2.5-2.5Z" />
    </>
  ),
  mail: (
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="1.5" />
      <path d="m4 7 8 6 8-6" />
    </>
  ),
  signal: (
    <>
      <circle cx="12" cy="12" r="1.75" />
      <path d="M8.2 15.8a5.4 5.4 0 0 1 0-7.6" />
      <path d="M15.8 8.2a5.4 5.4 0 0 1 0 7.6" />
      <path d="M5.4 18.6a9.3 9.3 0 0 1 0-13.2" />
      <path d="M18.6 5.4a9.3 9.3 0 0 1 0 13.2" />
    </>
  ),
  media: (
    <>
      <rect x="3.5" y="5" width="17" height="14" rx="2" />
      <path d="M10 9.2v5.6l4.8-2.8L10 9.2Z" />
    </>
  ),
  core: (
    <>
      <rect x="5" y="3.5" width="14" height="17" rx="1.5" />
      <path d="M8.5 7.5h7M8.5 11h7M8.5 14.5h7" />
      <path d="M15.5 17.5h.01" />
    </>
  ),
}

interface ResourceIconProps {
  id: ResourceId
  size?: number
  title?: string
  className?: string
}

export function ResourceIcon({ id, size = 20, title, className }: ResourceIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {GLYPHS[id]}
    </svg>
  )
}
