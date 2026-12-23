import type { L10n, Suit } from '../../content/types'

/** Palos: color + forma + nombre. La forma sola ya distingue el palo. */
export const SUIT_META: Record<Suit, { label: L10n; color: string; deep: string; onColor: string }> = {
  commerce: {
    label: { es: 'Comercio', en: 'Commerce' },
    color: 'var(--color-carmine)',
    deep: 'var(--color-carmine-deep)',
    onColor: '#fff',
  },
  core: {
    label: { es: 'Core y datos', en: 'Core & data' },
    color: 'var(--color-cobalt)',
    deep: 'var(--color-cobalt-deep)',
    onColor: '#fff',
  },
  agents: {
    label: { es: 'Agentes e IA', en: 'Agents & AI' },
    color: 'var(--color-maize)',
    deep: 'var(--color-maize-deep)',
    onColor: 'var(--color-ink)',
  },
  craft: {
    label: { es: 'Móvil, medios y juegos', en: 'Mobile, media & games' },
    color: 'var(--color-jade)',
    deep: 'var(--color-jade-deep)',
    onColor: '#fff',
  },
}

const SHAPES: Record<Suit, React.ReactNode> = {
  commerce: <path d="M12 2.5 21.5 12 12 21.5 2.5 12Z" />,
  core: <rect x="4" y="4" width="16" height="16" rx="1.5" />,
  agents: <path d="M12 3.2 21.4 20H2.6Z" />,
  craft: <circle cx="12" cy="12" r="9" />,
}

interface SuitIconProps {
  suit: Suit
  size?: number
  /** Color de relleno; por defecto el del palo. */
  color?: string
  /** Texto accesible; sin él el ícono es decorativo. */
  title?: string
  className?: string
}

export function SuitIcon({ suit, size = 16, color, title, className }: SuitIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill={color ?? SUIT_META[suit].color}
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {SHAPES[suit]}
    </svg>
  )
}
