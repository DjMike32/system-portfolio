import type { ProjectStatus } from '../../content/types'

/**
 * Estado como forma: una carta en miniatura tal como queda sobre la mesa.
 * live = boca arriba con cubo · active = boca arriba · private = boca abajo
 * con banda de sellado · archived = girada 90°. Decorativa: el texto va al lado.
 */
export function StatusMark({ status, size = 22 }: { status: ProjectStatus; size?: number }) {
  const card =
    status === 'archived' ? (
      <rect x="2.5" y="6.5" width="19" height="13" rx="2" />
    ) : (
      <rect x="5.5" y="3.5" width="13" height="19" rx="2" />
    )
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden className="status-mark" data-status={status}>
      <g
        fill={status === 'private' ? 'var(--color-walnut-700)' : 'var(--color-stock)'}
        stroke="var(--color-chip-dark)"
        strokeWidth="1.25"
      >
        {card}
      </g>
      {status === 'private' && <rect x="5.5" y="11" width="13" height="4" fill="var(--color-maize)" />}
      {status === 'live' && (
        <g stroke="var(--color-walnut-800)" strokeWidth="0.75" strokeLinejoin="round">
          <path d="M12 2.2 16.2 4.4 12 6.6 7.8 4.4Z" fill="#ead7b5" />
          <path d="M7.8 4.4 12 6.6V11L7.8 8.8Z" fill="var(--color-wood)" />
          <path d="M16.2 4.4 12 6.6V11l4.2-2.2Z" fill="#b89a6f" />
        </g>
      )}
    </svg>
  )
}
