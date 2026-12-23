/** Meeple de haya: el mismo perfil del favicon. Decorativo. */
export const MEEPLE_PATH =
  'M32 6c-5.5 0-9 4-9 9 0 3 1.2 5.2 3 6.6C18 23 8 25.5 6 29c-1.5 2.6 1 5 4 5.5l10 1.5-7 16c-1 3 1 5 4 5h10l5-9 5 9h10c3 0 5-2 4-5l-7-16 10-1.5c3-.5 5.5-2.9 4-5.5-2-3.5-12-6-20-7.4 1.8-1.4 3-3.6 3-6.6 0-5-3.5-9-9-9Z'

export function Meeple({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden>
      <path d={MEEPLE_PATH} fill="currentColor" />
    </svg>
  )
}
